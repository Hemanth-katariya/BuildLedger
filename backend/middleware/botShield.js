// backend/middleware/botShield.js
const logger = require('../utils/logger');

/**
 * Express middleware to validate requests against the Web Bot Detection Engine.
 * Fails safe (allows request) if the Bot Detection API is unreachable or fails.
 */
const botShield = async (req, res, next) => {
  // Read config url or default to local deployed instance
  const detectionUrl = process.env.BOT_DETECTION_URL || 'http://127.0.0.1:8000/api/v1/evaluate';

  // Extract mouse telemetry from body and remove it so it doesn't pollute downstream handlers
  const mousePoints = req.body && req.body.mouse_points ? req.body.mouse_points : [];
  if (req.body && req.body.mouse_points) {
    delete req.body.mouse_points;
  }

  // Format request parameters as a standard web server log line
  const ip = req.ip || req.connection.remoteAddress || '127.0.0.1';
  const timestamp = new Date().toISOString();
  const method = req.method;
  const path = req.originalUrl || req.url;
  const userAgent = req.headers['user-agent'] || 'unknown';
  const sessionToken = req.headers['sec-ch-ua-platform'] || 'sess_buildledger';

  const logLine = `${ip} - - [${timestamp}] "${method} ${path} HTTP/1.1" 200 1024 "-" "${sessionToken}" "${userAgent}"`;

  try {
    const response = await fetch(detectionUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        logs: [logLine],
        mouse_points: mousePoints
      }),
      // Set a short 300ms timeout so security check never hangs or delays requests
      signal: AbortSignal.timeout(300)
    });

    if (!response.ok) {
      logger.warn(`Bot Detection API returned non-200: ${response.status}`);
      return next();
    }

    const data = await response.json();
    logger.info({ sessionToken, action: data.action, score: data.prob_hybrid }, 'Bot Detection Shield result');

    if (data.action === 'BLOCK') {
      return res.status(403).json({
        status: 'error',
        message: 'Security alert: Automated or malicious access detected.'
      });
    }

    if (data.action === 'CHALLENGE') {
      return res.status(403).json({
        status: 'challenge',
        message: 'Security challenge: Suspicious activity detected.',
        triggerChallenge: true
      });
    }

    next();
  } catch (err) {
    // Fail safe: log the error but let the user proceed
    logger.error({ err }, 'Bot Detection Shield call failed or timed out. Failing open.');
    next();
  }
};

module.exports = botShield;
