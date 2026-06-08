import logger from './logger.js';

/**
 * Retries an async function with exponential backoff.
 *
 * @param {Function} fn
 * @param {Object} opts
 * @returns {Promise<any>}
 */
async function withRetry(fn, opts = {}) {
  const {
    retries = 3,
    baseDelayMs = 1000,
    maxDelayMs = 30000,
    label = 'operation',

    shouldRetry = (err) => {
      const status = err?.response?.status;

      // Don't retry client errors
      // except rate limiting (429)

      if (
        status &&
        status >= 400 &&
        status < 500 &&
        status !== 429
      ) {
        return false;
      }

      return true;
    },
  } = opts;

  let lastErr;

  for (
    let attempt = 1;
    attempt <= retries;
    attempt++
  ) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;

      if (
        !shouldRetry(err) ||
        attempt === retries
      ) {
        throw err;
      }

      const delay = Math.min(
        baseDelayMs * 2 ** (attempt - 1),
        maxDelayMs
      );

      logger.warn(
        `[retry] ${label} — attempt ${attempt}/${retries} failed. Retrying in ${delay}ms...`
      );

      await sleep(delay);
    }
  }

  throw lastErr;
}

const sleep = (ms) =>
  new Promise((resolve) =>
    setTimeout(resolve, ms)
  );

export {
  withRetry,
  sleep,
};