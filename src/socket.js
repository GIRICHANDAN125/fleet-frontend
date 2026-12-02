import { io } from "socket.io-client";

const SOCKET_URL = (
  import.meta.env.VITE_SOCKET_URL ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:5001"
).replace(/\/+$/, "");

export function createTrackingSocket() {
  return io(SOCKET_URL, {
    transports: ["websocket", "polling"],
    reconnectionAttempts: 5,
    autoConnect: true,
  });
}
