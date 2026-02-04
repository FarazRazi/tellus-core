import { Router, Request, Response } from 'express';
import Joi from 'joi';
import { userService } from '../services/userService';
import { authService } from '../services/authService';
import { validateRequest, ValidatedRequest } from '../middleware/validation';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth';
import logger from '../middleware/logger';

export const authRoutes = Router();

// Validation schemas
const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required(),
});

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: User registration
 *     description: Register a new user with email and password
 *     tags:
 *       - Authentication
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: user@example.com
 *               password:
 *                 type: string
 *                 minLength: 8
 *                 example: SecurePassword123
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       format: uuid
 *                     email:
 *                       type: string
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *       400:
 *         description: Validation error or user already exists
 *       500:
 *         description: Internal server error
 */
authRoutes.post(
  '/register',
  validateRequest(registerSchema),
  async (req: ValidatedRequest, res: Response): Promise<void> => {
    try {
      const { email, password } = req.validatedData as { email: string; password: string };

      const user = await userService.createUser({ email, password });

      res.status(201).json({
        success: true,
        data: {
          id: user.id,
          email: user.email,
          createdAt: user.createdAt,
        },
      });
    } catch (error: any) {
      logger.error('Failed to register user:', error);
      const statusCode = error.message.includes('already exists') ? 400 : 500;
      res.status(statusCode).json({
        success: false,
        error: error.message || 'Failed to register user',
      });
    }
  }
);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: User login
 *     description: Authenticate user with email and password, returns access and refresh tokens
 *     tags:
 *       - Authentication
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: user@example.com
 *               password:
 *                 type: string
 *                 example: SecurePassword123
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     accessToken:
 *                       type: string
 *                       description: JWT access token (expires in 15 minutes)
 *                     refreshToken:
 *                       type: string
 *                       description: Refresh token (expires in 7 days)
 *                     user:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           format: uuid
 *                         email:
 *                           type: string
 *                         role:
 *                           type: string
 *       401:
 *         description: Invalid email or password
 *       500:
 *         description: Internal server error
 */
authRoutes.post(
  '/login',
  validateRequest(loginSchema),
  async (req: ValidatedRequest, res: Response): Promise<void> => {
    try {
      const { email, password } = req.validatedData as { email: string; password: string };

      // Check if user exists
      const user = await userService.getUserByEmail(email);
      if (!user) {
        logger.warn(`Login failed: user not found - ${email}`);
        res.status(401).json({
          success: false,
          error: 'Invalid email or password',
        });
        return;
      }

      // Verify password
      const isValidPassword = await userService.verifyPassword(user.id, password);
      if (!isValidPassword) {
        logger.warn(`Login failed: invalid password - ${email}`);
        res.status(401).json({
          success: false,
          error: 'Invalid email or password',
        });
        return;
      }

      // Generate tokens
      const accessToken = authService.generateAccessToken({
        userId: user.id,
        email: user.email,
        role: user.role || 'user',
      });

      const refreshToken = authService.generateRefreshToken({
        userId: user.id,
        email: user.email,
        role: user.role || 'user',
      });

      logger.info(`User logged in: ${email}`);

      res.json({
        success: true,
        data: {
          accessToken,
          refreshToken,
          user: {
            id: user.id,
            email: user.email,
            role: user.role || 'user',
          },
        },
      });
    } catch (error: any) {
      logger.error('Login failed:', error);
      res.status(500).json({
        success: false,
        error: 'Login failed',
      });
    }
  }
);

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     description: Get a new access token using a valid refresh token
 *     tags:
 *       - Authentication
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 description: Valid refresh token from login
 *     responses:
 *       200:
 *         description: Token refreshed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     accessToken:
 *                       type: string
 *       401:
 *         description: Invalid or expired refresh token
 *       500:
 *         description: Internal server error
 */
authRoutes.post(
  '/refresh',
  validateRequest(refreshTokenSchema),
  async (req: ValidatedRequest, res: Response): Promise<void> => {
    try {
      const { refreshToken } = req.validatedData as { refreshToken: string };

      // Check if token is blacklisted
      const isBlacklisted = await authService.isTokenBlacklisted(refreshToken);
      if (isBlacklisted) {
        res.status(401).json({
          success: false,
          error: 'Refresh token has been revoked',
        });
        return;
      }

      // Verify refresh token
      const payload = authService.verifyRefreshToken(refreshToken);

      // Get fresh user data
      const user = await userService.getUserById(payload.userId);
      if (!user) {
        res.status(401).json({
          success: false,
          error: 'User not found',
        });
        return;
      }

      // Generate new access token
      const newAccessToken = authService.generateAccessToken({
        userId: payload.userId,
        email: payload.email,
        role: payload.role,
      });

      logger.info(`Token refreshed for user: ${payload.email}`);

      res.json({
        success: true,
        data: {
          accessToken: newAccessToken,
        },
      });
    } catch (error: any) {
      logger.error('Token refresh failed:', error);
      res.status(401).json({
        success: false,
        error: 'Invalid or expired refresh token',
      });
    }
  }
);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: User logout
 *     description: Invalidate current access token by adding to blacklist
 *     tags:
 *       - Authentication
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       401:
 *         description: Missing or invalid token
 *       500:
 *         description: Internal server error
 */
authRoutes.post('/logout', authMiddleware, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        error: 'Missing or invalid authorization header',
      });
      return;
    }

    const token = authHeader.substring(7);

    // Blacklist the token
    await authService.blacklistToken(token);

    logger.info(`User logged out: ${req.user?.email}`);

    res.json({
      success: true,
      message: 'Logout successful',
    });
  } catch (error: any) {
    logger.error('Logout failed:', error);
    res.status(500).json({
      success: false,
      error: 'Logout failed',
    });
  }
});

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current user profile
 *     description: Retrieve information about the authenticated user
 *     tags:
 *       - Authentication
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     email:
 *                       type: string
 *                     role:
 *                       type: string
 *       401:
 *         description: Missing or invalid token
 */
authRoutes.get('/me', authMiddleware, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = await userService.getUserById(req.user!.userId);

    if (!user) {
      res.status(404).json({
        success: false,
        error: 'User not found',
      });
      return;
    }

    res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        role: user.role || 'user',
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (error: any) {
    logger.error('Failed to fetch user profile:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user profile',
    });
  }
});
