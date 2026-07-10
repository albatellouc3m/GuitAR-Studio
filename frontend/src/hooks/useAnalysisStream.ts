import { useCallback, useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '../utils/constants';
import { storage } from '../utils/storage';
import type { AnalysisResult, AnalysisStep } from '../types/models';

const RECONNECT_DELAY_MS = 3000;

interface UseAnalysisStreamState {
  step: AnalysisStep;
  progress: number;
  error: string | null;
  result: AnalysisResult | null;
  isPreview: boolean;
  isConnected: boolean;
  isComplete: boolean;
  isFailed: boolean;
}

const INITIAL_STATE: UseAnalysisStreamState = {
  step:        'pending',
  progress:    0,
  error:       null,
  result:      null,
  isPreview:   false,
  isConnected: false,
  isComplete:  false,
  isFailed:    false,
};

interface StreamEvent {
  id: string;
  step: AnalysisStep;
  progress: number;
  error: string | null;
  result: AnalysisResult | null;
}

function parseSSEChunk(
  chunk: string,
  onEvent: (type: string, event: StreamEvent) => void,
): void {
  // SSE format: lines of "event: ...", "data: ...", blank line separates events
  const lines = chunk.split('\n');
  let eventType = 'message';
  let dataLines: string[] = [];

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line.startsWith('event:')) {
      eventType = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trim());
    } else if (line === '' && dataLines.length > 0) {
      const joined = dataLines.join('\n');
      try {
        const parsed = JSON.parse(joined) as StreamEvent;
        onEvent(eventType, parsed);
      } catch {
        // malformed JSON — skip
      }
      eventType = 'message';
      dataLines = [];
    }
    // ignore ':' lines (keep-alive comments)
  }
}

export function useAnalysisStream(analysisId: string | null): UseAnalysisStreamState {
  const [state, setState] = useState<UseAnalysisStreamState>(INITIAL_STATE);

  // Track whether the stream has reached a terminal state so reconnect logic
  // does not fire after done/failed.
  const terminalRef = useRef(false);
  const xhrRef      = useRef<XMLHttpRequest | null>(null);
  const timerRef    = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const abort = () => {
    clearTimer();
    xhrRef.current?.abort();
    xhrRef.current = null;
  };

  const handleEvent = useCallback((type: string, event: StreamEvent) => {
    const isComplete = type === 'complete';
    const isFailed   = event.step === 'failed';
    const terminal   = isComplete || isFailed;

    setState({
      step:        event.step,
      progress:    event.progress ?? 0,
      error:       event.error ?? null,
      result:      event.result ?? null,
      isPreview:   event.result?.is_preview === true,
      isConnected: !terminal,
      isComplete,
      isFailed,
    });

    if (terminal) {
      terminalRef.current = true;
    }
  }, []);

  const connect = useCallback(async () => {
    if (!analysisId || terminalRef.current) return;

    const token = await storage.getToken();
    if (!token) return;

    const url = `${API_BASE_URL}/analysis/${analysisId}/stream?token=${encodeURIComponent(token)}`;

    const xhr = new XMLHttpRequest();
    xhrRef.current = xhr;
    let lastIndex = 0;

    xhr.onreadystatechange = () => {
      // readyState 3 = LOADING — new data arrived but stream still open
      // readyState 4 = DONE    — stream closed
      if (xhr.readyState < 3 || xhr.status !== 200) return;

      const newText = xhr.responseText.slice(lastIndex);
      lastIndex = xhr.responseText.length;

      if (newText) {
        parseSSEChunk(newText, handleEvent);
      }

      // If the XHR closed without reaching a terminal event, reconnect
      if (xhr.readyState === 4 && !terminalRef.current) {
        timerRef.current = setTimeout(connect, RECONNECT_DELAY_MS);
      }
    };

    xhr.onerror = () => {
      setState((prev: UseAnalysisStreamState) => ({ ...prev, isConnected: false }));
      if (!terminalRef.current) {
        timerRef.current = setTimeout(connect, RECONNECT_DELAY_MS);
      }
    };

    setState((prev: UseAnalysisStreamState) => ({ ...prev, isConnected: true }));
    xhr.open('GET', url);
    // Prevent browser from buffering until a certain size — not relevant in RN but harmless
    xhr.setRequestHeader('Accept', 'text/event-stream');
    xhr.send();
  }, [analysisId, handleEvent]);

  useEffect(() => {
    if (!analysisId) return;

    terminalRef.current = false;
    setState(INITIAL_STATE);
    connect();

    return () => {
      abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysisId]);

  return state;
}
