/**
 * DeepSeek API Client — Dual mode:
 *   1. Insforge AI SDK (preferred) — uses insforge.ai.chat.completions.create()
 *   2. Direct DeepSeek API (fallback) — OpenAI-compatible streaming
 */
import { insforge } from './insforge';

const DIRECT_BASE_URL = import.meta.env.VITE_DEEPSEEK_BASE_URL || 'https://api.deepseek.com';
const DIRECT_API_KEY = import.meta.env.VITE_DEEPSEEK_API_KEY || '';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onDone: (fullText: string) => void;
  onError: (error: Error) => void;
}

/**
 * Stream chat via Insforge AI SDK first, fallback to direct DeepSeek API
 */
const STREAM_TIMEOUT_MS = 12000; // 12 seconds before fallback to mock

/** Race a promise against a timeout */
function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); },
    );
  });
}

export async function streamChat(
  messages: ChatMessage[],
  callbacks: StreamCallbacks,
  options?: { temperature?: number; maxTokens?: number; model?: string },
): Promise<void> {
  const { temperature = 0.8, maxTokens = 800, model = 'deepseek/deepseek-v3.2' } = options || {};

  // Try Insforge AI SDK first
  if (insforge) {
    try {
      const response = await withTimeout(
        insforge.ai.chat.completions.create({
          model,
          messages,
          temperature,
          maxTokens,
          stream: true,
        }),
        STREAM_TIMEOUT_MS,
        'Insforge AI SDK'
      );

      // Handle streaming response from Insforge SDK
      if (response && typeof response[Symbol.asyncIterator] === 'function') {
        let fullText = '';
        let lastTokenAt = Date.now();
        for await (const chunk of response) {
          // Check for stall — if no token for 8s during streaming, break
          if (Date.now() - lastTokenAt > 8000) {
            console.warn('[Insforge AI] Stream stalled, breaking');
            break;
          }
          const delta = chunk.choices?.[0]?.delta?.content;
          if (delta) {
            fullText += delta;
            lastTokenAt = Date.now();
            callbacks.onToken(delta);
          }
        }
        if (fullText) {
          callbacks.onDone(fullText);
          return;
        }
        // If no text was produced, fall through
        throw new Error('Insforge stream produced no content');
      }

      // Non-streaming fallback from SDK
      if (response?.choices?.[0]?.message?.content) {
        const content = response.choices[0].message.content;
        callbacks.onToken(content);
        callbacks.onDone(content);
        return;
      }
    } catch (err) {
      console.warn('[Insforge AI] SDK call failed, falling back to direct API:', err);
      // Fall through to direct API
    }
  }

  // Fallback: Direct DeepSeek API
  await streamChatDirect(messages, callbacks, { temperature, maxTokens });
}

/**
 * Direct DeepSeek API streaming (fallback)
 */
async function streamChatDirect(
  messages: ChatMessage[],
  callbacks: StreamCallbacks,
  options: { temperature: number; maxTokens: number },
): Promise<void> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), STREAM_TIMEOUT_MS);

  try {
    const response = await fetch(`${DIRECT_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${DIRECT_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages,
        stream: true,
        temperature: options.temperature,
        max_tokens: options.maxTokens,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`DeepSeek API error ${response.status}: ${errBody}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response body');

    const decoder = new TextDecoder();
    let fullText = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;

        const data = trimmed.slice(6);
        if (data === '[DONE]') {
          clearTimeout(timeoutId);
          callbacks.onDone(fullText);
          return;
        }

        try {
          const parsed = JSON.parse(data);
          const delta = parsed.choices?.[0]?.delta?.content;
          if (delta) {
            fullText += delta;
            callbacks.onToken(delta);
          }
        } catch {
          // skip malformed chunks
        }
      }
    }

    clearTimeout(timeoutId);
    callbacks.onDone(fullText);
  } catch (err) {
    clearTimeout(timeoutId);
    callbacks.onError(err instanceof Error ? err : new Error(String(err)));
  }
}

/**
 * Non-streaming call (for simple cases)
 */
export async function chatCompletion(
  messages: ChatMessage[],
  options?: { temperature?: number; maxTokens?: number },
): Promise<string> {
  const { temperature = 0.8, maxTokens = 800 } = options || {};

  // Try Insforge first
  if (insforge) {
    try {
      const response = await insforge.ai.chat.completions.create({
        model: 'deepseek/deepseek-v3.2',
        messages,
        temperature,
        maxTokens,
      });
      return response?.choices?.[0]?.message?.content || '';
    } catch {
      // Fall through
    }
  }

  // Fallback to direct API
  const response = await fetch(`${DIRECT_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${DIRECT_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages,
      stream: false,
      temperature,
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    throw new Error(`DeepSeek API error ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}
