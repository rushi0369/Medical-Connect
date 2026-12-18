import http from 'node:http';
import https from 'node:https';

let keepAliveTimer = null;

/**
 * Automatically pings the server's public endpoint periodically
 * to prevent free-tier hosting (like Render) from sleeping after 15 minutes of inactivity.
 */
export function startKeepAliveService() {
  if (keepAliveTimer) return;

  const externalUrl =
    process.env.RENDER_EXTERNAL_URL ||
    (process.env.NODE_ENV === 'production' ? 'https://medical-connect-pp2v.onrender.com' : null);

  if (!externalUrl) {
    return;
  }

  const pingUrl = `${externalUrl.replace(/\/$/, '')}/api/health`;
  const intervalMs = 9 * 60 * 1000; // 9 minutes (Render sleeps at 15 minutes)

  console.log(`Keep-alive service active: pinging ${pingUrl} every 9 minutes`);

  keepAliveTimer = setInterval(() => {
    try {
      const client = pingUrl.startsWith('https:') ? https : http;
      const req = client.get(pingUrl, (res) => {
        res.resume();
      });

      req.on('error', (err) => {
        console.warn(`[KeepAlive] Ping failed: ${err.message}`);
      });

      req.setTimeout(15000, () => {
        req.destroy();
      });
    } catch (err) {
      console.warn(`[KeepAlive] Error dispatching ping: ${err.message}`);
    }
  }, intervalMs);

  keepAliveTimer.unref();
}

export function stopKeepAliveService() {
  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }
}
