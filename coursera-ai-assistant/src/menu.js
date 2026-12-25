import readline from 'readline/promises';
import { stdin as input, stdout as output } from 'process';

export function createMenuInterface() {
  const rl = readline.createInterface({ input, output });
  return rl;
}

export async function promptForChoice(rl, promptText) {
  const answer = await rl.question(promptText);
  return answer.trim();
}

export function printMenu(info) {
  console.log('\n' + '='.repeat(60));
  console.log(`Course : ${info.courseName}`);
  console.log(`Lesson : ${info.lessonName}`);
  console.log(`Type   : ${info.pageType}`);

  if (info.videoInfo && info.videoInfo.duration) {
    const percent = Math.min(Math.max((info.videoInfo.currentTime / info.videoInfo.duration) * 100, 0), 100);
    const progress = `${info.videoInfo.currentTimeText} / ${info.videoInfo.durationText}`;
    console.log(`Video: ${progress}`);
    console.log(`Progress: ${Array(Math.round(percent / 5)).fill('█').join('')}${Array(Math.max(20 - Math.round(percent / 5), 0)).fill('░').join('')} ${Math.round(percent)}%`);
  }

  console.log('');
  console.log('[1] Play video');
  console.log('[2] Pause video');
  console.log('[3] Show video information');
  console.log('[4] Get transcript');
  console.log('[5] Ask AI about current lesson');
  console.log('[6] Detect question');
  console.log('[7] Ask AI about detected question');
  console.log('[8] Next lesson');
  console.log('[9] Refresh page information');
  console.log('[10] Study Mode');
  console.log('[11] Set video speed');
  console.log('[12] Skip forward 30 seconds');
  console.log('[13] Skip forward 60 seconds');
  console.log('[0] Exit');
  console.log('');
}

export function printStudyModeIntro() {
  console.log('Study Mode enabled. Assessment choices and submissions remain manual.');
}
