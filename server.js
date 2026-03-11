const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

const API_KEY = process.env.ANTHROPIC_API_KEY;

app.get('/', (req, res) => {
  res.json({ status: 'DeepScan AI Backend Running!' });
});

app.post('/analyze', async (req, res) => {
  try {
    const { base64, mediaType } = req.body;
    if (!base64 || !mediaType) return res.status(400).json({ error: 'Missing data' });

    const PROMPT = `You are an expert forensic media analyst specializing in deepfake and AI-generated content detection. Analyze this image carefully.
Look for: facial artifacts, unnatural skin texture, eye anomalies, boundary blending, lighting inconsistencies, GAN fingerprints, background warping.
Respond ONLY with JSON (no markdown, no backticks):
{"verdict":"SYNTHETIC" or "AUTHENTIC" or "UNCERTAIN","confidence":0-100,"summary":"2-3 sentence expert summary","indicators":{"facial_artifacts":{"score":0-100,"flagged":true/false,"note":"brief"},"eye_anomalies":{"score":0-100,"flagged":true/false,"note":"brief"},"boundary_artifacts":{"score":0-100,"flagged":true/false,"note":"brief"},"lighting":{"score":0-100,"flagged":true/false,"note":"brief"},"texture_noise":{"score":0-100,"flagged":true/false,"note":"brief"},"background":{"score":0-100,"flagged":true/false,"note":"brief"}},"red_flags":["issues"],"authentic_signals":["signals"]}`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
            { type: 'text', text: PROMPT }
          ]
        }]
      })
    });

    const data = await response.json();
    if (data.error) return res.status(500).json({ error: data.error.message });

    const text = (data.content || []).map(b => b.text || '').join('').replace(/```json|```/g, '').trim();
    res.json(JSON.parse(text));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`DeepScan Backend running on port ${PORT}`));
