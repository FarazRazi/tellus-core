import { CallRecord } from '../models/CallRecord';
import { Extension } from '../models/Extension';
import { getDatabase } from '../config/database';

export class CallService {
  async getCallHistoryForExtension(extensionId: number, limit: number = 50): Promise<CallRecord[]> {
    const db = getDatabase();
    return await db('cdrs')
      .where('extension_id', extensionId)
      .orderBy('start_time', 'desc')
      .limit(limit);
  }

  async getCallById(callId: string): Promise<CallRecord | undefined> {
    const db = getDatabase();
    return await db('cdrs').where('call_id', callId).first();
  }

  async createCallRecord(
    callId: string,
    sourceNumber: string,
    destinationNumber: string,
    extensionId: number,
  ): Promise<CallRecord> {
    const db = getDatabase();
    const [record] = await db('cdrs')
      .insert({
        call_id: callId,
        source_number: sourceNumber,
        destination_number: destinationNumber,
        extension_id: extensionId,
        start_time: new Date(),
        duration_seconds: 0,
        status: 'INITIATED',
      })
      .returning('*');

    return record;
  }

  async updateCallRecord(
    callId: string,
    durationSeconds: number,
    status: string,
  ): Promise<CallRecord | undefined> {
    const db = getDatabase();
    const [record] = await db('cdrs')
      .where('call_id', callId)
      .update({
        duration_seconds: durationSeconds,
        status,
        end_time: new Date(),
      })
      .returning('*');

    return record;
  }
}

export const callService = new CallService();
