import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

export const BROWSER_TIMEOUT = Number(process.env.BROWSER_TIMEOUT || 30000);
export const PAGE_TIMEOUT = Number(process.env.PAGE_TIMEOUT || 30000);
export const VIDEO_CHECK_INTERVAL = Number(process.env.VIDEO_CHECK_INTERVAL || 5000);
export const MAX_TRANSCRIPT_LENGTH = Number(process.env.MAX_TRANSCRIPT_LENGTH || 12000);
export const VIDEO_SPEED = [1, 1.25, 1.5, 1.75, 2].includes(Number(process.env.VIDEO_SPEED))
	? Number(process.env.VIDEO_SPEED)
	: 2;
export const AUTO_EXTRACT_TRANSCRIPT = process.env.AUTO_EXTRACT_TRANSCRIPT !== 'false';
export const AUTO_ANALYZE_QUESTIONS = process.env.AUTO_ANALYZE_QUESTIONS !== 'false';
export const AUTO_ANALYZE_LABS = process.env.AUTO_ANALYZE_LABS !== 'false';
export const QUESTION_DELAY_MS = Math.max(0, Number(process.env.QUESTION_DELAY_MS || 1500));

export const BROWSER_DATA_FOLDER = path.join(projectRoot, 'data', 'browser-data');
export const TRANSCRIPT_FOLDER = path.join(projectRoot, 'data', 'transcripts');
export const LOG_FOLDER = path.join(projectRoot, 'data', 'logs');

export const COURSE_URL = process.env.COURSE_URL || '';

export const AI_PROVIDER = (process.env.AI_PROVIDER || 'openai').toLowerCase();
export const AI_API_KEY = process.env.AI_API_KEY || '';
export const AI_BASE_URL = process.env.AI_BASE_URL || 'https://api.openai.com/v1';
export const AI_MODEL = process.env.AI_MODEL || 'gpt-4o-mini';

export const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
export const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.1';

export const PROJECT_ROOT = projectRoot;
