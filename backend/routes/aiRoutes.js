const express = require('express');
const { GoogleGenAI } = require('@google/genai');
const router = express.Router();
const { encryptPayload } = require('../utility/encrypt');

const sendEncrypted = (res, data) => res.json({ encryptedData: encryptPayload(data) });

let ai;
const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey || apiKey === 'your_api_key_here') {
  console.warn('Gemini API key not properly configured. AI will not work.');
} else {
  try {
    ai = new GoogleGenAI({ apiKey });
    console.log('Gemini AI client initialized successfully');
  } catch (error) {
    console.error('Failed to initialize Gemini AI client:', error.message);
  }
}

// AI suggestions endpoint
router.post('/suggestions', async (req, res) => {
  if (!ai) {
    return sendEncrypted(res, {
      suggestions: [
        "Thanks for your message!",
        "That's interesting, tell me more.",
        "I'll get back to you soon."
      ]
    });
  }

  try {
    const { input, context, max_suggestions = 3 } = req.body;

    if (!input || input.length < 2) {
      return sendEncrypted(res, {
        suggestions: ["Hello there!", "How can I help you?", "What's on your mind?"]
      });
    }

    const prompt = `Suggest 3 possible short, conversational responses to this message: "${input}". Provide exactly 3 suggestions, each on a new line. Do not include numbering or bullet points.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    
    const responseText = response.text;
    const suggestions = responseText
      .split('\n')
      .map(s => s.replace(/^[-*0-9.]+\s*/, '').trim()) // clean up any accidental list formatting
      .filter(s => s.length > 0)
      .slice(0, max_suggestions);
    
    sendEncrypted(res, { suggestions });
  } catch (error) {
    console.error('Error generating AI suggestions:', error);
    sendEncrypted(res, {
      suggestions: ["Thanks for your message!", "That's interesting, tell me more.", "I'll get back to you soon."]
    });
  }
});

// AI Chat endpoint
router.post('/chat', async (req, res) => {
  if (!ai) {
    return sendEncrypted(res, {
      message: "I am an AI assistant, but my Gemini API key is missing, so I'm currently offline."
    });
  }

  try {
    const { message, history } = req.body;
    
    // Construct the contents array for multi-turn chat
    const contents = [];
    
    // System instruction (Gemini 2.5 flash supports system instructions differently, but we can prepend it as a user message or use it as context)
    contents.push({
      role: 'user',
      parts: [{ text: "System prompt: You are a helpful, friendly AI assistant integrated into a MERN chat application. Keep responses concise and conversational." }]
    });
    contents.push({
      role: 'model',
      parts: [{ text: "Understood! I will be concise, helpful, and friendly." }]
    });

    // Add conversation history
    if (history && Array.isArray(history)) {
      history.forEach(msg => {
        contents.push({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: msg.message || '' }]
        });
      });
    }

    // Add current message
    contents.push({
      role: 'user',
      parts: [{ text: message || "Hello" }]
    });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: contents,
    });
    
    sendEncrypted(res, { message: response.text });
  } catch (error) {
    console.error('Error generating AI chat response:', error);
    sendEncrypted(res, {
      message: "Sorry, I'm having trouble thinking right now."
    });
  }
});

module.exports = router;