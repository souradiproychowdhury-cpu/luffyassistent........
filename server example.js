/**
 * MINIMAL BACKEND EXAMPLE — deploy this SEPARATELY (e.g. as a Vercel/Render/
 * Node server), never in the browser. It keeps your AI API key secret and
 * gives Mochi real, open-ended answers AND real AI Camera photo analysis.
 *
 * 1. npm install express cors node-fetch dotenv
 * 2. Create a .env file with: ANTHROPIC_API_KEY=sk-ant-xxxxxxxx
 * 3. Run: node server-example.js
 * 4. Deploy it somewhere (Vercel/Render/Railway all have free tiers).
 * 5. In script.js, set CONFIG.AI_BACKEND_URL to your deployed URL — just the
 *    base, e.g. 'https://your-backend.example.com' — NOT '/api/ask'.
 *    This ONE setting is enough: the front end automatically calls
 *    {AI_BACKEND_URL}/api/ask for Q&A and {AI_BACKEND_URL}/api/vision for
 *    the AI Camera, both of which this single server exposes below.
 *
 * The front-end app never sees your API key — it only ever talks to this
 * server, and this server is the only thing that talks to the AI provider.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
app.use(cors());
app.use(express.json());

app.post('/api/ask', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'message is required' });

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 300,
        messages: [{ role: 'user', content: message }]
      })
    });

    const data = await response.json();
    const reply = data.content?.[0]?.text || "Sorry, I couldn't think of an answer.";
    res.json({ reply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'AI request failed' });
  }
});

const PORT = process.env.PORT || 3000;

// ---------------------------------------------------------------------
// AI CAMERA support — analyzes a captured photo or uploaded file.
// The front end sends { type:'vision', image:'<base64 data URL>', message }.
// Claude's vision-capable models accept an image block alongside text.
// ---------------------------------------------------------------------
app.post('/api/vision', async (req, res) => {
  const { image, message } = req.body;
  if (!image) return res.status(400).json({ error: 'image (base64 data URL) is required' });

  // image looks like "data:image/jpeg;base64,AAAA..." — split off the header.
  const match = image.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return res.status(400).json({ error: 'image must be a base64 data URL' });
  const [, mediaType, base64Data] = match;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 500,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64Data } },
            { type: 'text', text: message || 'Describe this image in detail, including any readable text.' }
          ]
        }]
      })
    });

    const data = await response.json();
    const reply = data.content?.[0]?.text || "Sorry, I couldn't analyze that image.";
    res.json({ reply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'image analysis failed' });
  }
});

app.listen(PORT, () => console.log(`Mochi's brain is listening on port ${PORT}`));