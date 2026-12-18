import { getDatabaseStatus, waitForDatabaseConnection } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

/** Answers with a clear message when the database is down, or waits briefly if it's currently connecting. */
export async function requireDatabase(_req, _res, next) {
  const status = getDatabaseStatus();

  if (status === 'connected') {
    return next();
  }

  // If the database is currently connecting (e.g. during wake-up or transient reconnect),
  // wait up to 10 seconds rather than immediately rejecting with 503.
  if (status === 'connecting') {
    const isNowConnected = await waitForDatabaseConnection(10000);
    if (isNowConnected) {
      return next();
    }
  }

  return next(
    new AppError(
      503,
      'DATABASE_UNAVAILABLE',
      'We cannot reach the database right now. Please try again in a moment.',
    ),
  );
}
