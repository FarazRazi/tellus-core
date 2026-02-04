import jwt, { JwtPayload } from 'jsonwebtoken';
import { jwtConfig } from '../config/jwt';
import { getRedis } from '../config/redis';
import logger from '../middleware/logger';

export interface AuthJWTPayload extends JwtPayload {
  userId: string;
  email: string;
  role: string;
  type: 'access' | 'refresh';
}

export class AuthService {
  /**
   * Generate access token
   */
  generateAccessToken(payload: Omit<AuthJWTPayload, 'type' | 'exp' | 'iat'>): string {
    try {
      const tokenPayload = { ...payload, type: 'access' as const };
      const token = jwt.sign(
        tokenPayload,
        jwtConfig.accessTokenSecret,
        { expiresIn: jwtConfig.accessTokenExpire } as any
      );
      return token;
    } catch (error) {
      logger.error('Failed to generate access token:', error);
      throw error;
    }
  }

  /**
   * Generate refresh token
   */
  generateRefreshToken(payload: Omit<AuthJWTPayload, 'type' | 'exp' | 'iat'>): string {
    try {
      const tokenPayload = { ...payload, type: 'refresh' as const };
      const token = jwt.sign(
        tokenPayload,
        jwtConfig.refreshTokenSecret,
        { expiresIn: jwtConfig.refreshTokenExpire } as any
      );
      return token;
    } catch (error) {
      logger.error('Failed to generate refresh token:', error);
      throw error;
    }
  }

  /**
   * Verify access token
   */
  verifyAccessToken(token: string): AuthJWTPayload {
    try {
      const payload = jwt.verify(token, jwtConfig.accessTokenSecret) as AuthJWTPayload;
      if (payload.type !== 'access') {
        throw new Error('Invalid token type');
      }
      return payload;
    } catch (error) {
      logger.error('Failed to verify access token:', error);
      throw error;
    }
  }

  /**
   * Verify refresh token
   */
  verifyRefreshToken(token: string): AuthJWTPayload {
    try {
      const payload = jwt.verify(token, jwtConfig.refreshTokenSecret) as AuthJWTPayload;
      if (payload.type !== 'refresh') {
        throw new Error('Invalid token type');
      }
      return payload;
    } catch (error) {
      logger.error('Failed to verify refresh token:', error);
      throw error;
    }
  }

  /**
   * Decode token without verification (for inspection)
   */
  decodeToken(token: string): AuthJWTPayload | null {
    try {
      return jwt.decode(token) as AuthJWTPayload | null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Add token to blacklist (for logout)
   */
  async blacklistToken(token: string): Promise<void> {
    try {
      const redis = getRedis();
      const payload = this.decodeToken(token);

      if (!payload || !payload.exp) {
        throw new Error('Invalid token');
      }

      // Calculate TTL in seconds
      const ttl = Math.floor(payload.exp - Date.now() / 1000);

      if (ttl > 0) {
        await redis.setEx(`blacklist:${token}`, ttl, '1');
        logger.info(`Token blacklisted: ${payload.userId}`);
      }
    } catch (error) {
      logger.error('Failed to blacklist token:', error);
      throw error;
    }
  }

  /**
   * Check if token is blacklisted
   */
  async isTokenBlacklisted(token: string): Promise<boolean> {
    try {
      const redis = getRedis();
      const result = await redis.exists(`blacklist:${token}`);
      return result === 1;
    } catch (error) {
      logger.error('Failed to check token blacklist:', error);
      return false;
    }
  }
}

export const authService = new AuthService();
