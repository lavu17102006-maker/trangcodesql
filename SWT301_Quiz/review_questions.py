import argparse
import io
import json
import threading

import pymupdf
from flask import Flask, abort, jsonify, render_template, request, send_file

from extract_questions import ROOT, build_bank, write_json

app = Flask(__name__)
lock = threading.Lock()
rows_path = ROOT / "data/extraction_pages.json"
manual_path = ROOT / "data/manual.json"


def read(path, default):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else default


@app.get("/")
def review():
    return render_template("review.html")


@app.get("/api/pages")
def pages():
    with lock:
        rows = read(rows_path, [])
        manual = read(manual_path, {})
    return jsonify([{**row, "override": manual.get(str(row["page"]))}
                    for row in rows if "reason" not in row])


@app.get("/original/<int:page>")
def original(page):
    with pymupdf.open(ROOT / "SWT.pdf") as document:
        if not 1 <= page <= len(document):
            abort(404)
        return send_file(io.BytesIO(document[page-1].get_pixmap().tobytes("png")), mimetype="image/png")


@app.get("/crop/<int:page>")
def crop(page):
    name = f"question_{page:03d}.png"
    for folder in ("data/review_images", "static/questions"):
        path = ROOT / folder / name
        if path.is_file():
            return send_file(path, max_age=0)
    abort(404)


@app.post("/api/confirm/<int:page>")
def confirm_page(page):
    if request.host not in {"127.0.0.1:5001", "localhost:5001"}:
        abort(403)
    body = request.json
    if not isinstance(body, dict):
        abort(400)
    options = body.get("options")
    answers = body.get("answers")
    if not isinstance(options, list) or not isinstance(answers, list) or not all(
        isinstance(value, str) for value in options + answers
    ):
        abort(400)
    with lock:
        rows = read(rows_path, [])
        if not any(row["page"] == page and "reason" not in row for row in rows):
            abort(404)
        manual = read(manual_path, {})
        manual[str(page)] = dict(options=options, answers=answers)
        try:
            report = build_bank(rows, manual)
        except ValueError as error:
            return jsonify(error=str(error)), 400
        write_json(manual_path, manual)
    return jsonify(valid=report["valid_questions"])


if __name__ == "__main__":
    argparse.ArgumentParser(description="Review source slides and confirm answer keys locally.").parse_args()
    app.run(host="127.0.0.1", port=5001)
