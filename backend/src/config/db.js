import mongoose from 'mongoose';
import '../models/index.js';
import { env } from './env.js';

const RETRY_DELAY_MS = 5000;
const SERVER_SELECTION_TIMEOUT_MS = 30000;

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let retryTimer = null;
let keepAliveTimer = null;
let isShuttingDown = false;
let isConnected = false;

mongoose.connection.on('connected', () => {
  isConnected = true;
  console.log(`MongoDB connected (database: ${mongoose.connection.name})`);
  startMongoKeepAlive();
});

mongoose.connection.on('disconnected', () => {
  if (isConnected && !isShuttingDown) console.warn('MongoDB disconnected. Waiting for it to come back...');
  isConnected = false;
});

function startMongoKeepAlive() {
  if (keepAliveTimer) return;
  // Ping MongoDB admin command every 4 minutes to keep socket connections hot & prevent Atlas M0 from closing idle connections
  keepAliveTimer = setInterval(async () => {
    try {
      if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
        await mongoose.connection.db.admin().ping();
      }
    } catch (err) {
      console.warn('[DB KeepAlive] Ping failed:', err.message);
    }
  }, 4 * 60 * 1000);
  keepAliveTimer.unref();
}

/** Connects once with the app's settings and waits until all indexes exist. */
export async function openDatabaseConnection(options = {}) {
  await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
    socketTimeoutMS: 45000,
    connectTimeoutMS: 30000,
    maxPoolSize: 10,
    minPoolSize: 1,
    heartbeatFrequencyMS: 10000,
    ...(env.MONGODB_DB_NAME ? { dbName: env.MONGODB_DB_NAME } : {}),
    ...options,
  });
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

/**
 * Connects to MongoDB and keeps retrying until it succeeds.
 *
 * The API stays up in the meantime so /api/health can report the problem. Once
 * a first connection has succeeded, the MongoDB driver handles reconnects itself.
 */
export async function connectDatabase() {
  try {
    await openDatabaseConnection();
  } catch (error) {
    if (isShuttingDown) return;
    console.error(
      `Could not connect to MongoDB (${error.message}). ` +
      `Check MONGODB_URI in backend/.env. For more detail, run: npm run db:check. ` +
      `Retrying in ${RETRY_DELAY_MS / 1000} seconds...`,
    );
    retryTimer = setTimeout(connectDatabase, RETRY_DELAY_MS);
  }
}

/** Waits up to timeoutMs for the database connection if it is currently in 'connecting' state. */
export function waitForDatabaseConnection(timeoutMs = 10000) {
  if (mongoose.connection.readyState === 1) return Promise.resolve(true);

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      cleanup();
      resolve(mongoose.connection.readyState === 1);
    }, timeoutMs);

    function onConnected() {
      cleanup();
      resolve(true);
    }

    function onError() {
      cleanup();
      resolve(false);
    }

    function cleanup() {
      clearTimeout(timer);
      mongoose.connection.removeListener('connected', onConnected);
      mongoose.connection.removeListener('error', onError);
    }

    mongoose.connection.once('connected', onConnected);
    mongoose.connection.once('error', onError);
  });
}

export async function disconnectDatabase() {
  isShuttingDown = true;
  clearTimeout(retryTimer);
  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }
  await mongoose.disconnect();
}

export function getDatabaseStatus() {
  return READY_STATE_LABELS[mongoose.connection.readyState] ?? 'disconnected';
}
