# Coursera AI Study Assistant

A Node.js study assistant that opens Coursera in a persistent Chromium browser, helps you watch learning videos, reads transcript text when available, recognizes lesson pages and questions, and sends relevant context to an AI provider for explanation and suggested answers.

This tool is designed as a learning companion only. It does not auto-submit quizzes, assignments, or graded work.

## Requirements

- Node.js 18+
- Chromium browser via Playwright

## Setup on Windows

1. Install Node.js 18 or later.
2. In the project folder, run:

```powershell
npm install
npx playwright install chromium
copy .env.example .env
```

3. Edit .env and set your Coursera course URL and AI configuration.
4. Start the app:

```powershell
npm start
```

## Environment variables

Example configuration:

```env
COURSE_URL=https://www.coursera.org/learn/example-course/home/week/1
AI_PROVIDER=openai
AI_API_KEY=
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini

OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama3.1

MAX_TRANSCRIPT_LENGTH=12000
VIDEO_SPEED=2
AUTO_EXTRACT_TRANSCRIPT=true
AUTO_ANALYZE_QUESTIONS=true
AUTO_ANALYZE_LABS=true
QUESTION_DELAY_MS=1500
```

### Use OpenAI-compatible APIs

Set `AI_PROVIDER=openai` and provide:

- `AI_API_KEY`
- `AI_BASE_URL` (for example OpenAI-compatible gateway)
- `AI_MODEL`

### Use Ollama locally

Set `AI_PROVIDER=ollama` and start Ollama locally, then:

```powershell
ollama pull llama3.1
```

Then configure:

```env
AI_PROVIDER=ollama
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama3.1
```

## First-time usage

1. Launch the app with `npm start`.
2. A Chromium browser window will open.
3. Log in to Coursera manually the first time.
4. If `COURSE_URL` is missing, the app will ask you to provide it in the terminal.
5. Use the menu to play video, inspect questions, extract transcripts, and ask AI for explanations.

## Menu options

- 1: Play video
- 2: Pause video
- 3: Show video information
- 4: Get transcript
- 5: Ask AI about current lesson
- 6: Detect question
- 7: Ask AI about detected question
- 8: Next lesson
- 9: Refresh page information
- 10: Study Mode
- 11: Set video speed (1x, 1.25x, 1.5x, 1.75x, or 2x)
- 12: Skip forward 30 seconds
- 13: Skip forward 60 seconds
- 0: Exit

## Study Mode

Study mode will:

1. Detect the page type.
2. Extract transcript text when available and play video lessons at the configured speed.
3. Summarize reading pages and analyze all detected questions sequentially, using transcript evidence first.
4. Recognize coding labs and provide a suggested solution with an explanation; code is never pasted or run automatically.
5. Wait for the learner to choose whether to continue to the next normal lesson link.

Assessment answers are suggestions only. The assistant never selects answers, confirms identity or honor-code statements, runs grading, or submits an assessment. The learner must complete those actions manually in the browser.

## Important safety rules

The assistant does not:

- click answer choices in graded assessments
- submit any quiz or exam
- auto-complete assignments
- pretend it has submitted work

It only reads the page content and provides educational explanations and suggested answers for the learner to review.

## Troubleshooting

### Browser fails to start

Run:

```powershell
npx playwright install chromium
```

### Coursera page is not loading

- Verify that `COURSE_URL` is correct.
- Confirm you are logged in manually.
- Refresh the page and re-run the app.

### Transcript is unavailable

Some lessons do not expose transcript text in the DOM. The app will show:

```text
Transcript not available.
```

and continue normally.

### AI provider is unavailable

Check:

- `AI_PROVIDER`
- `.env` values
- network access
- local Ollama server status

### Coursera selectors changed

The app includes multiple fallback selectors and intentionally avoids single hardcoded DOM IDs when possible.

If the page layout changes drastically, you can inspect the page and add more selectors in the relevant module under `src/`.

## Project structure

```text
coursera-ai-assistant/
├── package.json
├── .env.example
├── .gitignore
├── README.md
├── data/
│   ├── browser-data/
│   ├── transcripts/
│   └── logs/
└── src/
    ├── index.js
    ├── config.js
    ├── browser.js
    ├── coursera.js
    ├── video.js
    ├── transcript.js
    ├── question.js
    ├── ai.js
    ├── menu.js
    ├── logger.js
    └── utils.js
```

## License

This project is for educational and personal use only.
