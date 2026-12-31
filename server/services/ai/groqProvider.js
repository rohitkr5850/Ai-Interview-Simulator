import axios from 'axios';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../.env') });

const API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const isPlaceholder = (value) => !value || value === 'your-groq-api-key-here' || !value.trim();

export const isGroqConfigured = () => !isPlaceholder(process.env.GROQ_API_KEY);

export async function requestGroqCompletion({ systemPrompt, userPrompt, json = false, temperature = 0.3, maxTokens = 1_800, timeout = 35_000 }) {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (isPlaceholder(apiKey)) {
    const error = new Error('AI provider is not configured.');
    error.code = 'AI_PROVIDER_NOT_CONFIGURED';
    throw error;
  }
  try {
    const response = await axios.post(API_URL, {
      model: 'openai/gpt-oss-20b',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature,
      max_completion_tokens: maxTokens,
      reasoning_effort: 'low',
      include_reasoning: false,
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    }, {
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      timeout,
    });
    const text = response.data?.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || !text.trim()) {
      const error = new Error('AI provider returned an empty response.');
      error.code = 'AI_PROVIDER_EMPTY_RESPONSE';
      throw error;
    }
    return text.trim();
  } catch (cause) {
    if (cause.code === 'AI_PROVIDER_EMPTY_RESPONSE') throw cause;
    const error = new Error('AI provider request failed.');
    error.code = cause.code || 'AI_PROVIDER_REQUEST_FAILED';
    error.status = cause.response?.status || null;
    console.error('AI provider request failed.', { status: error.status, code: error.code });
    throw error;
  }
}
