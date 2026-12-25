import argparse
import hashlib
import json
import os
import re
import shutil
from itertools import islice
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np
import pymupdf as fitz
import pytesseract
from PIL import Image

ROOT = Path(__file__).resolve().parent
NOT_QUESTION = re.compile(r"\bNOT\s+QUESTION\b", re.I)
OPTION = re.compile(r"^\s*[\[(]?([A-Z])\s*[.)\]:]\s*(\S.*)$")
ANSWER = re.compile(r"^(?:(?:correct\s+)?answers?|đáp\s*án|ans)\s*[:.-]?\s*", re.I)
CHOICE_COUNT = re.compile(r"\b(?:choose|select|identify|pick|which)\s+(?:exactly\s+)?(two|three|four|five|six|seven|[2-9])\b", re.I)
WINDOWS_TESSERACT = Path("C:/Program Files/Tesseract-OCR/tesseract.exe")


def crop_bounds(image):
    """Locate the slide between the toolbar and the horizontal scroll track."""
    if abs(image.width / image.height - 1975 / 1037) > 0.012:
        return None
    gray = cv2.resize(cv2.cvtColor(np.asarray(image), cv2.COLOR_RGB2GRAY), (1975, 1037))
    outer = np.median(gray[350:875, 590:610])
    if not 235 <= outer <= 250:
        return None
    # Detect side borders over a tall span so words inside the slide cannot move the crop.
    surround = gray[350:875, :]
    left = np.flatnonzero(np.mean(abs(surround[:, 610:632].astype(float)-outer)>10, axis=0) > .8)
    right = np.flatnonzero(np.mean(abs(surround[:, 1674:1700].astype(float)-outer)>10, axis=0) > .8)
    x0 = int(left[0])+610 if len(left) else 618
    x1 = int(right[-1])+1675 if len(right) else 1687
    # The top is flush to the editor viewport. The scrollbar starts below the slide.
    if not 615 <= x0 <= 624:
        x0 = 618
    if not 1682 <= x1 <= 1692:
        x1 = 1687
    return tuple(round(v * scale) for v, scale in zip((x0, 327, x1, 905),
                 (image.width/1975, image.height/1037)*2))


def options_from(text):
    labels = [m[1] for line in text.splitlines() if (m := OPTION.match(line))]
    expected = [chr(65+i) for i in range(len(labels))]
    return labels if len(labels) >= 2 and labels == expected else []


def answer_from(text):
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    if not lines:
        return []
    raw = ANSWER.sub("", lines[0]).strip()
    if re.fullmatch(r"(?:[A-Z]{1,8}|[A-Z](?:[\s,;/+&.-]+[A-Z]){1,8})[.)]?", raw):
        labels = re.findall(r"[A-Z]", raw.upper())
        return labels if len(set(labels)) == len(labels) else []
    return []


def ocr(image, mode):
    return pytesseract.image_to_string(image, lang="eng", config=f"--psm {mode}", timeout=30)


def note_line(image):
    scale = (image.width/1975, image.height/1037)*2
    gray = image.crop(tuple(round(v*s) for v,s in zip((305,968,1930,995), scale))).convert("L")
    mask = gray.point(lambda value: 255 if value < 145 else 0)
    ink = mask.getbbox()
    return gray, mask.crop(ink).tobytes() if ink else b"", ink


def extract_one(item):
    number, image, texts, glyphs = item
    bounds = crop_bounds(image)
    if not bounds:
        return dict(page=number, reason="unrecognized_layout")
    x0, y0, x1, y1 = bounds
    slide = image.crop(bounds)
    main, notes = texts
    row = dict(page=number, crop=list(bounds))
    if NOT_QUESTION.search(main):
        return dict(**row, reason="not_question")
    if number <= 7:
        return dict(**row, reason="intro_or_capture")
    if np.median(np.asarray(slide.convert("L"))) < 75:
        highlighted = np.asarray(slide)
        red = (highlighted[:,:,0] > 125) & (highlighted[:,:,0].astype(int) - highlighted[:,:,1] > 70)
        contrast = Image.fromarray(np.where(red, 0, 255).astype(np.uint8))
        marker = ocr(contrast, 11)
        return dict(**row, reason="not_question" if NOT_QUESTION.search(marker) else "blank_or_divider")
    labels = options_from(main)
    answers = answer_from(notes)
    gray, fingerprint_note, ink = note_line(image)
    # Exact glyph matches use visually checked examples from the same screenshot set.
    note_text = ""
    if fingerprint_note in glyphs:
        note_text = glyphs[fingerprint_note]
        answers = [note_text]
    elif ink:
        note_img = gray.crop((max(0,ink[0]-5), max(0,ink[1]-3),
                              min(gray.width,ink[2]+5), min(gray.height,ink[3]+3)))
        note_img = note_img.resize((note_img.width*3, note_img.height*3), Image.Resampling.LANCZOS)
        note_text = ocr(note_img, 7).strip()
        note_answer = answer_from(note_text)
        if answers and note_answer and set(answers) != set(note_answer):
            answers = []
        elif not answers:
            second = answer_from(ocr(note_img, 13))
            if note_answer and set(note_answer) == set(second):
                answers = note_answer
    else:
        answers = []
    if not labels:
        alternate = ocr(slide, 6)
        if NOT_QUESTION.search(alternate):
            return dict(**row, reason="not_question")
        labels = options_from(alternate) or options_from(ocr(slide, 11))
    fingerprint = hashlib.sha256(slide.tobytes()).hexdigest()
    normalized = re.sub(r"[^a-z0-9]+", "", main.lower())
    semantic = hashlib.sha256(normalized.encode()).hexdigest() if len(normalized) >= 65 else ""
    row.update(option_candidates=labels, answer_candidates=answers, note_ocr=note_text,
               note_text=notes.strip(), image_hash=fingerprint, text_hash=semantic)
    reasons = []
    if not labels:
        reasons.append("missing_options")
    # These captures visibly cut off question text or a diagram in the source PDF.
    if number in {186, 244, 246}:
        reasons.append("incomplete_source_image")
    if not answers or any(a not in labels for a in answers):
        reasons.append("unconfirmed_answer")
    count = CHOICE_COUNT.search(main)
    if count:
        numbers = {"two":2, "three":3, "four":4, "five":5, "six":6, "seven":7}
        token = count[1].lower()
        expected = int(token) if token.isdigit() else numbers[token]
        if len(answers) != expected:
            reasons.append("selection_count_conflict")
    if re.search(r"^\s*(?:correct answers?|answers?|đáp án)\s*[:=]", main, re.I | re.M):
        reasons.append("possible_answer_in_slide")
    row["issues"] = reasons
    folder = ROOT / "data/review_images"
    slide.save(folder / f"question_{number:03d}.png")
    return row


def render(page):
    pix = page.get_pixmap(alpha=False)
    return Image.frombytes("RGB", (pix.width, pix.height), pix.samples)


def source_items(document):
    samples = {9:"A", 8:"B", 25:"C", 35:"D"}
    glyphs = {note_line(render(document[page-1]))[1]: label
              for page, label in samples.items()} if len(document) == 386 else {}
    glyphs.pop(b"", None)
    for number, page in enumerate(document, 1):
        image = render(page)
        sx, sy = page.rect.width / 1975, page.rect.height / 1037
        slide = page.get_text(clip=fitz.Rect(619*sx, 321*sy, 1687*sx, 908*sy))
        note = page.get_text(clip=fitz.Rect(295*sx, 965*sy, 1925*sx, 1002*sy))
        yield number, image, (slide, note), glyphs


def write_json(path, data):
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    temp.replace(path)


def build_bank(rows, manual):
    questions, review, excluded = [], [], []
    seen = {}
    for row in rows:
        page = row["page"]
        name = f"question_{page:03d}.png"
        if "reason" in row:
            excluded.append(row)
            continue
        if row["issues"] and str(page) not in manual:
            review.append(row)
            continue
        override = manual.get(str(page), {})
        labels = override.get("options", row["option_candidates"])
        answers = override.get("answers", row["answer_candidates"])
        if len(labels) < 2 or labels != [chr(65+i) for i in range(len(labels))] or not answers or len(set(answers)) != len(answers) or not set(answers) <= set(labels):
            raise ValueError(f"Invalid options or answers for page {page}")
        hashes = [row["image_hash"]]
        if row["text_hash"]:
            hashes.append(row["text_hash"])
        original = next((seen[key] for key in hashes if key in seen), None)
        if original:
            excluded.append(dict(page=page, reason="duplicate", duplicate_of=original))
            continue
        seen.update(dict.fromkeys(hashes, page))
        target = ROOT / "static/questions" / name
        source = ROOT / "data/review_images" / name
        if not target.exists() or target.stat().st_mtime < source.stat().st_mtime:
            shutil.copyfile(source, target)
        questions.append(dict(id=page, source_page=page, image=f"questions/{name}",
                              options=labels, correct_answers=answers,
                              type="single" if len(answers)==1 else "multiple", status="verified"))
    report = dict(total_pages=len(rows), valid_questions=len(questions),
                  excluded_pages=len(excluded), duplicate_questions=sum(r["reason"]=="duplicate" for r in excluded),
                  single=sum(q["type"]=="single" for q in questions),
                  multiple=sum(q["type"]=="multiple" for q in questions),
                  missing_answers=[r["page"] for r in review if "unconfirmed_answer" in r["issues"]],
                  missing_options=[r["page"] for r in review if "missing_options" in r["issues"]],
                  exclusion_reasons=dict(Counter(r["reason"] for r in excluded)),
                  excluded=excluded, pending_review=len(review), manual_review=review)
    write_json(ROOT / "data/questions.json", questions)
    write_json(ROOT / "data/extraction_report.json", report)
    # Keep public files limited to the final verified bank.
    allowed = {Path(q["image"]).name for q in questions}
    for path in (ROOT / "static/questions").glob("question_*.png"):
        if path.name not in allowed:
            path.unlink()
    return report


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--rebuild", action="store_true", help="Apply manual fixes without running OCR again")
    args = parser.parse_args()
    for folder in ("data", "data/review_images", "static/questions"):
        (ROOT / folder).mkdir(parents=True, exist_ok=True)
    rows_path = ROOT / "data/extraction_pages.json"
    manual_path = ROOT / "data/manual.json"
    if args.rebuild:
        rows = json.loads(rows_path.read_text(encoding="utf-8"))
    else:
        tesseract = os.environ.get("TESSERACT_CMD") or shutil.which("tesseract")
        pytesseract.pytesseract.tesseract_cmd = tesseract or str(WINDOWS_TESSERACT)
        pytesseract.get_tesseract_version()
        os.environ.setdefault("OMP_THREAD_LIMIT", "1")
        rows = []
        with fitz.open(ROOT / "SWT.pdf") as document, ThreadPoolExecutor(max_workers=4) as pool:
            items = iter(source_items(document))
            while batch := list(islice(items, 12)):
                rows.extend(pool.map(extract_one, batch))
                print(f"{len(rows)}/{len(document)}", flush=True)
        write_json(rows_path, rows)
    manual = json.loads(manual_path.read_text(encoding="utf-8")) if manual_path.exists() else {}
    report = build_bank(rows, manual)
    print({k:v for k,v in report.items() if isinstance(v,int)}, flush=True)


if __name__ == "__main__":
    main()
