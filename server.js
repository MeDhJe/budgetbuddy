require('dotenv').config();

const express = require('express');
const path = require('path');
const net = require('node:net');

const app = express();
const DEFAULT_PORT = Number(process.env.PORT || 3000);

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

console.log('API key loaded:', !!OPENROUTER_API_KEY);

app.use(express.json());
app.use(express.static(path.join(__dirname)));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'budgetbuddy.html'));
});

app.post('/api/chat', async (req, res) => {
    try {
        const {
            model = 'qwen/qwen3-30b-a3b',
            system = '',
            prompt = '',
            apiKey: bodyApiKey
        } = req.body;

        const apiKey = bodyApiKey || OPENROUTER_API_KEY;
        if (!apiKey) {
            return res.status(400).json({ error: { message: 'Missing OpenRouter API key. Set OPENROUTER_API_KEY in .env or pass `apiKey` in the request body.' } });
        }

        const payload = {
            model,
            temperature: 0.3,
            max_tokens: 2048,
            messages: [
                { role: 'system', content: system },
                { role: 'user', content: prompt }
            ],
            provider: {
                ignore: ["Alibaba"]
            }
        };

        const endpoints = getOpenRouterEndpoints();

        let lastError = null;
        let response = null;
        let responseData = null;

        for (const url of endpoints) {
            try {
                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), 30000);

                response = await fetch(url, {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${apiKey}`,
                        'Content-Type': 'application/json',
                        'X-Title': 'BudgetBuddy'
                    },
                    body: JSON.stringify(payload),
                    signal: controller.signal
                });

                clearTimeout(timeout);

                if (!response.ok) {
                    if (response.status >= 400 && response.status < 500) {
                        break;
                    }
                    throw new Error(`HTTP status error: ${response.status}`);
                }

                const text = await response.text();
                responseData = JSON.parse(text);

                if (responseData?.error) {
                    const code = responseData.error.code;
                    if (code >= 400 && code < 500) {
                        break;
                    }
                    throw new Error(`OpenRouter API error: ${responseData.error.message}`);
                }

                const assistantMessage = responseData?.choices?.[0]?.message;
                const content = assistantMessage?.content || assistantMessage?.reasoning;

                if (!content || content.trim() === '') {
                    throw new Error('Provider returned empty or null content');
                }

                break;
            } catch (err) {
                lastError = err;
                response = null;
                responseData = null;
                console.warn(`OpenRouter endpoint ${url} failed, trying next if available:`, err.message || err);
            }
        }

        if (!response || !responseData) {
            console.error('OpenRouter proxy error: no successful endpoint', lastError);
            return res.status(502).json({ error: { message: 'OpenRouter DNS or network error. Check network or try again later.' } });
        }

        console.log('OpenRouter status:', response.status);
        res.json(responseData);
    } catch (err) {
        console.error(err);

        if (err.name === 'AbortError') {
            return res.status(504).json({
                error: {
                    message: 'The AI model took too long to respond.'
                }
            });
        }

        res.status(500).json({
            error: {
                message: 'OpenRouter proxy error.'
            }
        });
    }
});

function getOpenRouterEndpoints() {
    return [
        'https://openrouter.ai/api/v1/chat/completions',
        'https://openrouter.ai/v1/chat/completions'
    ];
}

function getAvailablePort(startPort = DEFAULT_PORT, maxAttempts = 10) {
    return new Promise((resolve, reject) => {
        const tryPort = (port, attempt) => {
            const server = net.createServer();

            server.once('error', (err) => {
                server.close(() => {
                    if (err.code === 'EADDRINUSE' && attempt < maxAttempts) {
                        tryPort(port + 1, attempt + 1);
                    } else {
                        reject(err);
                    }
                });
            });

            server.once('listening', () => {
                server.close(() => resolve(port));
            });

            server.listen(port, '127.0.0.1');
        };

        tryPort(startPort, 1);
    });
}

function startServer(port = DEFAULT_PORT, maxAttempts = 10) {
    return new Promise((resolve, reject) => {
        let attempt = 1;

        const tryListen = (currentPort) => {
            const server = app.listen(currentPort, () => {
                console.log(`BudgetBuddy running at http://localhost:${currentPort}`);
                resolve(server);
            });

            server.once('error', (err) => {
                if (err.code === 'EADDRINUSE' && attempt < maxAttempts) {
                    attempt += 1;
                    if (server.listening) {
                        server.close(() => tryListen(currentPort + 1));
                    } else {
                        tryListen(currentPort + 1);
                    }
                } else {
                    reject(err);
                }
            });
        };

        tryListen(port);
    }).catch((err) => {
        console.error(`Unable to start server on port ${port}:`, err.message);
        throw err;
    });
}

if (require.main === module) {
    startServer().catch((err) => {
        console.error(err);
        process.exit(1);
    });
}

module.exports = { app, getAvailablePort, getOpenRouterEndpoints, startServer };