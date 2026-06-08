// frontend/src/socket.js
import { io } from "socket.io-client";

const SERVER = "http://localhost:5000";
let socket = null;

function createSocket(token) {
  const newSocket = io(SERVER, {
    transports: ["websocket"],
    auth: { token },
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });

  // 🔥 FIX: RESEND TOKEN ON RECONNECT
  newSocket.on("connect_error", (err) => {
    console.warn("Socket connect_error:", err.message);

    const freshToken = localStorage.getItem("token");

    // **THIS IS THE MUST-HAVE FIX**
    newSocket.auth = { token: freshToken };
    newSocket.connect();
  });

  newSocket.on("disconnect", (reason) => {
    console.log("Socket disconnected:", reason);
  });

  return newSocket;
}

export function getSocket() {
  const token = localStorage.getItem("token");

  // If no socket OR token changed → recreate
  if (!socket || socket.auth?.token !== token) {
    if (socket) socket.disconnect();
    socket = createSocket(token);
  }

  return socket;
}

export function reconnectSocket() {
  if (socket) socket.disconnect();

  const token = localStorage.getItem("token");
  socket = createSocket(token);

  return socket;
}
