# Vibe Coder Dashboard

Interactive code visualization dashboard with Claude Code CLI integration.

## Prerequisites

- Node.js 16+
- [Claude Code CLI](https://github.com/anthropics/claude-code) installed and authenticated

## Quick Start

```bash
# Start the server
npm start

# Open in browser
# http://localhost:3000
```

## Features

- **Interactive Canvas**: Pan and zoom to navigate your code blocks
- **Code Blocks**: Add, drag, and organize code snippets
- **AI Chat**: Ask questions powered by Claude Code CLI (uses your subscription)
- **Context-Aware**: Focus a code block, then ask Claude about it
- **Syntax Highlighting**: Support for JavaScript, Python, TypeScript, and more

## Usage

1. Start the server with `npm start`
2. Open http://localhost:3000 in your browser
3. Click "+ Add Block" to create code snippets
4. Click on a block to focus it
5. Type in the chat bar to ask Claude questions
6. Drag blocks to organize your canvas

## How It Works

The server bridges your browser to Claude Code CLI:

```
Browser → Local Server (port 3000) → Claude Code CLI → Your Claude Subscription
```

This means you use your existing Claude subscription - no API key needed!
