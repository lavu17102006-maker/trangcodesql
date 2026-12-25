import json
import unittest
from collections import Counter

import pymupdf
from PIL import Image, ImageChops

from extract_questions import ROOT, answer_from, options_from


class ExtractionTests(unittest.TestCase):
    def test_conservative_parsing(self):
        self.assertEqual(answer_from("Answer: A, C"), ["A", "C"])
        self.assertEqual(answer_from("A or B"), [])
        self.assertEqual(answer_from("Câu hỏi không rõ"), [])
        self.assertEqual(options_from("What is true?\nA. True\nB. False"), ["A", "B"])
        self.assertEqual(options_from("A. First\nC. Third"), [])
        self.assertEqual(options_from("A. One\nB. Two\nA. Other"), [])

    def test_full_bank_and_report(self):
        path = ROOT / "data"
        report = json.loads((path / "extraction_report.json").read_text(encoding="utf-8"))
        bank = json.loads((path / "questions.json").read_text(encoding="utf-8"))
        rows = json.loads((path / "extraction_pages.json").read_text(encoding="utf-8"))
        self.assertEqual(report["total_pages"], 386)
        self.assertEqual(len(bank), report["valid_questions"])
        self.assertGreaterEqual(len(bank), 60)
        self.assertEqual({row["page"] for row in rows}, set(range(1, 387)))
        self.assertEqual(report["total_pages"], len(bank) + len(report["manual_review"]) + len(report["excluded"]))
        self.assertEqual(len({q["id"] for q in bank}), len(bank))
        self.assertFalse({q["source_page"] for q in bank} & {x["page"] for x in report["excluded"] + report["manual_review"]})
        self.assertEqual(Counter(q["type"] for q in bank), {"single":report["single"], "multiple":report["multiple"]})
        self.assertEqual(len({rows[q["source_page"]-1]["image_hash"] for q in bank}), len(bank))
        for question in bank:
            self.assertTrue(set(question["correct_answers"]) <= set(question["options"]))
            self.assertTrue(question["correct_answers"])
            x0, y0, x1, y1 = rows[question["source_page"]-1]["crop"]
            self.assertLess(y1, 950)
            with Image.open(ROOT / "static" / question["image"]) as image:
                self.assertEqual(image.format, "PNG")
                self.assertEqual(image.size, (x1-x0, y1-y0))
        self.assertEqual({p.name for p in (ROOT / "static/questions").glob("*.png")},
                         {q["image"].split("/")[-1] for q in bank})

    def test_crop_matches_source_at_beginning_middle_and_end(self):
        bank = json.loads((ROOT / "data/questions.json").read_text(encoding="utf-8"))
        rows = json.loads((ROOT / "data/extraction_pages.json").read_text(encoding="utf-8"))
        with pymupdf.open(ROOT / "SWT.pdf") as source:
            for question in (bank[0], bank[len(bank)//2], bank[-1]):
                page = question["source_page"]
                pix = source[page-1].get_pixmap(alpha=False)
                image = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
                expected = image.crop(rows[page-1]["crop"])
                with Image.open(ROOT / "static" / question["image"]) as actual:
                    self.assertIsNone(ImageChops.difference(expected, actual).getbbox())