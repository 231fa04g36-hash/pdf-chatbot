import { isMockEnabled } from './mocks/mockConfig';
import { mockChatStream } from './mocks/mockChat';

export const sendChatRequest = async (question, onToken, onComplete, errorType = null) => {
  if (isMockEnabled()) {
    return mockChatStream(question, onToken, onComplete, errorType);
  }

  const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ question }),
  });

  if (!response.ok) {
    let errMsg = `HTTP Error ${response.status}`;
    const isRate = response.status === 429;
    const isTimeout = response.status === 504;
    try {
      const errJson = await response.json();
      if (errJson.message) {
        errMsg = errJson.message;
      }
    } catch {
      // Fallback
    }

    throw {
      isError: true,
      errorType: isRate ? 'rate_limit' : isTimeout ? 'timeout' : 'server_error',
      message: errMsg,
    };
  }

  if (!response.body) {
    throw new Error('Response body is empty or unreadable');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let done = false;
  let partialChunk = '';
  let finalCitations = [];
  let accumulatedContent = '';

  while (!done) {
    const { value, done: readerDone } = await reader.read();
    done = readerDone;
    if (value) {
      const text = decoder.decode(value, { stream: !done });
      const rawLines = (partialChunk + text).split('\n');
      partialChunk = rawLines.pop() || '';

      for (const line of rawLines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        let dataString = trimmed;
        if (trimmed.startsWith('data:')) {
          dataString = trimmed.replace('data:', '').trim();
        }

        if (dataString === '[DONE]') {
          continue;
        }

        try {
          const parsed = JSON.parse(dataString);
          if (parsed.token) {
            accumulatedContent += parsed.token;
            onToken(parsed.token);
          }
          if (parsed.citations) {
            finalCitations = parsed.citations;
          }
          if (parsed.error) {
            throw {
              isError: true,
              errorType: 'server_error',
              message: parsed.error,
            };
          }
        } catch (e) {
          if (e.isError) {
            throw e;
          }
        }
      }
    }
  }

  onComplete({
    content: accumulatedContent,
    citations: finalCitations,
  });
};
