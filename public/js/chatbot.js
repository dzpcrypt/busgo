// TV5 - Khung chat của trợ lý ảo: gửi câu hỏi bằng fetch, hiển thị câu trả lời
const chatBox = document.getElementById('chatBox');
const chatMessages = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');

document.getElementById('chatToggle').addEventListener('click', () => {
    chatBox.classList.toggle('d-none');
    chatInput.focus();
});
document.getElementById('chatClose').addEventListener('click', () => chatBox.classList.add('d-none'));

// Thêm một tin nhắn; dùng textContent nên không bị chèn mã HTML
function addMessage(text, who) {
    const div = document.createElement('div');
    div.className = 'chat-msg ' + who;
    div.textContent = text;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

document.getElementById('chatForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const message = chatInput.value.trim();
    if (!message) return;
    addMessage(message, 'me');
    chatInput.value = '';
    try {
        const res = await fetch('/api/chatbot', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message })
        });
        const data = await res.json();
        addMessage(data.reply, 'bot');
    } catch {
        addMessage('Không kết nối được, vui lòng thử lại.', 'bot');
    }
});
