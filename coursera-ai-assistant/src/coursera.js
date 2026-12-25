import { log, warn } from './logger.js';
import { PAGE_TIMEOUT } from './config.js';

export async function getCourseTitle(page) {
  if (!page) return 'Unknown course';

  const possible = [
    'h1',
    'h2',
    '[data-testid*="course-title"]',
    '[class*="course-title"]',
    '[class*="title"]',
  ];

  for (const selector of possible) {
    try {
      const locator = page.locator(selector);
      const count = await locator.count();
      if (!count) continue;

      for (let i = 0; i < Math.min(count, 10); i += 1) {
        const text = await locator.nth(i).textContent().catch(() => '');
        if (text && text.trim().length > 3 && !/^\s*\d+\s*$/.test(text.trim())) {
          return text.trim();
        }
      }
    } catch {
      // try next selector
    }
  }

  return 'Unknown course';
}

export async function getLessonTitle(page) {
  if (!page) return 'Unknown lesson';

  const candidates = [
    'h1',
    'h2',
    'h3',
    '[data-testid*="lesson"]',
    '[class*="lesson"]',
    '[class*="module"]',
  ];

  for (const selector of candidates) {
    try {
      const locator = page.locator(selector);
      const count = await locator.count();
      if (!count) continue;

      for (let i = 0; i < Math.min(count, 20); i += 1) {
        const text = await locator.nth(i).textContent().catch(() => '');
        const cleaned = text ? text.trim() : '';
        if (!cleaned || cleaned.length <= 3) continue;

        const isLikelyCourseHeader = /course|module|week/i.test(cleaned) && !/lesson/i.test(cleaned);
        if (isLikelyCourseHeader) continue;

        return cleaned;
      }
    } catch {
      // next candidate
    }
  }

  try {
    const title = await page.title();
    if (title && title.trim()) return title.trim();
  } catch {
    // ignore
  }

  return 'Unknown lesson';
}

export async function detectPageType(page) {
  if (!page) return 'UNKNOWN';

  try {
    const video = page.locator('video');
    if ((await video.count()) > 0) return 'VIDEO';
  } catch {
    // continue
  }

  const text = (await page.locator('body').textContent().catch(() => '') || '').toLowerCase();
  const hasCodeEditor = await page.locator('pre, code, textarea, [contenteditable="true"], [class*="editor" i]').count().catch(() => 0);
  if (/\b(lab|coding exercise|programming assignment)\b/.test(text) && hasCodeEditor) return 'LAB';
  if (/\b(assignment|project submission)\b/.test(text)) return 'ASSIGNMENT';
  if (/\b(quiz|assessment|graded|exam)\b/.test(text)) return 'QUIZ';
  if (/\b(practice|check your understanding|knowledge check)\b/.test(text)) return 'PRACTICE';
  if (/\b(reading|article|reading assignment)\b/.test(text)) return 'READING';

  const hasForm = await page.locator('form').count().catch(() => 0);
  const hasRadio = await page.locator('input[type="radio"]').count().catch(() => 0);
  const hasCheckbox = await page.locator('input[type="checkbox"]').count().catch(() => 0);

  if (hasRadio || hasCheckbox) return 'PRACTICE';
  if (hasForm) return 'QUIZ';

  return 'UNKNOWN';
}

export async function goNextLesson(page) {
  if (!page) return false;

  if (await hasSubmissionButton(page)) {
    console.log('Assessment ready. Please review and submit manually in the browser.');
  }

  const possibleSelectors = [
    'button:has-text("Next")',
    'button:has-text("Next lesson")',
    'a:has-text("Next")',
    'a:has-text("Next lesson")',
    '[aria-label*="Next lesson"]',
    '[data-testid*="next"]',
  ];

  for (const selector of possibleSelectors) {
    try {
      const locator = page.locator(selector);
      const count = await locator.count();
      if (!count) continue;

      const candidate = locator.first();
      if (await candidate.evaluate(isSubmissionButton).catch(() => true)) {
        console.log('Assessment ready. Please review and submit manually in the browser.');
        continue;
      }
      const text = (await candidate.textContent().catch(() => '') || '').trim();
      if (/next/i.test(text) || /next/i.test(await candidate.getAttribute('aria-label').catch(() => ''))) {
        try {
          await candidate.click({ timeout: 5000 });
          return true;
        } catch {
          // Try another normal next-content control.
        }
      }
    } catch {
      // fallback
    }
  }

  return false;
}

export function isSubmissionButton(element) {
  const label = [
    element?.textContent,
    element?.getAttribute?.('aria-label'),
    element?.getAttribute?.('title'),
    element?.getAttribute?.('value'),
  ].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  return /\b(submit(?:\s+(?:quiz|assignment|exam))?|check answer|grade|finish|complete assessment)\b/i.test(label);
}

export async function hasSubmissionButton(page) {
  if (!page) return false;
  const buttons = page.locator('button, input[type="submit"], [role="button"]');
  const count = await buttons.count().catch(() => 0);
  for (let index = 0; index < Math.min(count, 100); index += 1) {
    if (await buttons.nth(index).evaluate(isSubmissionButton).catch(() => false)) return true;
  }
  return false;
}

export async function requiresManualConfirmation(page) {
  const text = await page?.locator('body').textContent().catch(() => '') || '';
  return /\bi am\b|\bi certify\b|\bi agree\b|honor code|academic integrity|identity confirmation/i.test(text);
}

export async function waitForPageReady(page) {
  if (!page) return false;

  try {
    await page.waitForLoadState('domcontentloaded', { timeout: PAGE_TIMEOUT }).catch(() => {});
    await page.waitForLoadState('networkidle', { timeout: PAGE_TIMEOUT }).catch(() => {});
    return true;
  } catch {
    return false;
  }
}
