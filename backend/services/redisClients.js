const Redis = require('ioredis');

const redisGeo = new Redis({
  host: process.env.REDIS_GEO_HOST || 'localhost',
  port: parseInt(process.env.REDIS_GEO_PORT) || 6379,
  lazyConnect: true,
  retryStrategy: (times) => Math.min(times * 200, 5000),
});

const redisPop = new Redis({
  host: process.env.REDIS_POP_HOST || 'localhost',
  port: parseInt(process.env.REDIS_POP_PORT) || 6380,
  lazyConnect: true,
  retryStrategy: (times) => Math.min(times * 200, 5000),
});

redisGeo.on('error', (err) => console.error('Redis GEO error:', err.message));
redisPop.on('error', (err) => console.error('Redis POP error:', err.message));

module.exports = { redisGeo, redisPop };
