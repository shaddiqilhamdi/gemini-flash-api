const chatForm = document.getElementById('chatForm');
const userInput = document.getElementById('userInput');
const chatMessages = document.getElementById('chatMessages');
const sendButton = document.getElementById('sendButton');
const fileInput = document.getElementById('fileInput');
const filePreview = document.getElementById('filePreview');

fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) {
        const fileName = fileInput.files[0].name;
        filePreview.textContent = `File: ${fileName}`;
    } else {
        filePreview.textContent = '';
    }
});

chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userText = userInput.value.trim();
    const file = fileInput.files[0];

    if (!userText && !file) return;

    addMessage(userText, 'user', file);
    userInput.value = '';
    fileInput.value = ''; // Clear the file input
    filePreview.textContent = '';
    showTypingIndicator(true);

    try {
        let endpoint = '/generate-text';
        const formData = new FormData();
        formData.append('prompt', userText);

        let headers = {};
        let body;

        if (file) {
            const fileType = file.type.split('/')[0];
            if (fileType === 'image') {
                endpoint = '/generate-from-image';
                formData.append('image', file);
            } else if (fileType === 'audio') {
                endpoint = '/generate-from-audio';
                formData.append('audio', file);
            } else {
                endpoint = '/generate-from-document';
                formData.append('document', file);
            }
            body = formData;
        } else {
            headers['Content-Type'] = 'application/json';
            body = JSON.stringify({ prompt: userText });
        }

        const response = await fetch(endpoint, {
            method: 'POST',
            headers: headers,
            body: body,
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        const aiText = data.result;

        showTypingIndicator(false);
        addMessage(aiText, 'ai');

    } catch (error) {
        console.error('Error fetching AI response:', error);
        showTypingIndicator(false);
        addMessage('Maaf, terjadi kesalahan saat menghubungi server.', 'ai');
    }
});

function renderMarkdown(text) {
    if (!text) return '';

    // Replace **bold** with <strong>bold</strong>
    let html = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // Split into lines for processing
    const lines = html.split('\n');
    const processedLines = [];
    let inList = false;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        if (line.startsWith('* ')) {
            // Start a list if we're not already in one
            if (!inList) {
                processedLines.push('<ul>');
                inList = true;
            }
            // Add list item
            processedLines.push(`<li>${line.substring(2)}</li>`);
        } else {
            // Close list if we were in one
            if (inList) {
                processedLines.push('</ul>');
                inList = false;
            }
            // Add paragraph if line is not empty
            if (line) {
                processedLines.push(`<p>${line}</p>`);
            }
        }
    }

    // Close list if still open
    if (inList) {
        processedLines.push('</ul>');
    }

    return processedLines.join('');
}

function addMessage(text, sender, file = null) {
    const messageElement = document.createElement('div');
    messageElement.classList.add('message', sender === 'user' ? 'user-message' : 'ai-message');

    if (text) {
        const textElement = document.createElement('div');
        if (sender === 'ai') {
            // Format AI messages with markdown rendering
            textElement.innerHTML = renderMarkdown(text);
        } else {
            // User messages remain as plain text
            textElement.textContent = text;
        }
        messageElement.appendChild(textElement);
    }

    if (file && sender === 'user') {
        const fileType = file.type.split('/')[0];
        if (fileType === 'image') {
            const img = document.createElement('img');
            img.src = URL.createObjectURL(file);
            img.classList.add('message-attachment');
            img.onload = () => chatMessages.scrollTop = chatMessages.scrollHeight;
            messageElement.appendChild(img);
        } else {
            const fileInfo = document.createElement('div');
            fileInfo.textContent = `File: ${file.name}`;
            fileInfo.style.marginTop = '8px';
            fileInfo.style.fontSize = '0.9em';
            messageElement.appendChild(fileInfo);
        }
    }

    chatMessages.appendChild(messageElement);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function showTypingIndicator(show) {
    let indicator = document.querySelector('.typing-indicator');
    if (show) {
        if (!indicator) {
            indicator = document.createElement('div');
            indicator.classList.add('message', 'ai-message', 'typing-indicator');
            indicator.textContent = 'AI sedang mengetik...';
            chatMessages.appendChild(indicator);
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }
    } else {
        if (indicator) {
            indicator.remove();
        }
    }
}
