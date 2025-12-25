import OpenAI from 'openai';

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'dummy-key-for-mock-mode',
});

// Using GPT-4o as the default model (equivalent to Gemini 2.0 Flash in capabilities)
export const DEFAULT_MODEL = 'gpt-4o';
