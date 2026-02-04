import amqp from 'amqplib';
import logger from '../middleware/logger';
import { getAMQPChannel, initializeAMQP, setAMQPInstances } from '../config/amqp';

export class AmqpService {
  private connection: amqp.Connection | null = null;
  private channel: amqp.Channel | null = null;

  async start(): Promise<void> {
    try {
      const { connection, channel } = await initializeAMQP();
      this.connection = connection;
      this.channel = channel;
      setAMQPInstances(connection, channel);
      logger.info('AmqpService started');
    } catch (error) {
      logger.error('Failed to start AmqpService:', error);
      throw error;
    }
  }

  async publish(queue: string, message: unknown): Promise<void> {
    if (!this.channel) throw new Error('AMQP channel not initialized');
    const payload = Buffer.from(JSON.stringify(message));
    await this.channel.assertQueue(queue, { durable: true });
    this.channel.sendToQueue(queue, payload, { persistent: true });
  }

  async consume(queue: string, handler: (msg: any) => Promise<void>): Promise<void> {
    if (!this.channel) throw new Error('AMQP channel not initialized');

    await this.channel.assertQueue(queue, { durable: true });

    await this.channel.consume(
      queue,
      async (msg) => {
        if (!msg) return;
        try {
          const content = JSON.parse(msg.content.toString());
          await handler(content);
          this.channel!.ack(msg);
        } catch (err) {
          logger.error('AMQP consumer handler failed:', err);
          // TODO: implement retry/dead-letter logic
          this.channel!.nack(msg, false, false);
        }
      },
      { noAck: false },
    );
  }

  async stop(): Promise<void> {
    try {
      if (this.channel) {
        await this.channel.close();
        this.channel = null;
      }
      if (this.connection) {
        await (this.connection as any).close();
        this.connection = null;
      }
    } catch (error) {
      logger.error('Failed to stop AmqpService:', error);
    }
  }
}

export const amqpService = new AmqpService();
