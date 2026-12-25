import json
import tempfile
import unittest
from pathlib import Path

from app import ROOT, create_app


class QuizTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.folder = Path(self.temp.name)
        self.bank = self.folder / "bank.json"
        self.app = create_app({"TESTING": True, "BANK": self.bank,
                               "DATABASE": self.folder / "attempts.sqlite"})
        self.client = self.app.test_client()
        self.source = json.loads((ROOT / "data/questions.json").read_text(encoding="utf-8"))
        self.write_bank(self.source)

    def write_bank(self, data):
        self.bank.write_text(json.dumps(data), encoding="utf-8")

    def start(self, mode="new"):
        response = self.client.post("/api/start", json={"mode": mode})
        self.assertEqual(response.status_code, 200)
        return response.json

    def update(self, state, answers, index=0, submit=False):
        return self.client.post("/api/attempt", json=dict(id=state["id"], answers=answers,
                                                          index=index, submit=submit))

    def test_random_exam_and_resume(self):
        state = self.start()
        ids = [q["id"] for q in state["questions"]]
        self.assertEqual(len(ids), 60)
        self.assertEqual(len(set(ids)), 60)
        self.assertFalse(any("correct_answers" in q for q in state["questions"]))
        self.assertEqual(self.client.get("/quiz").status_code, 200)
        self.assertEqual(self.client.get("/data/questions.json").status_code, 404)
        self.assertEqual(self.client.get("/SWT.pdf").status_code, 404)
        answers = {str(ids[0]): [state["questions"][0]["options"][0]]}
        self.assertEqual(self.update(state, answers, 59).status_code, 200)
        self.assertEqual(self.update(state, answers, 0).status_code, 200)
        resumed = self.client.get("/api/attempt").json
        self.assertEqual(resumed["questions"], state["questions"])
        self.assertEqual(resumed["answers"], answers)
        self.assertEqual(resumed["index"], 0)
        self.assertNotEqual(self.start()["questions"], state["questions"])

    def test_scoring_lock_retry_and_wrong_practice(self):
        fixture = self.source[:60]
        for i in range(7):
            q = fixture[i]
            q["options"] = list("ABCDEFGH"[:i+2])
            q["correct_answers"] = ["A"] if i == 0 else ["A", "B"]
            q["type"] = "single" if i == 0 else "multiple"
        self.write_bank(fixture)
        state = self.start()
        lookup = {q["id"]: q for q in state["questions"]}
        for i in range(7):
            self.assertEqual(len(lookup[fixture[i]["id"]]["options"]), i+2)
        singles, multi, incomplete, extra = [str(q["id"]) for q in fixture[:4]]
        answers = {singles:["A"], multi:["B","A"], incomplete:["A"], extra:["A","B","C"]}
        self.assertEqual(self.update(state, {singles:["A","B"]}).status_code, 400)
        result = self.update(state, answers, submit=True).json
        self.assertEqual(result["summary"]["correct"], 2)
        self.assertEqual(result["summary"]["incorrect"], 2)
        self.assertEqual(result["summary"]["unanswered"], 56)
        self.assertEqual(result["summary"]["score"], 0.33)
        self.assertEqual(result["summary"]["percentage"], 3.33)
        self.assertTrue(all("correct_answers" in q for q in result["questions"]))
        self.assertEqual(self.update(state, {}).status_code, 409)
        self.assertEqual(self.update(state, {}, submit=True).json, result)
        wrong = self.start("wrong")
        self.assertEqual({str(q["id"]) for q in wrong["questions"]}, {incomplete, extra})
        self.assertEqual(self.update(wrong, {}, submit=True).status_code, 200)
        retry = self.start("retry")
        self.assertEqual(retry["questions"], wrong["questions"])
        self.assertEqual(retry["answers"], {})
        self.assertEqual(self.client.get("/result").status_code, 200)

    def test_insufficient_bank(self):
        self.write_bank(self.source[:59])
        result = self.client.post("/api/start", json={"mode":"new"})
        self.assertEqual(result.status_code, 409)
        self.assertIsNone(self.client.get("/api/attempt").json)
