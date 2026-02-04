import { createClient, RedisClientType, RedisClientOptions } from 'redis';

export interface RedisConfig {
    host: string;
    port: number;
    db: number;
}

const getRedisConfig = (): RedisConfig => {
    return {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
        db: parseInt(process.env.REDIS_DB || '0', 10),
    };
};

export const initializeRedis = async (): Promise<RedisClientType> => {
    const config = getRedisConfig();

    const client = createClient({
        socket: {
            host: config.host,
            port: config.port,
        },
        database: config.db,
    } as RedisClientOptions) as unknown as RedisClientType;

    client.on('error', (err: Error) => {
        console.error('Redis Client Error', err);
    });

    await client.connect();
    console.log('✓ Redis connected');

    return client;
};

let redisInstance: RedisClientType | null = null;

export const getRedis = (): RedisClientType => {
    if (!redisInstance) {
        throw new Error('Redis not initialized. Call initializeRedis first.');
    }
    return redisInstance;
};

export const setRedisInstance = (instance: RedisClientType): void => {
    redisInstance = instance;
};

export const closeRedis = async (): Promise<void> => {
    if (redisInstance) {
        await redisInstance.quit();
        redisInstance = null;
    }
};
