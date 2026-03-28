# Claude Context Carrier

A Chrome extension that extracts your Claude conversation and compresses it into a context handoff prompt — so you can continue in a new chat (or new account) without losing thread.

## The Problem
Hit the usage limit mid-conversation? Switching accounts? You lose all context. Copy-pasting is a nightmare.

## What This Does
1. Reads the current claude.ai chat from the DOM
2. Sends it to OpenRouter for intelligent compression using Step-3.5-Flash
3. Returns a dense "context reconstruction prompt" you paste into a new chat

## Setup

### 1. Load the extension in Chrome
1. Open `chrome://extensions`
2. Enable **Developer mode** (top right toggle)
3. Click **Load unpacked**
4. Select the `claude-context-carrier` folder
5. Pin the extension to your toolbar

### 2. Add your OpenRouter API key
1. Click the extension icon
2. Click the ⚙️ settings icon
3. Paste your API key (`sk-or-...`)
4. Hit Save

Get an API key at: https://openrouter.ai

### 3. Use it
1. Open any Claude chat that's mid-conversation
2. Click the extension icon
3. Hit **Extract & Compress**
4. Copy the output prompt
5. Paste it into your new chat — Claude picks up exactly where you left off

## Notes
- Your API key is stored locally in `chrome.storage.local` — never sent anywhere except `openrouter.ai`
- Uses the free **stepfun/step-3.5-flash** model for compression
- Works on `claude.ai/chat/*` and `claude.ai/project/*`
- If selectors break (Anthropic updates their frontend), open `content.js` and update the DOM selectors — inspect the page to find new class names
- Each compression call uses ~1-2k tokens depending on conversation length

## Fixing DOM Selectors (if extraction fails)
Claude.ai occasionally changes their frontend. If you see "Could not find conversation messages":
1. Open DevTools on a Claude chat (F12)
2. Inspect a human message bubble
3. Note the `data-testid` attribute or class name
4. Update `content.js` accordingly — the selectors are clearly labeled at the top of `extractConversation()`

## Files
```
claude-context-carrier/
├── manifest.json     — Extension config, permissions
├── content.js        — DOM scraper (runs on claude.ai)
├── background.js     — Service worker, OpenRouter API calls
├── popup.html        — Extension UI
├── popup.js          — UI logic
└── README.md
```

Icons are optional — Chrome will use a default if the `icons/` folder is missing.
