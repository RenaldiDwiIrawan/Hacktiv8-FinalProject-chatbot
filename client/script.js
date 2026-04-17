const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

// Conversation history
let conversation = [];

/* =========================
   MARKDOWN PARSER
========================= */
function parseMarkdown(text) {
  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Heading
  html = html.replace(/^### (.*$)/gim, "<h3>$1</h3>");
  html = html.replace(/^## (.*$)/gim, "<h2>$1</h2>");
  html = html.replace(/^# (.*$)/gim, "<h1>$1</h1>");

  // Bold & Italic
  html = html.replace(/\*\*(.*?)\*\*/gim, "<strong>$1</strong>");
  html = html.replace(/\*(.*?)\*/gim, "<em>$1</em>");

  // List handling
  let lines = html.split("\n");
  let inList = false;

  lines = lines.map(line => {
    const trimmed = line.trim();

    if (trimmed.startsWith("- ")) {
      if (!inList) {
        inList = true;
        return "<ul><li>" + trimmed.slice(2) + "</li>";
      }
      return "<li>" + trimmed.slice(2) + "</li>";
    } else {
      if (inList) {
        inList = false;
        return "</ul>" + line;
      }
      return line;
    }
  });

  html = lines.join("\n");

  if (inList) html += "</ul>";

  html = html.replace(/\n/g, "<br>");

  return html;
}

/* =========================
   RENDER MESSAGE (FIXED)
========================= */
function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.className = `message ${sender === 'model' ? 'bot' : 'user'}`;

  const content = document.createElement('div');
  content.className = 'msg-content';

  content.innerHTML = parseMarkdown(text);

  msg.appendChild(content);
  chatBox.appendChild(msg);

  chatBox.scrollTop = chatBox.scrollHeight;
}

/* =========================
   SUBMIT HANDLER
========================= */
form.addEventListener('submit', function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  appendMessage('user', userMessage);
  input.value = '';

  conversation.push({ role: 'user', text: userMessage });

  fetch('/ren/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ conversation: conversation })
  })
    .then(async res => {
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Server error');
      }
      return data;
    })
    .then(data => {
      const reply = data.result || 'Tidak ada balasan.';

      // 🔥 sekarang markdown dari backend akan dirender
      appendMessage('model', reply);

      conversation.push({ role: 'model', text: reply });
    })
    .catch(err => {
      appendMessage('model', 'Terjadi kesalahan: ' + err.message);
    });
});

/* =========================
   QUICK ACTION
========================= */
function sendQuickAction(text) {
  input.value = text;
  form.dispatchEvent(new Event('submit'));
}