import { useState, useEffect, useRef, useCallback } from "react";

const WS_URL = `ws://${window.location.hostname}/ws`;

export function useRoadbook() {
  const [connected, setConnected] = useState(false);
  const [pulses, setPulses] = useState(0);
  const [distanceMm, setDistanceMm] = useState(0);
  const [factor, setFactor] = useState(333.3);
  const wsRef = useRef(null);
  const reconnectTimer = useRef(null);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      setConnected(true);
      clearTimeout(reconnectTimer.current);
    };

    ws.onclose = () => {
      setConnected(false);
      // Auto-reconnect after 3s
      reconnectTimer.current = setTimeout(connect, 3000);
    };

    ws.onerror = () => ws.close();

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.pulses !== undefined) setPulses(data.pulses);
        if (data.distance_mm !== undefined) setDistanceMm(data.distance_mm);
        if (data.factor !== undefined) setFactor(data.factor);
      } catch {
        // ignore malformed messages
      }
    };

    wsRef.current = ws;
  }, []);

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const send = useCallback((payload) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  const resetPulses = useCallback(() => {
    send({ cmd: "reset" });
  }, [send]);

  const updateFactor = useCallback((value) => {
    send({ cmd: "set_factor", value: parseFloat(value) });
  }, [send]);

  return { connected, pulses, distanceMm, factor, resetPulses, updateFactor };
}
