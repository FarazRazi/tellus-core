import { Request, Response, NextFunction } from 'express';
import { authService, AuthJWTPayload } from '../services/authService';
import logger from './logger';

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: string;
  };
}

/**
 * Verify JWT access token and attach user to request
 */
export const authMiddleware = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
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

    // Check if token is blacklisted
    const isBlacklisted = await authService.isTokenBlacklisted(token);
    if (isBlacklisted) {
      res.status(401).json({
        success: false,
        error: 'Token has been revoked',
      });
      return;
    }

    // Verify token
    const payload = authService.verifyAccessToken(token);

    req.user = {
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
    };

    logger.info(`User authenticated: ${payload.email}`);
    next();
  } catch (error: any) {
    logger.error('Authentication failed:', error);
    res.status(401).json({
      success: false,
      error: error.message || 'Authentication failed',
    });
  }
};

/**
 * Verify user is admin
 */
export const requireAdmin = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({
      success: false,
      error: 'Admin role required',
    });
    return;
  }

  next();
};

/**
 * Verify user owns the resource
 */
export const requireOwner = (paramName: string = 'userId') => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const resourceUserId = req.params[paramName];

    if (!req.user || req.user.userId !== resourceUserId) {
      if (req.user?.role !== 'admin') {
        res.status(403).json({
          success: false,
          error: 'Access denied: you can only access your own resources',
        });
        return;
      }
    }

    next();
  };
};

/**
 * Optional auth - attach user if token provided, but don't fail if missing
 */
export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);

      // Check if token is blacklisted
      const isBlacklisted = await authService.isTokenBlacklisted(token);
      if (!isBlacklisted) {
        try {
          const payload = authService.verifyAccessToken(token);
          req.user = {
            userId: payload.userId,
            email: payload.email,
            role: payload.role,
          };
        } catch (error) {
          // Silently ignore token errors for optional auth
          logger.debug('Optional auth token verification failed (non-critical)');
        }
      }
    }

    next();
  } catch (error) {
    // Always proceed for optional auth
    next();
  }
};
