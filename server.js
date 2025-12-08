const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const PORT = 3000;

// Handle Claude Code CLI execution
function callClaudeCode(message, conversationHistory) {
    return new Promise((resolve, reject) => {
        // Build the prompt with conversation context
        let fullPrompt = message;

        // If there's conversation history, include it for context
        if (conversationHistory && conversationHistory.length > 0) {
            const contextMessages = conversationHistory.slice(-6); // Last 6 messages for context
            const context = contextMessages
                .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
                .join('\n\n');
            fullPrompt = `Previous conversation:\n${context}\n\nCurrent message: ${message}`;
        }

        // Spawn Claude Code CLI with the message
        const claude = spawn('claude', ['-p', fullPrompt], {
            stdio: ['pipe', 'pipe', 'pipe'],
            shell: true
        });

        let output = '';
        let errorOutput = '';

        claude.stdout.on('data', (data) => {
            output += data.toString();
        });

        claude.stderr.on('data', (data) => {
            errorOutput += data.toString();
        });

        claude.on('close', (code) => {
            if (code === 0) {
                resolve(output.trim());
            } else {
                reject(new Error(errorOutput || `Claude Code exited with code ${code}`));
            }
        });

        claude.on('error', (err) => {
            reject(new Error(`Failed to start Claude Code: ${err.message}`));
        });
    });
}

// MIME types for static files
const mimeTypes = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml'
};

const server = http.createServer(async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    // API endpoint for Claude Code
    if (req.method === 'POST' && req.url === '/api/chat') {
        let body = '';

        req.on('data', chunk => {
            body += chunk.toString();
        });

        req.on('end', async () => {
            try {
                const { message, conversationHistory } = JSON.parse(body);

                console.log(`\n[${new Date().toLocaleTimeString()}] Received message: ${message.substring(0, 50)}...`);

                const response = await callClaudeCode(message, conversationHistory);

                console.log(`[${new Date().toLocaleTimeString()}] Response received (${response.length} chars)`);

                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ response }));
            } catch (error) {
                console.error(`[${new Date().toLocaleTimeString()}] Error:`, error.message);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: error.message }));
            }
        });
        return;
    }

    // Serve static files
    let filePath = req.url === '/' ? '/index.html' : req.url;
    filePath = path.join(__dirname, filePath);

    const ext = path.extname(filePath);
    const contentType = mimeTypes[ext] || 'application/octet-stream';

    fs.readFile(filePath, (err, content) => {
        if (err) {
            if (err.code === 'ENOENT') {
                res.writeHead(404);
                res.end('File not found');
            } else {
                res.writeHead(500);
                res.end('Server error');
            }
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content);
        }
    });
});

server.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🎨 Vibe Coder Dashboard                                 ║
║                                                           ║
║   Server running at: http://localhost:${PORT}               ║
║   Using Claude Code CLI for AI responses                  ║
║                                                           ║
║   Press Ctrl+C to stop                                    ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
`);
});
