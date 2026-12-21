import http from 'node:http';
import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { startKeepAliveService, stopKeepAliveService } from './services/keepAlive.service.js';
import { startRefillScheduler, stopRefillScheduler } from './services/refillScheduler.service.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;

// A plain HTTP server, because Socket.IO attaches to this same server in Phase 7.
const server = http.createServer(app);

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `Port ${env.PORT} is already in use, so the backend cannot start. ` +
        `Close the other program using it, or change PORT in backend/.env.`,
    );
  } else {
    console.error(error);
  }
  process.exit(1);
});

server.listen(env.PORT, () => {
  console.log(`CK Medical API listening on http://localhost:${env.PORT}/api (${env.NODE_ENV})`);
  startKeepAliveService();
  startRefillScheduler();
});

connectDatabase();

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down...`);
  setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();

  stopKeepAliveService();
  stopRefillScheduler();
  server.close();
  server.closeIdleConnections();
  await disconnectDatabase();
  process.exit(0);
}

process.on('uncaughtException', (err) => {
  console.error('[Process] Uncaught exception:', err);
});

process.on('unhandledRejection', (reason) => {
  console.error('[Process] Unhandled rejection:', reason);
});

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
