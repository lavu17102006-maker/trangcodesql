import fs from 'fs';
import path from 'path';

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function sanitizeFilename(value) {
  if (!value) return 'lesson';
  return String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\-_\s]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .toLowerCase();
}

export function formatTime(totalSeconds) {
  const safeSeconds = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0;
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) {
    return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
  }

  return [minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

export function drawProgressBar(current, total, width = 30) {
  const safeCurrent = Number.isFinite(current) ? current : 0;
  const safeTotal = Number.isFinite(total) && total > 0 ? total : 1;
  const ratio = Math.min(Math.max(safeCurrent / safeTotal, 0), 1);
  const filled = Math.round(width * ratio);
  const empty = width - filled;
  return `${'█'.repeat(filled)}${'░'.repeat(empty)} ${Math.round(ratio * 100)}%`;
}

export function ensureDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

export function safeText(locator, fallback = '') {
  return locator
    .count()
    .then((count) => {
      if (!count) return fallback;
      return locator.first().textContent().catch(() => fallback);
    })
    .then((text) => {
      if (typeof text !== 'string') return fallback;
      return text.trim() || fallback;
    })
    .catch(() => fallback);
}

export async function safeClick(locator, options = {}) {
  try {
    const count = await locator.count();
    if (!count) return false;
    await locator.first().click({ timeout: options.timeout || 5000, trial: false }).catch(() => false);
    return true;
  } catch {
    return false;
  }
}

export function safeGetAttribute(locator, attributeName, fallback = '') {
  return locator
    .count()
    .then((count) => {
      if (!count) return fallback;
      return locator.first().getAttribute(attributeName).catch(() => fallback);
    })
    .then((value) => value || fallback)
    .catch(() => fallback);
}

export function ensureFileExists(filePath) {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, '', 'utf8');
  }
}

export function uniqueArray(items) {
  return [...new Set(items.filter(Boolean))];
}

export function toTitleCase(value) {
  return String(value || '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

export function truncateTranscript(text, maxLength = 12000) {
  if (!text) return '';
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 80).trim()}... [truncated]`;
}

export function joinPathSegments(...segments) {
  return path.join(...segments);
}
