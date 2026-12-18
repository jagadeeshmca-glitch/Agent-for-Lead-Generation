
require('dotenv').config();

const { GoogleGenAI } = require('@google/genai');

async function testGemini() {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is missing from backend/.env');
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      contents: 'Reply with exactly: Gemini API connected successfully.'
    });

    console.log('\nSUCCESS: Gemini API connected.');
    console.log('Response:', response.text);

  } catch (error) {
    console.log('\nGEMINI API ERROR');
    console.log('Status:', error.status || 'Unknown');
    console.log('Message:', error.message);
  }
}

testGemini();
