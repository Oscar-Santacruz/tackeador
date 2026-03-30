import { useState, useRef, useCallback } from "react";

const SERVICE_UUID = "12345678-1234-1234-1234-123456789abc";
const CHAR_PULSES_UUID = "12345678-1234-1234-1234-123456789ab1";
const CHAR_DISTANCE_UUID = "12345678-1234-1234-1234-123456789ab2";
const CHAR_DISTANCE_FACTOR_UUID = "12345678-1234-1234-1234-123456789ab3";
const CHAR_RESET_UUID = "12345678-1234-1234-1234-123456789ab4";

export function useBLE() {
  const [connected, setConnected] = useState(false);
  const [pulses, setPulses] = useState(0);
  const [distance, setDistance] = useState(0);
  const [distanceFactor, setDistanceFactor] = useState(100);
  const [error, setError] = useState(null);

  const deviceRef = useRef(null);
  const charsRef = useRef({});

  const handleNotification = (characteristicUUID) => (event) => {
    const decoder = new TextDecoder();
    const value = decoder.decode(event.target.value);

    if (characteristicUUID === CHAR_PULSES_UUID) {
      setPulses(parseInt(value, 10) || 0);
    } else if (characteristicUUID === CHAR_DISTANCE_UUID) {
      setDistance(parseFloat(value) || 0);
    }
  };

  const connect = useCallback(async () => {
    try {
      setError(null);

      const device = await navigator.bluetooth.requestDevice({
        filters: [{ name: "RoadBook-ESP32" }],
        optionalServices: [SERVICE_UUID],
      });

      device.addEventListener("gattserverdisconnected", () => {
        setConnected(false);
        charsRef.current = {};
      });

      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(SERVICE_UUID);

      const charPulses = await service.getCharacteristic(CHAR_PULSES_UUID);
      const charDistance = await service.getCharacteristic(CHAR_DISTANCE_UUID);
      const charDistanceFactor = await service.getCharacteristic(CHAR_DISTANCE_FACTOR_UUID);
      const charReset = await service.getCharacteristic(CHAR_RESET_UUID);

      // Subscribe to notifications
      await charPulses.startNotifications();
      charPulses.addEventListener("characteristicvaluechanged", handleNotification(CHAR_PULSES_UUID));

      await charDistance.startNotifications();
      charDistance.addEventListener("characteristicvaluechanged", handleNotification(CHAR_DISTANCE_UUID));

      // Read initial distance factor
      const factorValue = await charDistanceFactor.readValue();
      const factorStr = new TextDecoder().decode(factorValue);
      setDistanceFactor(parseFloat(factorStr) || 100);

      charsRef.current = {
        pulses: charPulses,
        distance: charDistance,
        distanceFactor: charDistanceFactor,
        reset: charReset,
      };

      deviceRef.current = device;
      setConnected(true);
    } catch (err) {
      if (err.name !== "NotFoundError") {
        setError(err.message);
      }
    }
  }, []);

  const disconnect = useCallback(() => {
    if (deviceRef.current?.gatt?.connected) {
      deviceRef.current.gatt.disconnect();
    }
    setConnected(false);
    charsRef.current = {};
  }, []);

  const resetPulses = useCallback(async () => {
    const char = charsRef.current.reset;
    if (!char) return;
    const encoder = new TextEncoder();
    await char.writeValue(encoder.encode("1"));
    setPulses(0);
    setDistance(0);
  }, []);

  const updateDistanceFactor = useCallback(async (newFactor) => {
    const char = charsRef.current.distanceFactor;
    if (!char) return;
    const encoder = new TextEncoder();
    await char.writeValue(encoder.encode(String(newFactor)));
    setDistanceFactor(newFactor);
  }, []);

  return {
    connected,
    pulses,
    distance,
    distanceFactor,
    error,
    connect,
    disconnect,
    resetPulses,
    updateDistanceFactor,
  };
}
