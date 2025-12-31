import Redis from "ioredis";

const globalForRedis = global as unknown as {
  redis: Redis | undefined;
}

function createRedisClient(): Redis {
  const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
  const client = new Redis(redisUrl, {
    maxRetriesPerRequest: 5,
    retryStrategy(times) {
      const delay = Math.min(times * 50, 2000);
      return delay;
    },
    reconnectOnError(err) {
      const targetError = "READONLY";
      if (err.message.includes(targetError)) {
        return true
      }
      return false;
    },
  });

  client.on("error", (err) => {
    console.error("Redis Client Error", err);
  });

  client.on("connect", () => {
    console.log("Redis client connected");
  });

  client.on("ready", () => {
    console.log("Redis client ready");
  });

  return client;
}

export const redis = globalForRedis.redis ?? createRedisClient();

if (process.env.NODE_ENV !== "production") {
  globalForRedis.redis = redis;
}

export default redis;
