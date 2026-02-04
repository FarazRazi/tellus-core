import { Router, Request, Response } from 'express';
import { asteriskService } from '../services/asteriskService';
import logger from '../middleware/logger';

export const asteriskRoutes = Router();

/**
 * @swagger
 * /api/asterisk/events:
 *   post:
 *     summary: Webhook for Asterisk events
 *     description: Receive and process Asterisk Stasis application events (channel, bridge, etc.)
 *     tags:
 *       - Asterisk
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [ChannelCreated, ChannelDestroyed, ChannelDtmfReceived, BridgeCreated, BridgeDestroyed]
 *               application:
 *                 type: string
 *               timestamp:
 *                 type: string
 *                 format: date-time
 *               channel:
 *                 type: object
 *               bridge:
 *                 type: object
 *     responses:
 *       200:
 *         description: Event processed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       500:
 *         description: Internal server error
 */
asteriskRoutes.post('/events', async (req: Request, res: Response): Promise<void> => {
  try {
    const { type, application, timestamp, channel, bridge } = req.body;

    logger.info('Asterisk event received', { type, application, timestamp });

    // Route events based on type
    if (channel) {
      await asteriskService.handleChannelEvent(
        channel.id,
        type,
        channel,
      );
    }

    if (bridge) {
      await asteriskService.handleBridgeEvent(
        bridge.id,
        type,
        bridge,
      );
    }

    res.json({
      success: true,
      message: 'Event processed',
    });
  } catch (error) {
    logger.error('Failed to handle Asterisk event:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process event',
    });
  }
});

/**
 * @swagger
 * /api/asterisk/stasis/start:
 *   post:
 *     summary: Initialize Stasis application
 *     description: Handle Stasis application start event
 *     tags:
 *       - Asterisk
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               channel:
 *                 type: object
 *               args:
 *                 type: array
 *     responses:
 *       200:
 *         description: Stasis app initialized
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       500:
 *         description: Internal server error
 */
asteriskRoutes.post('/stasis/start', async (req: Request, res: Response): Promise<void> => {
  try {
    const { channel } = req.body;

    logger.info('Stasis application started', { channelId: channel?.id });

    await asteriskService.initializeStasisApp();

    res.json({
      success: true,
      message: 'Stasis app initialized',
    });
  } catch (error) {
    logger.error('Failed to initialize Stasis app:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to initialize Stasis app',
    });
  }
});
