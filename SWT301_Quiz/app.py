import json
import random
import secrets
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path

from flask import Flask, abort, jsonify, render_template, request, session

ROOT = Path(__file__).resolve().parent
EXAM_SIZE = 60


def create_app(config=None):
    app = Flask(__name__)
    instance = Path(app.instance_path)
    instance.mkdir(exist_ok=True)
    key = instance / "session.key"
    try:
        with key.open("x") as file:
            file.write(secrets.token_hex(32))
    except FileExistsError:
        pass
    app.config.update(SECRET_KEY=key.read_text(), BANK=ROOT / "data/questions.json",
                      DATABASE=instance / "attempts.sqlite3")
    app.config.update(config or {})

    @contextmanager
    def connect():
        db = sqlite3.connect(app.config["DATABASE"])
        try:
            with db:
                db.execute("CREATE TABLE IF NOT EXISTS attempts (token TEXT PRIMARY KEY, state TEXT)")
                yield db
        finally:
            db.close()

    def bank():
        path = Path(app.config["BANK"])
        return [q for q in json.loads(path.read_text(encoding="utf-8"))
                if q["status"] == "verified"] if path.exists() else []

    def public(state):
        result = {**state}
        if state["finished"] is None:
            result["questions"] = [{k: v for k, v in q.items() if k != "correct_answers"}
                                   for q in state["questions"]]
        return result

    def current(db):
        row = db.execute("SELECT state FROM attempts WHERE token = ?",
                         (session.get("attempt"),)).fetchone()
        return json.loads(row[0]) if row else None

    @app.get("/")
    def index():
        return render_template("index.html", count=len(bank()))

    @app.get("/quiz")
    def quiz():
        return render_template("quiz.html")

    @app.get("/result")
    def result():
        return render_template("result.html")

    @app.get("/api/attempt")
    def attempt():
        with connect() as db:
            state = current(db)
        return jsonify(public(state) if state else None)

    @app.post("/api/start")
    def start():
        body = request.json
        if not isinstance(body, dict):
            abort(400)
        mode = body.get("mode", "new")
        if not isinstance(mode, str):
            abort(400)
        with connect() as db:
            previous = current(db)
            if mode == "new":
                questions = bank()
                if len(questions) < EXAM_SIZE:
                    return jsonify(error="Cần ít nhất 60 câu đã xác minh để tạo đề."), 409
                questions = random.sample(questions, EXAM_SIZE)
            elif mode in {"retry", "wrong"} and previous and previous["finished"] is not None:
                questions = previous["questions"]
                if mode == "wrong":
                    questions = [q for q in questions if q["result"] == "incorrect"]
                if not questions:
                    return jsonify(error="Bài vừa rồi không có câu sai."), 409
                questions = [{k: v for k, v in q.items() if k != "result"} for q in questions]
            else:
                abort(400)
            token = secrets.token_urlsafe(24)
            state = dict(id=token, questions=questions, answers={}, index=0,
                         started=int(time.time()), finished=None, mode=mode)
            db.execute("INSERT INTO attempts VALUES (?, ?)", (token, json.dumps(state)))
        session["attempt"] = token
        return jsonify(public(state))

    @app.post("/api/attempt")
    def update():
        body = request.json
        if not isinstance(body, dict):
            abort(400)
        with connect() as db:
            db.execute("BEGIN IMMEDIATE")
            state = current(db)
            if not state or state["id"] != body.get("id"):
                return jsonify(error="Phiên làm bài đã thay đổi."), 409
            if state["finished"] is not None:
                if body.get("submit") is True:
                    return jsonify(public(state))
                return jsonify(error="Bài đã nộp."), 409
            questions = state["questions"]
            index = body.get("index")
            if type(index) is not int or not 0 <= index < len(questions):
                abort(400)
            selections = body.get("answers")
            if not isinstance(selections, dict):
                abort(400)
            lookup = {str(q["id"]): q for q in questions}
            for key, values in selections.items():
                q = lookup.get(key)
                if not q or not isinstance(values, list) or any(v not in q["options"] for v in values):
                    abort(400)
                if len(set(values)) != len(values) or (q["type"] == "single" and len(values) > 1):
                    abort(400)
            state.update(answers=selections, index=index)
            if body.get("submit") is True:
                state["finished"] = int(time.time())
                counts = {"correct": 0, "incorrect": 0, "unanswered": 0}
                for q in questions:
                    chosen = selections.get(str(q["id"]), [])
                    outcome = "unanswered"
                    if chosen:
                        outcome = "correct" if set(chosen) == set(q["correct_answers"]) else "incorrect"
                    q["result"] = outcome
                    counts[outcome] += 1
                fraction = counts["correct"] / len(questions)
                state["summary"] = dict(**counts, score=round(fraction * 10, 2),
                                        percentage=round(fraction * 100, 2),
                                        duration=state["finished"] - state["started"])
            db.execute("UPDATE attempts SET state = ? WHERE token = ?",
                       (json.dumps(state), state["id"]))
        return jsonify(public(state))

    return app


if __name__ == "__main__":
    create_app().run(host="127.0.0.1", port=5000)
