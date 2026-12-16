// backend/config.js
export const config = {
  port: parseInt(process.env.PORT, 10) || 3000,
  corsOrigin: process.env.CORS_ORIGIN || '*',
  redisUrl: process.env.REDIS_URL || null,
  roomInactivityTimeout: 30 * 60 * 1000, // 30 minutes
  maxRoomsPerGuest: 5,
  maxPlayersPerRoom: 4,
  minPlayersToStart: 2,
  // Production flags
  isProduction: process.env.NODE_ENV === 'production'
};