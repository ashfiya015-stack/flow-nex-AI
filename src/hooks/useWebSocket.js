import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * Reusable WebSocket hook connected to FastAPI /ws/traffic.
 * Uses a ref for onMessage so inline callbacks never trigger reconnect loops.
 */
export function useWebSocket({ url, enabled = false, onMessage } = {}) {
  const wsUrl = url || import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws/traffic';
  const [status, setStatus] = useState(enabled ? 'CONNECTING' : 'DISCONNECTED');
  const [lastMessage, setLastMessage] = useState(null);
  const [lastMessageAt, setLastMessageAt] = useState(null);
  const socketRef = useRef(null);
  const onMessageRef = useRef(onMessage);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }
    setStatus('DISCONNECTED');
  }, []);

  const connect = useCallback(() => {
    if (!enabled) {
      setStatus('DISCONNECTED');
      return;
    }
    if (socketRef.current && socketRef.current.readyState <= 1) {
      return;
    }
    try {
      setStatus('CONNECTING');
      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => setStatus('CONNECTED');
      ws.onmessage = (event) => {
        setLastMessageAt(new Date().toISOString());
        let parsed = event.data;
        try {
          parsed = JSON.parse(event.data);
        } catch {
          // keep raw text
        }
        setLastMessage(parsed);
        if (onMessageRef.current) {
          onMessageRef.current(parsed);
        }
      };
      ws.onerror = () => setStatus('ERROR');
      ws.onclose = () => {
        socketRef.current = null;
        setStatus('DISCONNECTED');
      };
    } catch {
      setStatus('ERROR');
    }
  }, [enabled, wsUrl]);

  useEffect(() => {
    if (enabled) {
      connect();
    }
    return () => disconnect();
  }, [enabled, connect, disconnect]);

  return {
    status,
    wsUrl,
    isConnected: status === 'CONNECTED',
    lastMessage,
    lastMessageAt,
    connect,
    disconnect,
  };
}
