// api/safe-wrapper.js
/**
 * Safe serverless wrapper for Vercel Serverless functions.
 * Place this file under `api/` to get a robust example handler that logs errors
 * and returns safe error responses. Replace the inner logic with your
 * original handler code.
 */

module.exports = async (req, res) => {
  try {
    // Simple health check: GET /api/safe-wrapper will return OK
    if (req.method === 'GET') {
      const q = req.query || {};
      return res.status(200).json({ ok: true, path: req.url, query: q });
    }

    // For other methods, echo a safe response (do not process untrusted input here)
    const body = req.body || null;
    return res.status(200).json({ ok: true, method: req.method, body });

  } catch (err) {
    // Log full error server-side for debugging
    console.error('safe-wrapper: Unhandled error in function:', err && (err.stack || err.message || err));

    // Return a generic error message to clients (do not expose internals)
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
