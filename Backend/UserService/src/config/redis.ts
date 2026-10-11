import "dotenv/config";
import { createClient } from "redis";

console.log("Redis URL configured:", Boolean(process.env.REDIS_URL));

const redisClient = createClient({
  url: process.env.REDIS_URL as string,
  socket: {
    connectTimeout: 10000,
    reconnectStrategy: (retries) => {
      if (retries > 5) {
        return new Error("Redis reconnect limit reached");
      }

      return Math.min(retries * 500, 3000);
    },
  },
});

export const connectRedis = async () => {
  try {
    await redisClient.connect();
    console.log("Redis connected successfully");
  } catch (error) {
    console.error("Error connecting to Redis:", error);
    process.exit(1);
  }
};

export default redisClient;
