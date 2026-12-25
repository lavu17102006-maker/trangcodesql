import { AUTO_EXTRACT_TRANSCRIPT, QUESTION_DELAY_MS } from './config.js';
import { askAI } from './ai.js';
import { getCourseTitle, getLessonTitle } from './coursera.js';
import { getTranscriptForLesson, openTranscript } from './transcript.js';
import { detectQuestions, extractLabInstructions, extractStarterCode, formatQuestion } from './question.js';
import { sleep } from './utils.js';

function normalizeQuestion(question, choices) {
  return `${question} ${(choices || []).join(' ')}`.toLowerCase().replace(/\s+/g, ' ').trim();
}

function getSection(response, section, nextSections = []) {
  const next = nextSections.length ? `(?=${nextSections.map((name) => `\\s*${name}:`).join('|')}|$)` : '$';
  return response.match(new RegExp(`${section}:\\s*([\\s\\S]*?)${next}`, 'i'))?.[1]?.trim() || '';
}

export function renderQuestionAnalysis(item, response, index) {
  const answer = response.match(/^\s*ANSWER:\s*(.+)$/im)?.[1]?.trim() || 'Unclear';
  const confidence = response.match(/^\s*CONFIDENCE:\s*(.+)$/im)?.[1]?.trim() || 'Not stated';
  const reason = getSection(response, 'REASON', ['OPTION ANALYSIS', 'TRANSCRIPT EVIDENCE']);
  const optionAnalysis = getSection(response, 'OPTION ANALYSIS', ['TRANSCRIPT EVIDENCE']);
  const evidence = getSection(response, 'TRANSCRIPT EVIDENCE');

  console.log(`\nQuestion ${index}:\n${formatQuestion(item.question, item.choices)}`);
  console.log(`\nAI SUGGESTION: ${answer}\n\nReason:\n${reason || response}\n\nConfidence:\n${confidence}`);
  if (optionAnalysis) console.log(`\nOption analysis:\n${optionAnalysis}`);
  console.log(`\nTranscript evidence:\n${evidence || 'Not found.'}`);
}

export async function analyzeAllQuestions(page, { transcript, lessonTitle, courseName } = {}) {
  const questions = await detectQuestions(page);
  const title = lessonTitle || await getLessonTitle(page);
  const course = courseName || await getCourseTitle(page);
  let lessonTranscript = transcript || '';

  if (!lessonTranscript && AUTO_EXTRACT_TRANSCRIPT) {
    await openTranscript(page);
    lessonTranscript = await getTranscriptForLesson(page, course, title);
  }

  console.log(`Questions detected: ${questions.length}`);
  console.log(`Transcript: ${lessonTranscript ? 'AVAILABLE' : 'NOT AVAILABLE'}`);
  if (!questions.length) return { questions, results: [], transcript: lessonTranscript };

  const results = [];
  const seen = new Map();
  for (let index = 0; index < questions.length; index += 1) {
    const item = questions[index];
    console.log(`Analyzing question ${index + 1}/${questions.length}...`);
    const key = normalizeQuestion(item.question, item.choices);
    let response = seen.get(key);
    if (response) {
      console.log('Using cached AI analysis.');
    } else {
      response = await askAI({
        question: item.question,
        choices: item.choices,
        transcript: lessonTranscript,
        lessonTitle: title,
      });
      seen.set(key, response);
    }
    results.push({ ...item, response });
    renderQuestionAnalysis(item, response, index + 1);
    if (index + 1 < questions.length) await sleep(QUESTION_DELAY_MS);
  }

  console.log('\nAI ANSWER SUMMARY');
  results.forEach((item, index) => {
    const answer = item.response.match(/^\s*ANSWER:\s*(.+)$/im)?.[1]?.trim() || 'Unclear';
    console.log(`${index + 1}. ${answer}`);
  });
  console.log('\nThese are suggestions only. Choose and submit answers manually in the browser.');
  return { questions, results, transcript: lessonTranscript };
}

export async function analyzeLab(page, { transcript, lessonTitle } = {}) {
  const title = lessonTitle || await getLessonTitle(page);
  const instructions = await extractLabInstructions(page);
  const starterCode = await extractStarterCode(page);
  const response = await askAI({
    question: instructions,
    choices: [],
    transcript: transcript || '',
    lessonTitle: title,
    taskType: 'lab',
    starterCode,
  });

  console.log('\nLAB DETECTED');
  console.log(`\nTask:\n${instructions || 'No lab instructions detected.'}`);
  console.log(`\nStarter code:\n${starterCode || 'No starter code found.'}`);
  console.log(`\nAI SOLUTION:\n${response}`);
  console.log('\nReview and use any code manually. The assistant will not paste, run, grade, or submit it.');
  return { instructions, starterCode, response, transcript };
}