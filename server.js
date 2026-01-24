const express = require('express');
const cors = require('cors');
const { query, ClaudeCode } = require('@anthropic-ai/claude-code');
const path = require('path');

const app = express();
const PORT = 8080;

app.use(cors());
app.use(express.json());

// Serve the dashboard
app.use(express.static('.'));

// Store conversation sessions
const sessions = new Map();

// Chat endpoint using Claude Code SDK
app.post('/api/chat', async (req, res) => {
    const { message, sessionId = 'default', conversationHistory = [] } = req.body;

    if (!message) {
        return res.status(400).json({ error: 'Message is required' });
    }

    try {
        // Build the prompt with conversation context
        let prompt = message;

        // If there's conversation history, include recent context
        if (conversationHistory.length > 0) {
            const recentHistory = conversationHistory.slice(-6); // Last 3 exchanges
            const contextStr = recentHistory
                .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
                .join('\n\n');
            prompt = `Previous conversation:\n${contextStr}\n\nUser: ${message}`;
        }

        // Use Claude Code SDK query function
        const response = await query({
            prompt: prompt,
            options: {
                maxTurns: 1,
                systemPrompt: `You are a helpful AI coding assistant integrated into the Vibe Coding Dashboard.
You help users with their code snippets, answer programming questions, and provide guidance.
Keep responses concise and focused. When discussing code, be specific and provide examples when helpful.
You have access to the user's code blocks through the context they provide.`
            }
        });

        // Extract the text response
        const assistantMessage = response.result || response.text || String(response);

        res.json({
            content: [{ text: assistantMessage }],
            role: 'assistant'
        });

    } catch (error) {
        console.error('Claude Code SDK error:', error);

        // Fallback: try using ClaudeCode class directly
        try {
            const claude = new ClaudeCode();
            const result = await claude.sendMessage(message);

            res.json({
                content: [{ text: result }],
                role: 'assistant'
            });
        } catch (fallbackError) {
            console.error('Fallback error:', fallbackError);
            res.status(500).json({
                error: 'Failed to get response from Claude',
                details: error.message
            });
        }
    }
});

// Simple health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'vibe-coder-server' });
});

// Serve the dashboard at root
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'vibe-dashboard.html'));
});

app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════╗
║         Vibe Coding Dashboard Server                  ║
║═══════════════════════════════════════════════════════║
║  Server running at: http://localhost:${PORT}             ║
║  Dashboard:         http://localhost:${PORT}             ║
║  API endpoint:      http://localhost:${PORT}/api/chat    ║
╚═══════════════════════════════════════════════════════╝
    `);
});
