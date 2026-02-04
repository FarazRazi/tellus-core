import { Router, Request, Response } from 'express';
import { getDatabase } from '../config/database';
import { getRedis } from '../config/redis';
import { getAMQPChannel } from '../config/amqp';
import { getARI } from '../config/ari';
import logger from '../middleware/logger';

export const healthRoutes = Router();

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  services: {
    database: { status: string; latency?: number };
    redis: { status: string; latency?: number };
    rabbitmq: { status: string };
    asterisk: { status: string };
  };
}

/**
   * @swagger
   * /api/health:
   *   get:
   *     summary: Health check endpoint
   *     description: Returns the health status of all connected services
   *     tags:
   *       - Health
   *     security: []
   *     responses:
   *       200:
   *         description: Services are healthy
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/HealthStatus'
   *       503:
   *         description: One or more services are degraded
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/HealthStatus'
    */
healthRoutes.get('/', async (req: Request, res: Response): Promise<void> => {
  const healthStatus: HealthStatus = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      database: { status: 'unknown' },
      redis: { status: 'unknown' },
      rabbitmq: { status: 'unknown' },
      asterisk: { status: 'unknown' },
    },
  };

  // Check Database
  try {
    const start = Date.now();
    const db = getDatabase();
    await db.raw('SELECT 1');
    healthStatus.services.database = {
      status: 'healthy',
      latency: Date.now() - start,
    };
  } catch (error) {
    healthStatus.services.database = { status: 'unhealthy' };
    healthStatus.status = 'degraded';
    logger.error('Database health check failed:', error);
  }

  // Check Redis
  try {
    const start = Date.now();
    const redis = getRedis();
    await redis.ping();
    healthStatus.services.redis = {
      status: 'healthy',
      latency: Date.now() - start,
    };
  } catch (error) {
    healthStatus.services.redis = { status: 'unhealthy' };
    healthStatus.status = 'degraded';
    logger.error('Redis health check failed:', error);
  }

  // Check RabbitMQ
  try {
    const channel = getAMQPChannel();
    if (channel) {
      healthStatus.services.rabbitmq = { status: 'healthy' };
    }
  } catch (error) {
    healthStatus.services.rabbitmq = { status: 'unhealthy' };
    healthStatus.status = 'degraded';
    logger.error('RabbitMQ health check failed:', error);
  }

  // Check Asterisk ARI
  try {
    const ari = getARI();
    if (ari) {
      healthStatus.services.asterisk = { status: 'healthy' };
    }
  } catch (error) {
    healthStatus.services.asterisk = { status: 'unhealthy' };
    healthStatus.status = 'degraded';
    logger.error('Asterisk ARI health check failed:', error);
  }

  const statusCode = healthStatus.status === 'healthy' ? 200 : 503;
  res.status(statusCode).json(healthStatus);
});
