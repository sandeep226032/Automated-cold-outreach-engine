import Bottleneck from 'bottleneck';

/**
 * One Bottleneck limiter per API.
 * Adjust reservoir/minTime according to API limits.
 */

const limiters = {
  ocean: new Bottleneck({
    minTime: 1000,
    maxConcurrent: 1,
  }),

  prospeo: new Bottleneck({
    minTime: 3000, // Increased to 3s to allow "Per Minute" bucket to breathe
    maxConcurrent: 1,
  }),

  eazyreach: new Bottleneck({
    minTime: 2000,
    maxConcurrent: 1,
  }),

  brevo: new Bottleneck({
    minTime: 200,
    maxConcurrent: 5,
  }),
};

export default limiters;