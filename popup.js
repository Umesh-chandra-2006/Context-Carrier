// popup.js

const $ = id => document.getElementById(id);

let currentMessages = [];
let apiKey = '';

async function init() {
  const stored = await chrome.storage.local.get('openRouterApiKey');
  apiKey = stored.openRouterApiKey || '';

  if (apiKey) $('apiKeyInput').value = apiKey;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const isSupported = tab?.url?.includes('claude.ai/chat') || tab?.url?.includes('claude.ai/project');

  if (!isSupported) {
    $('wrongPage').style.display = 'block';
    return;
  }

  if (!apiKey) {
    $('noApiKey').style.display = 'block';
    $('settingsPanel').classList.add('visible');
    return;
  }

  $('mainState').style.display = 'block';

  try {
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'extractChat' });
    if (response?.success) {
      currentMessages = response.messages;
      $('chatTitle').textContent = response.metadata?.title || 'Claude Chat';
      $('msgCount').textContent = `${response.messages.length} messages`;
    }
  } catch (e) {
    $('chatTitle').textContent = tab.title?.replace(' - Claude', '') || 'Claude Chat';
  }
}

// Settings toggle
$('settingsToggle').addEventListener('click', () => {
  $('settingsPanel').classList.toggle('visible');
});

// Save API key
$('saveApiKey').addEventListener('click', async () => {
  const key = $('apiKeyInput').value.trim();
  if (!key.startsWith('sk-or')) {
    alert('Invalid key. Should start with sk-or');
    return;
  }
  await chrome.storage.local.set({ openRouterApiKey: key });
  apiKey = key;
  $('saveApiKey').textContent = 'Saved ✓';
  setTimeout(() => {
    $('saveApiKey').textContent = 'Save key';
    $('settingsPanel').classList.remove('visible');
    $('noApiKey').style.display = 'none';
    $('mainState').style.display = 'block';
    init();
  }, 800);
});

// Extract button
$('extractBtn').addEventListener('click', async () => {
  setProgress(true, 'Extracting messages from page...', 20);
  showError('');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'extractChat' });

    if (!response?.success) throw new Error(response?.error || 'Failed to extract messages');

    currentMessages = response.messages;
    $('msgCount').textContent = `${currentMessages.length} messages`;
    $('chatTitle').textContent = response.metadata?.title || 'Claude Chat';

    setProgress(true, 'Pre-compressing locally...', 45);

    // Small delay so user sees progress
    await new Promise(r => setTimeout(r, 300));

    setProgress(true, 'Sending to OpenRouter for final compression...', 70);

    const compressResponse = await chrome.runtime.sendMessage({
      action: 'compressConversation',
      messages: currentMessages,
      apiKey
    });

    if (!compressResponse?.success) throw new Error(compressResponse?.error || 'Compression failed');

    setProgress(true, 'Done.', 100);
    setTimeout(() => {
      setProgress(false);
      showOutput(compressResponse.compressed);
    }, 300);

  } catch (err) {
    setProgress(false);
    showError(err.message);
  }
});

// Copy button
$('copyBtn').addEventListener('click', async () => {
  const text = $('outputBox').textContent;
  await navigator.clipboard.writeText(text);
  $('copyFlash').classList.add('visible');
  setTimeout(() => $('copyFlash').classList.remove('visible'), 2500);
});

// Reset button
$('resetBtn').addEventListener('click', () => {
  $('outputSection').classList.remove('visible');
  $('extractBtn').disabled = false;
  showError('');
});

function setProgress(visible, label = '', pct = 0) {
  const prog = $('progress');
  if (visible) {
    prog.classList.add('visible');
    $('progressLabel').textContent = label;
    $('progressBar').style.width = pct + '%';
    $('extractBtn').disabled = true;
  } else {
    prog.classList.remove('visible');
    $('extractBtn').disabled = false;
  }
}

function showOutput(text) {
  $('outputBox').textContent = text;
  const approxTokens = Math.round(text.length / 4);
  $('tokenCount').textContent = `~${approxTokens} tokens`;
  $('outputSection').classList.add('visible');
}

function showError(msg) {
  const box = $('errorBox');
  if (msg) {
    box.textContent = msg;
    box.classList.add('visible');
  } else {
    box.textContent = '';
    box.classList.remove('visible');
  }
}

init();