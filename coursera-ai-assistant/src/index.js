import path from 'path';
import fs from 'fs';

import { AUTO_ANALYZE_LABS, AUTO_ANALYZE_QUESTIONS, AUTO_EXTRACT_TRANSCRIPT, AI_API_KEY, AI_PROVIDER, BROWSER_TIMEOUT, COURSE_URL, PAGE_TIMEOUT, VIDEO_SPEED } from './config.js';
import { createBrowser, getMainPage, closeBrowser } from './browser.js';
import { detectPageType, getCourseTitle, getLessonTitle, waitForPageReady, goNextLesson, hasSubmissionButton, requiresManualConfirmation } from './coursera.js';
import { playVideo, pauseVideo, getVideoInfo, waitForVideoEnd, seekVideo, setPlaybackRate, skipForward } from './video.js';
import { openTranscript, getTranscriptForLesson } from './transcript.js';
import { detectLab, extractChoices, extractQuestion, formatQuestion } from './question.js';
import { askAI } from './ai.js';
import { analyzeAllQuestions, analyzeLab, renderQuestionAnalysis } from './study.js';
import { createMenuInterface, printMenu, promptForChoice, printStudyModeIntro } from './menu.js';
import { log, warn, info } from './logger.js';
import { formatTime, sleep } from './utils.js';

const rl = createMenuInterface();
let recentTranscript = '';
let lastAutoAnalyzedAssessment = '';

async function validateCourseUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol) && !!parsed.hostname;
  } catch {
    return false;
  }
}

async function ensureLogin(page) {
  if (!page) return false;
  const title = await page.title().catch(() => '');
  const raw = await page.textContent('body').catch(() => '');
  const hasLoginPrompt = /log in|sign in|welcome/i.test((title + ' ' + raw).toLowerCase());
  if (hasLoginPrompt) {
    console.log('Please log in to Coursera manually in the opened browser.');
    log('WARN', 'User not logged in');
    return false;
  }
  return true;
}

async function refreshSession(page) {
  if (!page) return;
  await waitForPageReady(page);
  const courseTitle = await getCourseTitle(page);
  const lessonTitle = await getLessonTitle(page);
  const pageType = await detectPageType(page);
  return { courseTitle, lessonTitle, pageType };
}

async function getCurrentLessonInfo(page) {
  const courseName = await getCourseTitle(page);
  const lessonName = await getLessonTitle(page);
  const pageType = await detectPageType(page);
  const info = await getVideoInfo(page);
  return {
    courseName,
    lessonName,
    pageType,
    videoInfo: info ? { ...info, currentTimeText: formatTime(info.currentTime), durationText: formatTime(info.duration) } : null,
  };
}

async function printQuestionDetails(page) {
  const question = await extractQuestion(page);
  const choices = await extractChoices(page);

  if (!question) {
    console.log('No question detected on this page.');
    return;
  }

  const formatted = formatQuestion(question, choices);
  console.log('\n' + formatted);
}

async function askLessonQuestion(page) {
  const courseName = await getCourseTitle(page);
  const lessonName = await getLessonTitle(page);
  const transcript = await getTranscriptForLesson(page, courseName, lessonName);
  const question = await extractQuestion(page);
  const choices = await extractChoices(page);

  if (!question) {
    console.log('No visible question was detected.');
    return;
  }

  const answer = await askAI({
    question,
    choices,
    transcript,
    lessonTitle: lessonName,
  });

  console.log('\n' + answer);
}

async function handleDetectedQuestion(page) {
  const courseName = await getCourseTitle(page);
  const lessonName = await getLessonTitle(page);
  const question = await extractQuestion(page);
  const choices = await extractChoices(page);

  if (!question) {
    console.log('No question detected.');
    return;
  }

  const transcript = await getTranscriptForLesson(page, courseName, lessonName);
  const formatted = formatQuestion(question, choices);
  console.log('\n' + formatted);

  const answer = await askAI({
    question,
    choices,
    transcript,
    lessonTitle: lessonName,
  });

  console.log('\n' + answer);
}

async function handleStudyMode(page) {
  printStudyModeIntro();
  while (true) {
    const pageType = await detectPageType(page);
    const lessonName = await getLessonTitle(page);
    const courseName = await getCourseTitle(page);

    if (await requiresManualConfirmation(page)) {
      console.log('Manual confirmation required.');
      console.log('Complete any identity or honor-code confirmation yourself in the browser.');
      return true;
    }

    if (pageType === 'VIDEO') {
      if (AUTO_EXTRACT_TRANSCRIPT) {
        recentTranscript = await getTranscriptForLesson(page, courseName, lessonName) || recentTranscript;
        if (!recentTranscript) {
          await openTranscript(page);
          recentTranscript = await getTranscriptForLesson(page, courseName, lessonName) || recentTranscript;
        }
      }
      await setPlaybackRate(page, VIDEO_SPEED);
      console.log(`Video speed set to ${VIDEO_SPEED}x.`);
      if (!(await playVideo(page))) return true;
      console.log('Video playback is in progress. Progress will be reported while it plays.');
      await waitForVideoEnd(page);
      const next = await promptForChoice(rl, '[Enter] Continue to next content  [5] Back to browser  [0] Exit: ');
      if (next === '0') return false;
      if (next === '5') return true;
      if (await goNextLesson(page)) {
        await waitForPageReady(page);
        continue;
      }
      console.log('No normal next lesson link was found.');
      return true;
    }

    if (pageType === 'READING') {
      const reading = (await page.locator('main, article, [role="main"]').first().textContent().catch(() => '')
        || await page.locator('body').textContent().catch(() => '') || '').replace(/\s+/g, ' ').trim();
      const summary = await askAI({ question: reading.slice(0, 12000), choices: [], transcript: recentTranscript, lessonTitle: lessonName, taskType: 'summary' });
      console.log(`\nREADING SUMMARY\n${summary}`);
      const next = await promptForChoice(rl, '[Enter] Continue to next content  [5] Back to browser  [0] Exit: ');
      if (next === '0') return false;
      if (next === '5') return true;
      if (await goNextLesson(page)) {
        await waitForPageReady(page);
        continue;
      }
      console.log('No normal next lesson link was found.');
      return true;
    }

    if (['PRACTICE', 'QUIZ', 'LAB', 'ASSIGNMENT'].includes(pageType)) {
      if (await hasSubmissionButton(page)) {
        console.log('Assessment ready. Please review and submit manually in the browser.');
      }
      let analysis = { questions: [], results: [], transcript: recentTranscript };
      if (pageType === 'LAB' || await detectLab(page)) {
        if (AUTO_ANALYZE_LABS) await analyzeLab(page, analysis);
        else console.log('LAB DETECTED. Automatic lab analysis is disabled.');
      }
      if (AUTO_ANALYZE_QUESTIONS) {
        analysis = await analyzeAllQuestions(page, { transcript: recentTranscript, lessonTitle: lessonName, courseName });
        recentTranscript = analysis.transcript || recentTranscript;
      } else {
        console.log('Automatic question analysis is disabled.');
      }

      console.log(`\nCourse : ${courseName}\nLesson : ${lessonName}\nType   : ${pageType}`);
      console.log(`Questions detected: ${analysis.questions.length}`);
      console.log(`Transcript: ${analysis.transcript ? 'AVAILABLE' : 'NOT AVAILABLE'}`);
      console.log(`AI: ${AI_PROVIDER === 'ollama' || AI_API_KEY ? 'CONFIGURED' : 'NOT CONFIGURED'}`);

      while (true) {
        const action = await promptForChoice(rl, '\n[1] Show question analysis  [2] Copy answer text  [3] Show transcript evidence  [4] Re-ask AI  [5] Back to browser  [Enter] Continue  [0] Exit: ');
        if (action === '0') return false;
        if (action === '5') return true;
        if (action === '') {
          if (await goNextLesson(page)) {
            await waitForPageReady(page);
            break;
          }
          console.log('No normal next lesson link was found.');
          continue;
        }
        if (!['1', '2', '3', '4'].includes(action)) continue;
        if (!analysis.results.length) {
          console.log('No analyzed question is available on this page.');
          continue;
        }
        const selected = Number(await promptForChoice(rl, `Question number (1-${analysis.results.length}): `)) - 1;
        const item = analysis.results[selected];
        if (!item) {
          console.log('Invalid question number.');
          continue;
        }
        if (action === '1') {
          renderQuestionAnalysis(item, item.response, selected + 1);
        } else if (action === '2') {
          const answer = item.response.match(/^\s*ANSWER:\s*(.+)$/im)?.[1]?.trim() || item.response;
          const copied = await page.evaluate((text) => navigator.clipboard?.writeText(text).then(() => true).catch(() => false), answer).catch(() => false);
          console.log(copied ? 'Answer text copied to clipboard.' : `Clipboard unavailable. Answer text: ${answer}`);
        } else if (action === '3') {
          const evidence = item.response.match(/TRANSCRIPT EVIDENCE:\s*([\s\S]*?)(?=\n\s*[A-Z][A-Z ]+:|$)/i)?.[1]?.trim();
          console.log(`Transcript evidence:\n${evidence || 'Not found.'}`);
        } else if (action === '4') {
          item.response = await askAI({ question: item.question, choices: item.choices, transcript: analysis.transcript, lessonTitle: lessonName, force: true });
          renderQuestionAnalysis(item, item.response, selected + 1);
        }
      }
      continue;
    }

    console.log(`Study Mode does not have an automatic handler for ${pageType}.`);
    return true;
  }
}

async function runApp() {
  let running = true;

  try {
    const savedUrl = COURSE_URL || '';
    let courseUrl = savedUrl;

    if (!courseUrl) {
      courseUrl = await promptForChoice(rl, 'Enter Coursera course URL: ');
    }

    if (!(await validateCourseUrl(courseUrl))) {
      console.log('Invalid course URL. Please include a valid http(s) Coursera URL.');
      await closeBrowser();
      running = false;
      rl.close();
      return;
    }

    const context = await createBrowser();
    const page = getMainPage();

    if (!page) {
      console.log('Browser failed to open a page.');
      await closeBrowser();
      running = false;
      rl.close();
      return;
    }

    await page.goto(courseUrl, { waitUntil: 'domcontentloaded', timeout: BROWSER_TIMEOUT });
    await waitForPageReady(page);

    while (running) {
      const loginDetected = await ensureLogin(page);
      if (!loginDetected) {
        console.log('Please log in to Coursera manually in the opened browser.');
        await sleep(5000);
        continue;
      }
      const pageStatus = await refreshSession(page);
      if (['PRACTICE', 'QUIZ', 'LAB', 'ASSIGNMENT'].includes(pageStatus.pageType)) {
        const pageText = (await page.locator('body').innerText().catch(() => '')).slice(0, 2000);
        const assessmentKey = `${page.url()}|${pageStatus.pageType}|${pageText}`;
        if (assessmentKey !== lastAutoAnalyzedAssessment) {
          lastAutoAnalyzedAssessment = assessmentKey;
          if (!(await handleStudyMode(page))) {
            running = false;
            break;
          }
          continue;
        }
      }
      const info = await getCurrentLessonInfo(page);
      printMenu(info);
      const choice = await promptForChoice(rl, 'Choice: ');

      switch (choice) {
        case '1':
          await playVideo(page);
          break;
        case '2':
          await pauseVideo(page);
          break;
        case '3':
          console.log(await getVideoInfo(page));
          break;
        case '4': {
          const lessonName = await getLessonTitle(page);
          const courseName = await getCourseTitle(page);
          const transcript = await getTranscriptForLesson(page, courseName, lessonName);
          if (transcript) {
            console.log(`Transcript preview:\n${transcript.slice(0, 800)}`);
          }
          break;
        }
        case '5': {
          const lessonName = await getLessonTitle(page);
          const courseName = await getCourseTitle(page);
          const transcript = await getTranscriptForLesson(page, courseName, lessonName);
          const questionText = await extractQuestion(page);
          const answer = await askAI({
            question: questionText || `Explain the current lesson: ${lessonName}`,
            choices: await extractChoices(page),
            transcript,
            lessonTitle: lessonName,
          });
          console.log('\n' + answer);
          break;
        }
        case '6':
          await printQuestionDetails(page);
          break;
        case '7':
          await handleDetectedQuestion(page);
          break;
        case '8':
          await goNextLesson(page);
          break;
        case '9':
          console.log('Page refreshed.');
          await waitForPageReady(page);
          break;
        case '10':
          if (!(await handleStudyMode(page))) running = false;
          break;
        case '11': {
          const rate = await promptForChoice(rl, 'Video speed (1, 1.25, 1.5, 1.75, 2): ');
          if (await setPlaybackRate(page, rate)) console.log(`Video speed set to ${Number(rate)}x.`);
          else console.log('Choose a supported speed and make sure a video is available.');
          break;
        }
        case '12':
          console.log(await skipForward(page, 30) ? 'Skipped forward 30 seconds.' : 'Could not seek the current video.');
          break;
        case '13':
          console.log(await skipForward(page, 60) ? 'Skipped forward 60 seconds.' : 'Could not seek the current video.');
          break;
        case '0':
          running = false;
          break;
        default:
          console.log('Invalid choice.');
      }

      if (!running) {
        const confirm = await promptForChoice(rl, 'Close browser? (y/n): ');
        if (confirm.toLowerCase() === 'y') {
          await closeBrowser();
          console.log('Browser closed.');
        }
        rl.close();
        break;
      }
    }
  } catch (error) {
    warn(`App error: ${error.message || String(error)}`);
    console.log(`App error: ${error.message || String(error)}`);
  } finally {
    rl.close();
    await closeBrowser();
  }
}

runApp();
