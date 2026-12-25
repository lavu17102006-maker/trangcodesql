export async function detectQuestions(page) {
  return extractAllQuestions(page);
}

export async function extractAllQuestions(page) {
  if (!page) return [];

  const questions = await extractAllQuestionsWithoutFallback(page);
  if (questions.length) return questions;

  const question = await extractQuestion(page);
  return question ? [{ question, choices: await extractChoices(page) }] : [];
}

export async function extractQuestion(page) {
  const questions = await extractAllQuestionsWithoutFallback(page);
  if (questions.length) return questions[0].question;
  if (!page) return '';

  for (const selector of ['h3', 'h4', '[data-testid*="question"]', '[class*="question"]', 'legend', 'p']) {
    try {
      const locator = page.locator(selector);
      const count = await locator.count();
      for (let index = 0; index < Math.min(count, 80); index += 1) {
        const text = (await locator.nth(index).textContent().catch(() => '') || '').replace(/\s+/g, ' ').trim();
        if (text.length > 15 && /\?|what|which|why|how|when|where|choose|select|explain|implement/i.test(text)) return text;
      }
    } catch {
      // Try the next semantic selector.
    }
  }
  return '';
}

async function extractAllQuestionsWithoutFallback(page) {
  if (!page) return [];
  try {
    return await page.evaluate(() => {
      const result = [];
      const seen = new Set();
      const candidates = new Set(document.querySelectorAll('[data-testid*="question" i], [class*="question" i], fieldset, [role="group"]'));
      const controls = [...document.querySelectorAll('input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"]')];
      for (const control of controls) {
        let container = control.closest('fieldset, [role="group"], [data-testid*="question" i], [class*="question" i]');
        if (!container) {
          let ancestor = control.parentElement;
          for (let depth = 0; ancestor && ancestor !== document.body && depth < 5; depth += 1, ancestor = ancestor.parentElement) {
            const optionCount = ancestor.querySelectorAll('input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"]').length;
            if (optionCount > 1) {
              container = ancestor;
              break;
            }
          }
        }
        if (container) candidates.add(container);
      }

      for (const element of candidates) {
        const options = [...element.querySelectorAll('label, [role="radio"], [role="checkbox"]')];
        const choices = [...new Set(options.map((option) => (option.innerText || option.textContent || '').replace(/\s+/g, ' ').trim()).filter((text) => text.length > 1))];
        const prompt = element.querySelector('legend, h1, h2, h3, h4, [class*="prompt" i], [data-testid*="prompt" i]');
        let question = (prompt?.innerText || prompt?.textContent || '').replace(/\s+/g, ' ').trim();
        if (!question) {
          question = (element.innerText || element.textContent || '').replace(/\s+/g, ' ').trim();
          for (const choice of choices) question = question.replace(choice, ' ');
          question = question.replace(/\s+/g, ' ').trim();
        }
        const key = question.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
        if (question.length >= 8 && !seen.has(key) && (choices.length || /\?|what|which|why|how|when|where|select|choose|explain|write|implement/i.test(question))) {
          seen.add(key);
          result.push({ question, choices });
        }
      }
      return result;
    });
  } catch {
    return [];
  }
}

export async function extractChoices(page) {
  if (!page) return [];
  const question = (await extractAllQuestionsWithoutFallback(page))[0];
  if (question) return question.choices;

  try {
    return await page.evaluate(() => [...new Set([...document.querySelectorAll('label, [role="radio"], [role="checkbox"]')]
      .map((item) => (item.innerText || item.textContent || '').replace(/\s+/g, ' ').trim())
      .filter((text) => text.length > 1))]);
  } catch {
    return [];
  }
}

export async function detectLab(page) {
  if (!page) return false;
  const text = (await page.locator('body').textContent().catch(() => '') || '').toLowerCase();
  const hasEditor = await page.locator('pre, code, textarea, [contenteditable="true"], [class*="editor" i]').count().catch(() => 0);
  return /\b(lab|coding exercise|programming assignment)\b/.test(text) && Boolean(hasEditor);
}

export async function extractLabInstructions(page) {
  if (!page) return '';
  const content = await page.locator('main, article, [role="main"]').first().textContent().catch(() => '')
    || await page.locator('body').textContent().catch(() => '');
  return String(content).replace(/\s+/g, ' ').trim().slice(0, 12000);
}

export async function extractStarterCode(page) {
  if (!page) return '';
  try {
    return await page.evaluate(() => [...document.querySelectorAll('pre, code, textarea, [contenteditable="true"], [class*="editor" i]')]
      .map((element) => ('value' in element ? element.value : element.innerText || element.textContent || '').trim())
      .filter((code) => code.length > 0)
      .join('\n\n')
      .slice(0, 16000));
  } catch {
    return '';
  }
}

export function formatQuestion(question, choices) {
  if (!question) return '';

  const lines = [`Question:\n${question}`];
  if (choices && choices.length) {
    lines.push('');
    lines.push('Choices:');
    const labels = ['A', 'B', 'C', 'D', 'E', 'F'];
    choices.slice(0, labels.length).forEach((choice, index) => {
      lines.push(`${labels[index]}. ${choice}`);
    });
  }

  return lines.join('\n');
}
