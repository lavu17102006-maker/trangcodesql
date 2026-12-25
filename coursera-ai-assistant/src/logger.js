import fs from 'fs';
import path from 'path';
import { LOG_FOLDER } from './config.js';
import { ensureDirectory } from './utils.js';

function getLogFilePath() {
  const date = new Date();
  const stamp = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  return path.join(LOG_FOLDER, `${stamp}.log`);
}

export function log(level, message) {
  try {
    ensureDirectory(LOG_FOLDER);
    const filePath = getLogFilePath();
    const time = new Date().toLocaleTimeString('en-GB', { hour12: false });
    const line = `[${time}] ${level.toUpperCase()} ${message}\n`;
    fs.appendFileSync(filePath, line, 'utf8');
  } catch (error) {
    // Logging failures should not crash the app.
  }
}

export function info(message) {
  log('INFO', message);
}

export function warn(message) {
  log('WARN', message);
}

export function error(message) {
  log('ERROR', message);
}
