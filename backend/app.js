// backend/app.js
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { config } from './config.js';
import { setupSocket } from './socket-manager.js';

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: config.corsOrigin,
    methods: ['GET', 'POST']
  }
});

app.get('/health', (req, res) => res.json({ status: 'ok', time: Date.now() }));

app.get('/rooms', (req, res) => {
  // Optional REST endpoint for initial load
  res.json([]); // socket preferred
});

setupSocket(io);

server.listen(config.port, () => {
  console.log(`CARDORA backend running on port ${config.port}`);
});

export { app, server, io };