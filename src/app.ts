import cors from 'cors';
import 'dotenv/config';
import express, { Express } from 'express';
import { Model } from 'objection';
import swaggerjsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
// import helmet from 'helmet'; -- issues with swagger-ui, revisit later
import rateLimit from 'express-rate-limit';

import { closeAMQP, initializeAMQP, setAMQPInstances } from './config/amqp';
import { initializeARI, setARIInstance } from './config/ari';
import { closeDatabase, initializeDatabase } from './config/database';
import { closeRedis, initializeRedis, setRedisInstance } from './config/redis';

import { authMiddleware } from './middleware/auth';
import { errorHandler, requestLogger } from './middleware/errorHandler';
import logger from './middleware/logger';

import { swaggerOptions } from './config/swagger';
import { asteriskRoutes } from './routes/asterisk';
import { authRoutes } from './routes/auth';
import { callRoutes } from './routes/calls';
import { healthRoutes } from './routes/health';
import { userRoutes } from './routes/users';

const app: Express = express();
const PORT = process.env.APP_PORT || 3000;

// ============================================================================
// MIDDLEWARE SETUP
// ============================================================================

// app.use(helmet()); -- issues with swagger-ui, revisit later
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// Rate limiting for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: 'Too many login attempts, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
});

const generalLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // limit each IP to 100 requests per minute
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/refresh', authLimiter);
app.use(generalLimiter);

// ============================================================================
// DATABASE INITIALIZATION
// ============================================================================

// Initialize the database and bind models to Knex
const db = initializeDatabase();
Model.knex(db);

logger.info('Database initialized');

// ============================================================================
// SERVICE INITIALIZATION (Async)
// ============================================================================

let isServicesReady = false;

const initializeServices = async (): Promise<void> => {
  try {
    // Initialize Redis
    const redis = await initializeRedis();
    setRedisInstance(redis);

    // Initialize RabbitMQ
    const { connection: amqpConn, channel: amqpChan } = await initializeAMQP();
    setAMQPInstances(amqpConn, amqpChan);

    // Initialize Asterisk ARI
    const ari = await initializeARI();
    setARIInstance(ari);

    isServicesReady = true;
    logger.info('✓ All services initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize services:', error);
    // Don't exit here; allow server to start in degraded mode
    // Health checks will report service status
  }
};

// ============================================================================
// API ROUTES
// ============================================================================

// Public endpoints (no auth required)
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);

// Protected endpoints (auth required)
app.use('/api/users', authMiddleware, userRoutes);
app.use('/api/calls', authMiddleware, callRoutes);
app.use('/api/asterisk', authMiddleware, asteriskRoutes);

// Default route
app.get('/', (req, res) => {
  res.json({
    name: 'Tellus Core API',
    version: '0.0.0',
    status: isServicesReady ? 'ready' : 'initializing',
  });
});

// ============================================================================
// ERROR HANDLING
// ============================================================================

app.use(errorHandler);

// ===========================================================================
// SWAGGER SETUP
// ============================================================================
const swaggerDocs = swaggerjsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// ============================================================================
// GRACEFUL SHUTDOWN
// ============================================================================

const gracefulShutdown = async (signal: string): Promise<void> => {
  logger.info(`${signal} signal received: closing HTTP server`);

  try {
    await closeRedis();
    logger.info('✓ Redis connection closed');

    await closeAMQP();
    logger.info('✓ RabbitMQ connection closed');

    await closeDatabase();
    logger.info('✓ Database connection closed');

    logger.info('✓ All services shut down gracefully');
    process.exit(0);
  } catch (error) {
    logger.error('Error during graceful shutdown:', error);
    process.exit(1);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// ============================================================================
// START SERVER
// ============================================================================

const startServer = async (): Promise<void> => {
  try {
    // Start async service initialization
    initializeServices().catch((error) => {
      logger.error('Services initialization failed:', error);
    });

    // Start HTTP server
    app.listen(PORT, () => {
      logger.info(`✓ Server running on port ${PORT}`);
      logger.info(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
