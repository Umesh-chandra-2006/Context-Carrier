// content.js - Injected into claude.ai to scrape conversation

function extractConversation() {
  const messages = [];
  const allTurns = [];

  // User messages
  document.querySelectorAll('[data-testid="user-message"]').forEach(el => {
    allTurns.push({ el, role: 'human' });
  });

  // Assistant messages — no data-testid, use class
  document.querySelectorAll('.font-claude-response').forEach(el => {
    allTurns.push({ el, role: 'assistant' });
  });

  if (allTurns.length === 0) return null;

  // Sort by vertical position in page
  allTurns.sort((a, b) => {
    const topA = a.el.getBoundingClientRect().top + window.scrollY;
    const topB = b.el.getBoundingClientRect().top + window.scrollY;
    return topA - topB;
  });

  allTurns.forEach(({ el, role }) => {
    const text = el.innerText?.trim();
    if (text) messages.push({ role, content: text });
  });

  return messages.length > 0 ? messages : null;
}

function getConversationMetadata() {
  const title = document.title?.replace(' - Claude', '').trim() || 'Claude Chat';
  return { title, url: window.location.href };
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractChat') {
    const messages = extractConversation();
    const metadata = getConversationMetadata();

    if (!messages || messages.length === 0) {
      sendResponse({
        success: false,
        error: 'Could not find conversation messages. Make sure you\'re on a Claude chat page with messages.'
      });
      return true;
    }

    sendResponse({ success: true, messages, metadata });
  }
  return true;
});
