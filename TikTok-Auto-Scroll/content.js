(() => {
  if (window.__tiktokAutoScrollController) return;
  window.__tiktokAutoScrollController = true;

  const state = {
    running: false,
    paused: false,
    scrollCount: 0,
    direction: 'down',
    remainingSeconds: 0,
    timerId: null,
    countdownId: null,
    settings: null
  };

  function clearTimers() {
    if (state.timerId !== null) clearTimeout(state.timerId);
    if (state.countdownId !== null) clearInterval(state.countdownId);
    state.timerId = null;
    state.countdownId = null;
  }

  function normalizedSettings(settings) {
    return {
      mode: settings.mode || 'down',
      interval: Math.max(1, Number(settings.interval) || 10),
      randomEnabled: Boolean(settings.randomEnabled),
      minInterval: Math.max(1, Number(settings.minInterval) || 7),
      maxInterval: Math.max(1, Number(settings.maxInterval) || 15),
      maxScrolls: Math.max(0, Number(settings.maxScrolls) || 0),
      breakEnabled: Boolean(settings.breakEnabled),
      breakAfter: Math.max(1, Number(settings.breakAfter) || 10),
      breakDuration: Math.max(1, Number(settings.breakDuration) || 30)
    };
  }

  function getDelaySeconds() {
    if (!state.settings.randomEnabled) return state.settings.interval;
    const min = Math.min(state.settings.minInterval, state.settings.maxInterval);
    const max = Math.max(state.settings.minInterval, state.settings.maxInterval);
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function getStatus() {
    return {
      running: state.running,
      paused: state.paused,
      scrollCount: state.scrollCount,
      direction: state.direction,
      remainingSeconds: state.remainingSeconds,
      maxScrolls: state.settings ? state.settings.maxScrolls : 0
    };
  }

  function dispatchArrow(direction) {
    const key = direction === 'up' ? 'ArrowUp' : 'ArrowDown';
    const keyCode = direction === 'up' ? 38 : 40;
    const createEvent = () => new KeyboardEvent('keydown', {
      key,
      code: key,
      keyCode,
      which: keyCode,
      bubbles: true,
      cancelable: true
    });
    const scrollContainer = findScrollContainer();
    const beforeWindow = window.scrollY;
    const beforeContainer = scrollContainer ? scrollContainer.scrollTop : 0;

    // TikTok changes its keyboard listener between layouts, so cover the common targets.
    window.dispatchEvent(createEvent());
    document.dispatchEvent(createEvent());
    if (document.activeElement && document.activeElement !== document.body) {
      document.activeElement.dispatchEvent(createEvent());
    }

    // TikTok may ignore synthetic keyboard events. Use one fallback action only when no movement starts.
    window.setTimeout(() => {
      const windowMoved = Math.abs(window.scrollY - beforeWindow) >= 4;
      const containerMoved = scrollContainer && Math.abs(scrollContainer.scrollTop - beforeContainer) >= 4;
      if (state.running && !state.paused && !windowMoved && !containerMoved) {
        const amount = direction === 'down' ? window.innerHeight : -window.innerHeight;
        if (scrollContainer) scrollContainer.scrollBy({ top: amount, behavior: 'smooth' });
        else window.scrollBy({ top: amount, behavior: 'smooth' });
      }
    }, 350);
  }

  function findScrollContainer() {
    const candidates = [document.scrollingElement, ...document.querySelectorAll('div, main, section')];
    return candidates
      .filter(element => element && element.scrollHeight > element.clientHeight + 20)
      .filter(element => {
        const style = getComputedStyle(element);
        return style.overflowY === 'auto' || style.overflowY === 'scroll' || element === document.scrollingElement;
      })
      .sort((first, second) => second.clientHeight - first.clientHeight)[0] || null;
  }

  function scrollDown() {
    console.log('[TikTok Auto Scroll] Scroll Down');
    dispatchArrow('down');
  }

  function scrollUp() {
    console.log('[TikTok Auto Scroll] Scroll Up');
    dispatchArrow('up');
  }

  function performScroll() {
    if (!state.running || state.paused) return;
    const direction = state.settings.mode === 'alternate'
      ? (state.scrollCount % 2 === 0 ? 'down' : 'up')
      : state.settings.mode;
    state.direction = direction;
    direction === 'down' ? scrollDown() : scrollUp();
    state.scrollCount += 1;
    state.remainingSeconds = 0;

    if (state.settings.maxScrolls > 0 && state.scrollCount >= state.settings.maxScrolls) {
      stop(false);
      return;
    }
    if (state.settings.breakEnabled && state.scrollCount % state.settings.breakAfter === 0) {
      scheduleCountdown(state.settings.breakDuration, scheduleNext);
      return;
    }
    scheduleNext();
  }

  function scheduleCountdown(seconds, callback) {
    clearTimers();
    state.remainingSeconds = Math.max(1, Math.ceil(seconds));
    state.countdownId = window.setInterval(() => {
      state.remainingSeconds -= 1;
      if (state.remainingSeconds <= 0) clearInterval(state.countdownId);
    }, 1000);
    state.timerId = window.setTimeout(() => {
      state.remainingSeconds = 0;
      callback();
    }, state.remainingSeconds * 1000);
  }

  function scheduleNext() {
    if (!state.running || state.paused) return;
    scheduleCountdown(getDelaySeconds(), performScroll);
  }

  function start(settings) {
    const wasPaused = state.running && state.paused;
    state.settings = normalizedSettings(settings || state.settings || {});
    if (!wasPaused) {
      clearTimers();
      state.scrollCount = 0;
      state.direction = 'down';
      state.remainingSeconds = 0;
    }
    state.running = true;
    state.paused = false;
    console.log('[TikTok Auto Scroll] Started');
    if (wasPaused && state.remainingSeconds > 0) scheduleCountdown(state.remainingSeconds, performScroll);
    else scheduleNext();
  }

  function pause() {
    if (!state.running || state.paused) return;
    clearTimers();
    state.paused = true;
    console.log('[TikTok Auto Scroll] Paused');
  }

  function stop(resetCount = true) {
    clearTimers();
    state.running = false;
    state.paused = false;
    state.remainingSeconds = 0;
    if (resetCount) state.scrollCount = 0;
    console.log('[TikTok Auto Scroll] Stopped');
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.command === 'START') start(message.settings);
    else if (message.command === 'PAUSE') pause();
    else if (message.command === 'STOP') stop(true);
    else if (message.command === 'GET_STATUS') {
      sendResponse(getStatus());
      return true;
    }
    sendResponse(getStatus());
    return true;
  });
})();
