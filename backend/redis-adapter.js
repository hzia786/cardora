// backend/redis-adapter.js - Optional Redis support for multi-instance scaling
// Set REDIS_URL environment variable to enable.
// Falls back to in-memory Maps when Redis is not configured.

let redisClient = null;
let useRedis = false;

export async function initRedis() {
  const url = process.env.REDIS_URL;
  if (!url) {
    console.log('Redis not configured — using in-memory storage');
    return false;
  }
  try {
    // Dynamic import so redis is optional dependency
    const { createClient } = await import('redis');
    redisClient = createClient({ url });
    redisClient.on('error', (err) => console.error('Redis error', err));
    await redisClient.connect();
    useRedis = true;
    console.log('Redis connected for multi-instance support');
    return true;
  } catch (e) {
    console.warn('Redis unavailable, falling back to memory:', e.message);
    return false;
  }
}

export function isRedisEnabled() {
  return useRedis;
}

// Example helpers (rooms/guests can be extended to use these)
export async function redisGet(key) {
  if (!useRedis) return null;
  const val = await redisClient.get(key);
  return val ? JSON.parse(val) : null;
}

export async function redisSet(key, value, ttlSec = 3600) {
  if (!useRedis) return;
  await redisClient.set(key, JSON.stringify(value), { EX: ttlSec });
}

export async function redisDel(key) {
  if (!useRedis) return;
  await redisClient.del(key);
}