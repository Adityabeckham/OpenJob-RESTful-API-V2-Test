const redis = require('../config/redis');

const CacheManager = {
  TTL: 3600, // 1 hour in seconds

  async get(key) {
    try {
      const data = await redis.get(key);
      if (!data) return null;
      return JSON.parse(data);
    } catch {
      return null;
    }
  },

  async set(key, value, ttl = this.TTL) {
    try {
      await redis.setex(key, ttl, JSON.stringify(value));
    } catch {
      // silently fail, cache is optional
    }
  },

  async del(...keys) {
    try {
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch {
      // silently fail
    }
  },

  // Delete all keys matching a pattern using SCAN (safe for production)
  async delByPattern(pattern) {
    try {
      let cursor = '0';
      do {
        const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
        cursor = nextCursor;
        if (keys.length > 0) {
          await redis.del(...keys);
        }
      } while (cursor !== '0');
    } catch {
      // silently fail
    }
  },
};

module.exports = CacheManager;
