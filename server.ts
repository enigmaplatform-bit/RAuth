import express from 'express';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { handleStripeWebhook, createMonetizationRouter } from './server/monetizationRoutes';
import { createStreamRouter, getStreamCredentials } from './server/streamRoutes';
import { createSafetyRouter } from './server/safetyRoutes';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Stripe webhook MUST receive the unparsed raw Buffer for signature verification
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), handleStripeWebhook);

app.use(express.json());

// Mount server-authoritative monetization & Stripe API endpoints
app.use('/api', createMonetizationRouter());

// Mount JWT-verified GetStream Live Video, Chat Moderation & Authoritative Battle API endpoints
app.use('/api', createStreamRouter());

// Mount Trust & Safety, Reporting, DMCA, Account Data Export/Delete & Admin API endpoints
app.use('/api', createSafetyRouter());

// Lazy-initialized Gemini Client
let genAIClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!genAIClient) {
    genAIClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return genAIClient;
}

// ---------------------------------------------------------------------------
// API Routes
// ---------------------------------------------------------------------------

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Rauth Video Platform API',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    streamConfigured: Boolean(getStreamCredentials())
  });
});

// Real Gemini AI Assistant Endpoint
app.post('/api/gemini/ask', async (req, res) => {
  try {
    const { prompt, context, videoTitle, creatorName } = req.body;
    if (!prompt || typeof prompt !== 'string') {
      res.status(400).json({ error: 'Prompt string is required' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      // Fallback smart simulation if API key is not yet configured in settings
      res.json({
        text: `[Rauth AI]: Analyzing "${prompt}"... For video "${videoTitle || 'Current Video'}" by ${creatorName || 'Creator'}, here are key highlights: This stream showcases advanced real-time performance, dynamic community interactions, and tactical gameplay tips.`,
        simulated: true
      });
      return;
    }

    const systemInstruction = `You are Rauth AI, the built-in intelligent companion for Rauth — a premier video, live-streaming, and social platform.
You assist viewers and creators with video analysis, timestamp summaries, gaming strategies, live stream insights, code explanations, and recommendations.
Keep answers concise, engaging, helpful, and stylistically matched to gaming, creator culture, and modern video streaming.`;

    const contents = context
      ? `Context (Video/Stream Info: ${JSON.stringify(context)})\n\nUser Question: ${prompt}`
      : prompt;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents,
      config: {
        systemInstruction,
        temperature: 0.7
      }
    });

    const text = response.text || 'No response generated.';
    res.json({ text, simulated: false });
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    res.status(500).json({
      error: error?.message || 'Failed to generate AI response',
      fallbackText: 'Rauth AI is currently experiencing high demand. Please try again shortly!'
    });
  }
});

// Summarize Video / Stream
app.post('/api/gemini/summarize-video', async (req, res) => {
  try {
    const { title, description, category, author } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      res.json({
        summary: `### Quick Takeaways: ${title}\n- **Creator**: ${author?.name || 'Creator'}\n- **Core Focus**: ${category || 'Entertainment'}\n- **Highlights**: High-energy gameplay, strategic card mechanics, and real-time community gifts.`,
        keyMoments: ['00:45 - Opening match start', '03:12 - 2x Hype Multiplier Surge', '06:30 - Victory Round Conclusion'],
        simulated: true
      });
      return;
    }

    const prompt = `Provide a concise 3-bullet executive summary and 3 timestamped key moments for this video on Rauth:
Title: ${title}
Creator: ${author?.name || 'Unknown'}
Category: ${category || 'General'}
Description: ${description || 'No description provided.'}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: prompt,
      config: {
        systemInstruction: 'You are Rauth AI video summarizer. Output clean markdown summary bullets and timestamps.',
        temperature: 0.4
      }
    });

    res.json({
      summary: response.text || 'Summary unavailable.',
      simulated: false
    });
  } catch (error: any) {
    console.error('Gemini Summary Error:', error);
    res.status(500).json({ error: error?.message || 'Failed to summarize video' });
  }
});

// ---------------------------------------------------------------------------
// Vite Middleware / Static Serving
// ---------------------------------------------------------------------------

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Rauth Server running on http://0.0.0.0:${PORT}`);
  });

  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Please check running processes.`);
    } else {
      console.error('Server error:', err);
    }
  });
}

startServer().catch((err) => {
  console.error('Fatal error starting server:', err);
  process.exit(1);
});
