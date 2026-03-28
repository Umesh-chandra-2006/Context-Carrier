// background.js - Local compression, no API needed

//

// background.js - Local pre-compression + OpenRouter final compression

const COMPRESSION_SYSTEM_PROMPT = `You are a context reconstruction specialist. Compress this conversation into a dense context handoff prompt so a new AI instance can continue seamlessly.

Cover:
1. **Problem/Goal** - What the user is trying to accomplish
2. **Key Decisions Made** - What was decided and why
3. **What Was Tried / Ruled Out** - Things explored and discarded
4. **Current State** - Exactly where things stand
5. **Next Step** - What was about to happen
6. **Critical Context** - Code, configs, constraints the new AI MUST know

Start with: "Continue from where we left off. Here's full context:"
Be dense. Compress aggressively. Prioritize decisions, state, and next steps.`;

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'compressConversation') {
    const preCompressed = compressLocally(request.messages);
    compressWithOpenRouter(preCompressed, request.apiKey)
      .then(result => sendResponse({ success: true, compressed: result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

function compressLocally(messages) {
  const humanTurns = messages.filter(m => m.role === 'human');
  const assistantTurns = messages.filter(m => m.role === 'assistant');

  const goal = humanTurns[0]?.content || '';
  const lastHuman = humanTurns[humanTurns.length - 1]?.content || '';
  const lastAssistant = assistantTurns[assistantTurns.length - 1]?.content || '';

  const middleTurns = messages.slice(1, -2);
  const keyContext = middleTurns.map(m => {
    const prefix = m.role === 'human' ? 'USER' : 'ASSISTANT';
    return `${prefix}: ${m.content}`;
  }).join('\n\n');

  const allText = messages.map(m => m.content).join('\n');
  const codeBlocks = [];
  const codeRegex = /```[\s\S]*?```/g;
  let match;
  while ((match = codeRegex.exec(allText)) !== null) {
    codeBlocks.push(match[0]);
    if (codeBlocks.length >= 5) break;
  }

  let output = `**Problem/Goal**\n${goal}\n\n`;
  output += `**Full Conversation** (${messages.length} messages)\n${keyContext}\n\n`;
  output += `**Most Recent User Message**\n${lastHuman}\n\n`;
  output += `**Last Assistant Response**\n${lastAssistant}`;

  if (codeBlocks.length > 0) {
    output += `\n\n**Code/Artifacts Produced**\n${codeBlocks.join('\n\n')}`;
  }

  return output;
}

async function compressWithOpenRouter(preCompressed, apiKey) {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'stepfun/step-3.5-flash:free',
      max_tokens: 2000,
      messages: [
        { role: 'system', content: COMPRESSION_SYSTEM_PROMPT },
        { role: 'user', content: `Compress this:\n\n${preCompressed}` }
      ]
    })
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || `OpenRouter error ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}