import { log, warn } from './logger.js';
import { VIDEO_CHECK_INTERVAL } from './config.js';
import { drawProgressBar, formatTime } from './utils.js';

export async function findVideo(page) {
  if (!page) return null;

  const selectors = ['video', 'video[controls]', 'video[src]', 'video[playsinline]'];

  for (const selector of selectors) {
    try {
      const candidate = page.locator(selector);
      const count = await candidate.count();
      if (count > 0) {
        return candidate.first();
      }
    } catch {
      // Retry next selector
    }
  }

  for (let attempt = 1; attempt <= 10; attempt += 1) {
    try {
      const video = page.locator('video');
      const count = await video.count();
      if (count > 0) {
        return video.first();
      }
    } catch {
      // keep retrying
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  return null;
}

export async function playVideo(page) {
  const video = await findVideo(page);
  if (!video) {
    console.log('No video element found on this page.');
    return false;
  }

  try {
    const started = await video.evaluate(async (node) => {
      try {
        await node.play();
        return !node.paused;
      } catch {
        return false;
      }
    });
    if (started) return true;
    console.log('Playback is blocked by the browser. Please click the video once to allow playback.');
    return false;
  } catch {
    console.log('Playback is blocked by the browser. Please click the video once to allow playback.');
    return false;
  }
}

export async function pauseVideo(page) {
  const video = await findVideo(page);
  if (!video) {
    return false;
  }

  try {
    await video.evaluate((node) => node.pause());
    return true;
  } catch {
    return false;
  }
}

export async function getVideoInfo(page) {
  const video = await findVideo(page);
  if (!video) {
    return {
      currentTime: 0,
      duration: 0,
      paused: true,
      ended: false,
      playbackRate: 1,
    };
  }

  try {
    return await video.evaluate((node) => ({
      currentTime: Number(node.currentTime) || 0,
      duration: Number(node.duration) || 0,
      paused: Boolean(node.paused),
      ended: Boolean(node.ended),
      playbackRate: Number(node.playbackRate) || 1,
    }));
  } catch {
    return {
      currentTime: 0,
      duration: 0,
      paused: true,
      ended: false,
      playbackRate: 1,
    };
  }
}

export function printVideoProgress(info) {
  if (!info || !info.duration) {
    return;
  }

  const percent = Math.min(Math.max((info.currentTime / info.duration) * 100, 0), 100);
  const progressText = `${formatTime(info.currentTime)} / ${formatTime(info.duration)} - ${Math.round(percent)}%`;
  console.log(`[VIDEO] ${progressText} - ${drawProgressBar(info.currentTime, info.duration)}`);
}

export async function waitForVideoEnd(page) {
  const video = await findVideo(page);
  if (!video) {
    return false;
  }

  let lastLogged = 0;
  while (true) {
    const info = await getVideoInfo(page);
    const progress = info.duration ? info.currentTime / info.duration : 0;

    if (info.ended || info.duration > 0 && info.currentTime >= info.duration - 0.5) {
      log('INFO', 'Video finished');
      console.log('Video playback reached the end.');
      return true;
    }

    if (Date.now() - lastLogged > VIDEO_CHECK_INTERVAL) {
      printVideoProgress(info);
      lastLogged = Date.now();
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

export async function seekVideo(page, seconds) {
  const video = await findVideo(page);
  if (!video) {
    return false;
  }

  try {
    await video.evaluate((node, value) => {
      node.currentTime = Math.max(0, Number(node.currentTime) + Number(value));
    }, seconds);
    return true;
  } catch {
    return false;
  }
}

export async function setPlaybackRate(page, rate) {
  const video = await findVideo(page);
  const allowedRates = [1, 1.25, 1.5, 1.75, 2];
  const playbackRate = Number(rate);
  if (!video || !allowedRates.includes(playbackRate)) return false;

  try {
    await video.evaluate((node, value) => {
      node.playbackRate = value;
    }, playbackRate);
    return true;
  } catch {
    return false;
  }
}

export async function skipForward(page, seconds) {
  const amount = Number(seconds);
  if (!Number.isFinite(amount) || amount <= 0) return false;
  return seekVideo(page, amount);
}

export async function skipToEnd(page) {
  const video = await findVideo(page);
  if (!video) return false;

  try {
    await video.evaluate((node) => {
      if (Number.isFinite(node.duration)) node.currentTime = node.duration;
    });
    return true;
  } catch {
    return false;
  }
}
