import { chromium } from 'playwright';
import path from 'path';
import { BROWSER_DATA_FOLDER, BROWSER_TIMEOUT, PAGE_TIMEOUT } from './config.js';
import { log, warn } from './logger.js';
import { ensureDirectory } from './utils.js';

let browserContext = null;
let mainPage = null;
let browserInstance = null;

export async function createBrowser() {
  try {
    ensureDirectory(BROWSER_DATA_FOLDER);

    const context = await chromium.launchPersistentContext(BROWSER_DATA_FOLDER, {
      headless: false,
      viewport: null,
      args: ['--start-maximized'],
      ignoreDefaultArgs: [],
      channel: 'chromium',
    });

    browserContext = context;
    browserInstance = context.browser();

    context.setDefaultTimeout(BROWSER_TIMEOUT);
    context.setDefaultNavigationTimeout(PAGE_TIMEOUT);

    const [page] = context.pages();
    if (page) {
      mainPage = page;
      page.on('dialog', async (dialog) => {
        try {
          await dialog.dismiss();
        } catch {
          // Ignore dialog dismissal errors
        }
      });

      page.on('pageerror', (error) => {
        warn(`Page error: ${error.message || String(error)}`);
      });
    }

    log('INFO', 'Browser started');
    return context;
  } catch (error) {
    warn(`Browser startup failed: ${error.message || String(error)}`);
    throw error;
  }
}

export function getMainPage() {
  return mainPage;
}

export async function closeBrowser() {
  try {
    if (browserContext) {
      await browserContext.close();
    }
    browserContext = null;
    mainPage = null;
    browserInstance = null;
    log('INFO', 'Browser closed');
  } catch (error) {
    warn(`Failed to close browser: ${error.message || String(error)}`);
  }
}

export function isBrowserAvailable() {
  return !!browserContext && !browserContext.isClosed();
}

export function getBrowserContext() {
  return browserContext;
}
