import fs from 'fs';
import path from 'path';
import { TRANSCRIPT_FOLDER, PAGE_TIMEOUT, MAX_TRANSCRIPT_LENGTH } from './config.js';
import { log, warn } from './logger.js';
import { ensureDirectory, sanitizeFilename, truncateTranscript } from './utils.js';

const TRANSCRIPT_SELECTORS = [
  '[data-testid*="transcript"]',
  '[class*="transcript"]',
  '[aria-label*="Transcript"]',
  'button:has-text("Transcript")',
  'button:has-text("Show transcript")',
  'text=/Transcript/i',
  'text=/Show transcript/i',
  '[role="button"][aria-label*="Transcript" i]',
];

export async function openTranscript(page) {
  if (!page) return false;

  for (const selector of TRANSCRIPT_SELECTORS) {
    try {
      const locator = page.locator(selector);
      const count = await locator.count();
      if (!count) continue;

      const candidate = locator.first();
      const text = await candidate.textContent().catch(() => '');
      if (text && /transcript|show transcript/i.test(text)) {
        await candidate.click({ timeout: 4000 }).catch(() => {});
        return true;
      }

      const ariaLabel = await candidate.getAttribute('aria-label').catch(() => '');
      if (ariaLabel && /transcript/i.test(ariaLabel)) {
        await candidate.click({ timeout: 4000 }).catch(() => {});
        return true;
      }
    } catch {
      // continue trying fallback selectors
    }
  }

  return false;
}

export async function extractTranscript(page) {
  if (!page) return '';

  const textBlocks = [];
  const selectors = [
    'div',
    'p',
    'span',
    'li',
    'section',
    '[data-testid*="transcript"]',
    '[class*="transcript"]',
    '[aria-label*="Transcript"]',
  ];

  for (const selector of selectors) {
    try {
      const locator = page.locator(selector);
      const count = await locator.count();
      if (!count) continue;

      for (let index = 0; index < Math.min(count, 150); index += 1) {
        const item = locator.nth(index);
        const text = await item.textContent().catch(() => '');
        if (!text) continue;

        const cleaned = cleanTranscript(text);
        if (cleaned && cleaned.length > 25) {
          textBlocks.push(cleaned);
        }
      }
    } catch {
      // Ignore selector issues and continue
    }
  }

  const transcript = combineTranscriptText(textBlocks);
  if (transcript) {
    log('INFO', 'Transcript extracted');
  }
  return transcript;
}

export function cleanTranscript(text) {
  if (!text) return '';

  const normalized = String(text)
    .replace(/\r/g, '\n')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+\|\s+/g, ' ')
    .replace(/\u00A0/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/\t+/g, ' ');

  const lines = normalized
    .split(/\n+/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .filter((line) => !/^\d{1,2}:\d{2}(?:\s*[-–]\s*\d{1,2}:\d{2})?$/i.test(line));

  const deduped = [];
  const seen = new Set();
  for (const line of lines) {
    if (!seen.has(line)) {
      seen.add(line);
      deduped.push(line);
    }
  }

  return deduped.join('\n').trim();
}

function combineTranscriptText(blocks) {
  const merged = blocks
    .flatMap((block) => block.split(/\n+/))
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !/^\d{1,2}:\d{2}(?:\s*[-–]\s*\d{1,2}:\d{2})?$/i.test(line));

  const unique = [];
  const seen = new Set();
  for (const line of merged) {
    if (!seen.has(line)) {
      seen.add(line);
      unique.push(line);
    }
  }

  return unique.join(' ').trim();
}

export function saveTranscript(courseName, lessonName, text) {
  ensureDirectory(TRANSCRIPT_FOLDER);

  const baseName = [courseName || 'course', lessonName || 'lesson']
    .map((part) => sanitizeFilename(part))
    .filter(Boolean)
    .join('_');

  const fileName = `${baseName || 'lesson'}.txt`;
  const filePath = path.join(TRANSCRIPT_FOLDER, fileName);

  const content = truncateTranscript(text, MAX_TRANSCRIPT_LENGTH || 12000);
  fs.writeFileSync(filePath, content, 'utf8');
  return filePath;
}

export async function getTranscriptForLesson(page, courseName, lessonName) {
  const transcript = await extractTranscript(page);
  if (!transcript) {
    warn('Transcript not available');
    console.log('Transcript not available.');
    return '';
  }

  const filePath = saveTranscript(courseName, lessonName, transcript);
  log('INFO', `Transcript saved to ${path.basename(filePath)}`);
  return transcript;
}
