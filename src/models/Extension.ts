import { Model, snakeCaseMappers } from 'objection';

export class Extension extends Model {
  static tableName = 'extensions';

  declare id: number;
  declare extensionNumber: string;
  declare sipPassword: string;
  declare isActive: boolean;
  declare userId: string;
  declare createdAt?: Date;
  declare updatedAt?: Date;

  static get jsonSchema() {
    return {
      type: 'object',
      required: ['extensionNumber', 'sipPassword', 'userId'],
      properties: {
        id: { type: 'integer' },
        extensionNumber: { type: 'string', minLength: 1, maxLength: 10 },
        sipPassword: { type: 'string' },
        isActive: { type: 'boolean' },
        userId: { type: 'string', format: 'uuid' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    };
  }

  static get columnNameMappers() {
    return snakeCaseMappers();
  }


  static get relationMappings() {
    return {
      user: {
        relation: Model.BelongsToOneRelation,
        modelClass: __dirname + '/User',
        join: {
          from: 'extensions.user_id',
          to: 'users.id',
        },
      },
      cdrs: {
        relation: Model.HasManyRelation,
        modelClass: __dirname + '/CallRecord',
        join: {
          from: 'extensions.id',
          to: 'cdrs.extension_id',
        },
      },
    };
  }
}
