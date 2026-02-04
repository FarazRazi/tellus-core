import { getRedis } from '../config/redis';
import { getARI } from '../config/ari';
import logger from '../middleware/logger';

export class AsteriskService {
  async initializeStasisApp(): Promise<void> {
    const ari = getARI();
    const redis = getRedis();

    try {
      // Store ARI configuration in Redis for reference
      await redis.set('ari:config', JSON.stringify(ari));
      logger.info('Asterisk Stasis application initialized');
    } catch (error) {
      logger.error('Failed to initialize Asterisk Stasis app:', error);
      throw error;
    }
  }

  async handleChannelEvent(channelId: string, event: string, data: Record<string, unknown>): Promise<void> {
    const redis = getRedis();

    try {
      // Store channel event in Redis for tracking
      await redis.hSet(`channel:${channelId}`, {
        lastEvent: event,
        lastEventData: JSON.stringify(data),
        timestamp: new Date().toISOString(),
      });

      logger.info(`Channel event: ${event}`, { channelId, data });
    } catch (error) {
      logger.error('Failed to handle channel event:', error);
    }
  }

  async handleBridgeEvent(bridgeId: string, event: string, data: Record<string, unknown>): Promise<void> {
    const redis = getRedis();

    try {
      // Store bridge event in Redis for tracking
      await redis.hSet(`bridge:${bridgeId}`, {
        lastEvent: event,
        lastEventData: JSON.stringify(data),
        timestamp: new Date().toISOString(),
      });

      logger.info(`Bridge event: ${event}`, { bridgeId, data });
    } catch (error) {
      logger.error('Failed to handle bridge event:', error);
    }
  }
}

export const asteriskService = new AsteriskService();
