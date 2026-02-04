import { Router, Request, Response } from 'express';
import { callService } from '../services/callService';
import logger from '../middleware/logger';

export const callRoutes = Router();

/**
 * @swagger
 * /api/calls:
 *   post:
 *     summary: Create a new call record
 *     description: Create a call detail record (typically called by Asterisk Stasis app)
 *     tags:
 *       - Calls
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - callId
 *               - extensionId
 *             properties:
 *               callId:
 *                 type: string
 *                 description: Unique call ID from Asterisk
 *               sourceNumber:
 *                 type: string
 *               destinationNumber:
 *                 type: string
 *               extensionId:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Call record created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/CallRecord'
 *       400:
 *         description: Missing required fields
 *       500:
 *         description: Internal server error
 */

/**
 * @swagger
 * /api/calls/extension/{extensionId}:
 *   get:
 *     summary: Get call history for extension
 *     description: Retrieve all call records for a specific extension
 *     tags:
 *       - Calls
 *     parameters:
 *       - in: path
 *         name: extensionId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Extension ID
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Maximum number of records to return
 *     responses:
 *       200:
 *         description: Call history retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CallRecord'
 *                 count:
 *                   type: integer
 *       500:
 *         description: Internal server error
 */
callRoutes.get('/extension/:extensionId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { extensionId } = req.params;
    const limit = parseInt(req.query.limit as string) || 50;

    const calls = await callService.getCallHistoryForExtension(parseInt(extensionId, 10), limit);

    res.json({
      success: true,
      data: calls,
      count: calls.length,
    });
  } catch (error) {
    logger.error('Failed to fetch call history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch call history',
    });
  }
});

/**
 * @swagger
 * /api/calls/{callId}:
 *   get:
 *     summary: Get call details
 *     description: Retrieve detailed information about a specific call
 *     tags:
 *       - Calls
 *     parameters:
 *       - in: path
 *         name: callId
 *         required: true
 *         schema:
 *           type: string
 *         description: Call ID
 *     responses:
 *       200:
 *         description: Call details retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/CallRecord'
 *       404:
 *         description: Call not found
 *       500:
 *         description: Internal server error
 */
callRoutes.get('/:callId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { callId } = req.params;

    const call = await callService.getCallById(callId);

    if (!call) {
      res.status(404).json({
        success: false,
        error: 'Call not found',
      });
      return;
    }

    res.json({
      success: true,
      data: call,
    });
  } catch (error) {
    logger.error('Failed to fetch call:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch call',
    });
  }
});

 /* @swagger
 * /api/calls:
 *   post:
 *     summary: Create a new call record
 *     description: Create a call detail record (typically called by Asterisk Stasis app)
 *     tags:
 *       - Calls
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - callId
 *               - extensionId
 *             properties:
 *               callId:
 *                 type: string
 *                 description: Unique call ID from Asterisk
 *               sourceNumber:
 *                 type: string
 *               destinationNumber:
 *                 type: string
 *               extensionId:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Call record created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/CallRecord'
 *       400:
 *         description: Missing required fields
 *       500:
 *         description: Internal server error
 */
callRoutes.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { callId, sourceNumber, destinationNumber, extensionId } = req.body;

    if (!callId || !extensionId) {
      res.status(400).json({
        success: false,
        error: 'Missing required fields: callId, extensionId',
      });
      return;
    }

    const call = await callService.createCallRecord(
      callId,
      sourceNumber || 'unknown',
      destinationNumber || 'unknown',
      parseInt(extensionId, 10),
    );

    res.status(201).json({
      success: true,
      data: call,
    });
  } catch (error) {
    logger.error('Failed to create call record:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create call record',
    });
  }
});
