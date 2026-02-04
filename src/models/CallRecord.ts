import { Model, snakeCaseMappers } from 'objection';

export class CallRecord extends Model {
  static tableName = 'cdrs';

  declare id: number;
  declare callId: string;
  declare sourceNumber?: string;
  declare destinationNumber?: string;
  declare durationSeconds: number;
  declare status?: string;
  declare startTime: Date;
  declare endTime?: Date;
  declare extensionId?: number;

  static get jsonSchema() {
    return {
      type: 'object',
      required: ['callId', 'startTime'],
      properties: {
        id: { type: 'integer' },
        callId: { type: 'string' },
        sourceNumber: { type: 'string' },
        destinationNumber: { type: 'string' },
        durationSeconds: { type: 'integer' },
        status: { type: 'string' },
        startTime: { type: 'string', format: 'date-time' },
        endTime: { type: 'string', format: 'date-time' },
        extensionId: { type: 'integer' },
      },
    };
  }

  static get columnNameMappers() {
    return snakeCaseMappers();
  }

  static get relationMappings() {
    return {
      extension: {
        relation: Model.BelongsToOneRelation,
        modelClass: __dirname + '/Extension',
        join: {
          from: 'cdrs.extension_id',
          to: 'extensions.id',
        },
      },
    };
  }
}
