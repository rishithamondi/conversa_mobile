import { useCallback } from 'react';

type SSECallbacks = {
  onDelta: (token: string) => void;
  onDone: () => void;
  onError?: (error: Error) => void;
};

/**
 * A reusable hook to parse Server-Sent Events (SSE) from a native fetch Response.
 * This abstracts all networking stream logic entirely out of the Zustand store.
 */
export const useSSEStream = (callbacks: SSECallbacks) => {
  const startStreaming = useCallback(async (response: Response) => {
    if (!response.body) {
      callbacks.onError?.(new Error('No response body available for streaming.'));
      callbacks.onDone();
      return;
    }

    try {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        buffer += chunk;

        // Process line by line
        const lines = buffer.split('\n');
        
        // Keep the last partial line in the buffer in case a chunk is truncated
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.trim() === '') continue;
          
          if (line.startsWith('data: ')) {
            const dataStr = line.substring(6).trim(); // Remove "data: "
            
            if (dataStr === '[DONE]') {
              continue; // Natural stream termination
            }

            try {
              const data = JSON.parse(dataStr);
              // The backend pushes delta text inside the "content" property
              if (data.content !== undefined) {
                callbacks.onDelta(data.content);
              }
            } catch (e) {
              console.warn('[useSSEStream] Failed to parse SSE chunk:', dataStr);
            }
          }
        }
      }
      
      // Notify the store that the stream has finished successfully
      callbacks.onDone();
    } catch (err: any) {
      callbacks.onError?.(err);
      callbacks.onDone();
    }
  }, [callbacks]);

  return { startStreaming };
};
