const Redis = require('ioredis');

const redisClient = new Redis({
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  retryStrategy: (times) => {
    // Retry up to 3 times, then stop
    if (times > 3) return null;
    return Math.min(times * 100, 3000);
  },
  enableOfflineQueue: false,
  lazyConnect: false,
});

redisClient.on('connect', () => {
  console.log('Connected to Redis');
});

redisClient.on('error', (err) => {
  // Don't crash the server if Redis is unavailable
  if (err.code !== 'ECONNREFUSED') {
    console.error('Redis error:', err.message);
  }
});

module.exports = redisClient;
