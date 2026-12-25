const DEFAULT_SETTINGS = {
  mode: 'down',
  interval: 10,
  randomEnabled: false,
  minInterval: 7,
  maxInterval: 15,
  maxScrolls: 20,
  breakEnabled: false,
  breakAfter: 10,
  breakDuration: 30
};

const elements = {};
let activeTabId = null;
let statusTimer = null;
let statusRequestInFlight = false;

function byId(id) {
  return document.getElementById(id);
}

function getSettings() {
  return {
    mode: elements.mode.value,
    interval: Number(elements.interval.value),
    randomEnabled: elements.randomEnabled.checked,
    minInterval: Number(elements.minInterval.value),
    maxInterval: Number(elements.maxInterval.value),
    maxScrolls: Number(elements.maxScrolls.value),
    breakEnabled: elements.breakEnabled.checked,
    breakAfter: Number(elements.breakAfter.value),
    breakDuration: Number(elements.breakDuration.value)
  };
}

function validate(settings) {
  if (!Number.isFinite(settings.interval) || settings.interval < 1) return 'Interval must be at least 1 second.';
  if (!Number.isFinite(settings.minInterval) || settings.minInterval < 1) return 'Minimum Seconds must be at least 1.';
  if (!Number.isFinite(settings.maxInterval) || settings.maxInterval < settings.minInterval) return 'Maximum Seconds must be at least Minimum Seconds.';
  if (!Number.isFinite(settings.maxScrolls) || settings.maxScrolls < 0) return 'Number of Scrolls must be 0 or greater.';
  if (!Number.isFinite(settings.breakAfter) || settings.breakAfter < 1) return 'Break After must be at least 1 scroll.';
  if (!Number.isFinite(settings.breakDuration) || settings.breakDuration < 1) return 'Break Duration must be at least 1 second.';
  return '';
}

function showError(message) {
  elements.errorMessage.textContent = message;
}

function setVisibility() {
  elements.randomFields.classList.toggle('hidden', !elements.randomEnabled.checked);
  elements.breakFields.classList.toggle('hidden', !elements.breakEnabled.checked);
}

function setStatus(status) {
  const label = status.running ? (status.paused ? 'Paused' : 'Running') : 'Stopped';
  elements.statusText.textContent = label;
  elements.statusDot.className = `status-dot ${status.running ? (status.paused ? 'paused' : 'running') : 'stopped'}`;
  elements.progressText.textContent = `${status.scrollCount} / ${status.maxScrolls === 0 ? 'Unlimited' : status.maxScrolls}`;
  elements.countdownText.textContent = status.running && status.remainingSeconds > 0 ? status.remainingSeconds : '-';
}

function isTikTok(url) {
  try {
    return new URL(url).hostname === 'www.tiktok.com' || new URL(url).hostname.endsWith('.tiktok.com');
  } catch {
    return false;
  }
}

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
}

function sendMessage(tabId, message, timeoutMs = 1200) {
  return Promise.race([
    chrome.tabs.sendMessage(tabId, message),
    new Promise((_, reject) => setTimeout(() => reject(new Error('Message timed out')), timeoutMs))
  ]);
}

async function sendCommand(command, settings) {
  const tab = await getActiveTab();
  if (!tab || !isTikTok(tab.url)) {
    showError('Please open TikTok first.');
    return;
  }
  activeTabId = tab.id;
  try {
    const message = { command, settings };
    try {
      await sendMessage(tab.id, message);
    } catch {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
      await sendMessage(tab.id, message);
    }
    await refreshStatus();
  } catch {
    showError('TikTok is not ready. Refresh TikTok once, then try again.');
  }
}

async function refreshStatus() {
  if (statusRequestInFlight) return;
  statusRequestInFlight = true;
  try {
    if (activeTabId === null) {
      const tab = await getActiveTab();
      activeTabId = tab?.id ?? null;
    }
    if (activeTabId === null) return;
    const status = await sendMessage(activeTabId, { command: 'GET_STATUS' });
    setStatus(status);
  } catch {
    setStatus({ running: false, paused: false, scrollCount: 0, maxScrolls: Number(elements.maxScrolls.value), remainingSeconds: 0 });
  } finally {
    statusRequestInFlight = false;
  }
}

async function saveSettings(settings) {
  await chrome.storage.local.set({
    ...settings,
    random: settings.randomEnabled,
    min: settings.minInterval,
    max: settings.maxInterval,
    numberOfScrolls: settings.maxScrolls
  });
}

async function handleStart() {
  const settings = getSettings();
  const error = validate(settings);
  showError(error);
  if (error) return;
  await saveSettings(settings);
  await sendCommand('START', settings);
}

async function handlePause() {
  showError('');
  await sendCommand('PAUSE');
}

async function handleStop() {
  showError('');
  await sendCommand('STOP');
}

async function loadSettings() {
  const settings = await chrome.storage.local.get([...Object.keys(DEFAULT_SETTINGS), 'random', 'min', 'max', 'numberOfScrolls']);
  const loadedSettings = {
    mode: settings.mode ?? DEFAULT_SETTINGS.mode,
    interval: settings.interval ?? DEFAULT_SETTINGS.interval,
    randomEnabled: settings.randomEnabled ?? settings.random ?? DEFAULT_SETTINGS.randomEnabled,
    minInterval: settings.minInterval ?? settings.min ?? DEFAULT_SETTINGS.minInterval,
    maxInterval: settings.maxInterval ?? settings.max ?? DEFAULT_SETTINGS.maxInterval,
    maxScrolls: settings.maxScrolls ?? settings.numberOfScrolls ?? DEFAULT_SETTINGS.maxScrolls,
    breakEnabled: settings.breakEnabled ?? DEFAULT_SETTINGS.breakEnabled,
    breakAfter: settings.breakAfter ?? DEFAULT_SETTINGS.breakAfter,
    breakDuration: settings.breakDuration ?? DEFAULT_SETTINGS.breakDuration
  };
  Object.entries(DEFAULT_SETTINGS).forEach(([key, value]) => {
    const loadedValue = loadedSettings[key] ?? value;
    if (key === 'randomEnabled' || key === 'breakEnabled') elements[key].checked = loadedValue;
    else elements[key].value = loadedValue;
  });
  setVisibility();
}

async function init() {
  ['mode', 'interval', 'randomEnabled', 'minInterval', 'maxInterval', 'maxScrolls', 'breakEnabled', 'breakAfter', 'breakDuration', 'randomFields', 'breakFields', 'errorMessage', 'statusText', 'statusDot', 'progressText', 'countdownText'].forEach(id => { elements[id] = byId(id); });
  await loadSettings();
  elements.randomEnabled.addEventListener('change', setVisibility);
  elements.breakEnabled.addEventListener('change', setVisibility);
  byId('startButton').addEventListener('click', handleStart);
  byId('pauseButton').addEventListener('click', handlePause);
  byId('stopButton').addEventListener('click', handleStop);
  await refreshStatus();
  statusTimer = setInterval(refreshStatus, 1000);
}

document.addEventListener('DOMContentLoaded', init);
window.addEventListener('unload', () => clearInterval(statusTimer));
