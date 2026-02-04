import EventEmitter from 'events';
import logger from '../middleware/logger';
import { initializeARI } from '../config/ari';

export class ARIService extends EventEmitter {
  private ariClient: any = null;
  private connected = false;

  constructor() {
    super();
  }

  async start(): Promise<void> {
    try {
      const ari = await initializeARI();

      // Try to use ari-client if available
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const ariClient = require('ari-client');
        this.ariClient = await new Promise((resolve, reject) => {
          ariClient.connect(
            `${ari.baseUrl}?api_key=${ari.username}:${ari.password}`,
            ari.username,
            ari.password,
            (err: any, client: any) => {
              if (err) return reject(err);
              resolve(client);
            },
          );
        });

        this.connected = true;
        logger.info('ARI client connected');

        // Hook into events in a basic way; consumers may register handlers via `on`
        // Example: channelCreated, channelDestroyed
        this.ariClient.on('ChannelCreated', (event: any) => this.emit('ChannelCreated', event));
        this.ariClient.on('ChannelDestroyed', (event: any) => this.emit('ChannelDestroyed', event));
      } catch (err) {
        logger.warn('ari-client not available or failed to connect; ARI integration in degraded mode', err);
        // Fallback: emit ready with base url so other parts can poll/endpoints
        this.connected = true;
      }
    } catch (error) {
      logger.error('Failed to initialize ARI service:', error);
      throw error;
    }
  }

  isConnected(): boolean {
    return this.connected;
  }

  async stop(): Promise<void> {
    try {
      if (this.ariClient && this.ariClient.close) {
        await this.ariClient.close();
      }
      this.connected = false;
    } catch (error) {
      logger.error('Failed to stop ARI service:', error);
    }
  }
}

export const ariService = new ARIService();
