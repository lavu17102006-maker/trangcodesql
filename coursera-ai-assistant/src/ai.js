import axios from 'axios';
import { AI_PROVIDER, AI_API_KEY, AI_BASE_URL, AI_MODEL, OLLAMA_URL, OLLAMA_MODEL, MAX_TRANSCRIPT_LENGTH } from './config.js';
import { log, warn } from './logger.js';
import { truncateTranscript } from './utils.js';

const responseCache = new Map();

function selectRelevantTranscript(question, transcript) {
  if (!transcript) return '';
  const lowerQuestion = (question || '').toLowerCase();
  const words = lowerQuestion.match(/[a-zA-Z][a-zA-Z0-9_'-]{2,}/g) || [];
  const keywords = [...new Set(words.filter((word) => word.length > 3 && !['what', 'which', 'when', 'where', 'why', 'from', 'with', 'into', 'that', 'this', 'there', 'about'].includes(word.toLowerCase())))];

  if (!keywords.length) return truncateTranscript(transcript, MAX_TRANSCRIPT_LENGTH);

  const chunks = transcript.split(/(?<=[.!?])\s+/);
  const scoring = chunks.map((chunk) => {
    const lowerChunk = chunk.toLowerCase();
    const score = keywords.reduce((total, keyword) => total + (lowerChunk.includes(keyword) ? 2 : 0), 0);
    return { chunk, score };
  });

  const sorted = scoring.filter((item) => item.score > 0).sort((a, b) => b.score - a.score);
  if (sorted.length) {
    const selected = sorted.slice(0, 4).map((item) => item.chunk).join(' ');
    return truncateTranscript(selected, MAX_TRANSCRIPT_LENGTH);
  }

  return '';
}

function buildPrompt({ question, choices, transcript, lessonTitle, taskType, starterCode }) {
  const decodedChoices = Array.isArray(choices) ? choices : [];
  const safeTranscript = selectRelevantTranscript(question, transcript);

  if (taskType === 'lab') {
    return `You are an educational coding tutor. Explain an approach to the lab and provide a code solution only as a reference for the learner. Do not paste, run, grade, or submit code on the learner's behalf.\n\nLesson: ${lessonTitle || 'Unknown lesson'}\nLab instructions:\n${question}\n\nStarter code:\n${starterCode || 'No starter code found.'}\n\nReturn an implementation plan, a clearly labeled code solution, and an explanation of the important decisions and edge cases.`;
  }

  if (taskType === 'summary') {
    return `Summarize this lesson reading for a learner. Use only the supplied text and identify key concepts and takeaways. Do not invent facts.\n\nLesson: ${lessonTitle || 'Unknown lesson'}\nReading:\n${question}`;
  }

  return `You are an educational study assistant. The learner is responsible for choosing and submitting every assessment answer.

For this multiple-choice question:
- Use the transcript first.
- Read the question wording carefully.
- Analyze every option and identify distractors.
- State uncertainty when evidence is insufficient.
- Never invent facts or claim the transcript supports something it does not.

Return exactly these sections:
ANSWER: [letter or state that evidence is insufficient]
CONFIDENCE: HIGH, MEDIUM, or LOW
REASON:
...
OPTION ANALYSIS:
A: ...
B: ...
TRANSCRIPT EVIDENCE:
... (write "Not found." when the transcript has no relevant evidence)

Lesson Title: ${lessonTitle || 'Unknown lesson'}

Question:
${question || 'No question provided.'}

Choices:
${decodedChoices.length ? decodedChoices.map((choice, index) => `${String.fromCharCode(65 + index)}. ${choice}`).join('\n') : 'No choices provided.'}

Relevant transcript:
${safeTranscript || 'No transcript available. Use the question and lesson context only.'}
`;
}

async function askOpenAI(payload) {
  const apiKey = AI_API_KEY;
  if (!apiKey) {
    throw new Error('AI API key is missing. Add AI_API_KEY to .env.');
  }

  const url = `${AI_BASE_URL.replace(/\/$/, '')}/chat/completions`;

  const response = await axios.post(
    url,
    {
      model: AI_MODEL,
      messages: [
        { role: 'system', content: 'You are a helpful educational assistant.' },
        { role: 'user', content: payload },
      ],
      temperature: 0.2,
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 60000,
    }
  );

  const content = response?.data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('AI response format was unexpected.');
  }

  return content;
}

async function askOllama(payload) {
  const url = `${OLLAMA_URL.replace(/\/$/, '')}/api/generate`;

  const response = await axios.post(
    url,
    {
      model: OLLAMA_MODEL,
      prompt: payload,
      stream: false,
      options: {
        temperature: 0.2,
      },
    },
    {
      timeout: 60000,
    }
  );

  const content = response?.data?.response;
  if (!content) {
    throw new Error('Ollama response format was unexpected.');
  }

  return content;
}

export async function askAI({ question, choices, transcript, lessonTitle, taskType, starterCode, force = false }) {
  const normalize = (value) => String(value || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const cacheKey = `${normalize(question)}\n${(choices || []).map(normalize).join('\n')}`;
  if (!force && responseCache.has(cacheKey)) {
    console.log('Using cached AI analysis.');
    return responseCache.get(cacheKey);
  }

  try {
    const prompt = buildPrompt({ question, choices, transcript, lessonTitle, taskType, starterCode });
    log('INFO', 'AI request sent');

    let aiResponse = '';
    if (AI_PROVIDER === 'ollama') {
      aiResponse = await askOllama(prompt);
    } else {
      aiResponse = await askOpenAI(prompt);
    }

    log('INFO', 'AI response received');
    const result = aiResponse.trim();
    responseCache.set(cacheKey, result);
    return result;
  } catch (error) {
    warn(`AI request failed: ${error?.message || String(error)}`);
    return `AI unavailable. ${error?.message || 'Please check your AI provider configuration and connectivity.'}`;
  }
}
