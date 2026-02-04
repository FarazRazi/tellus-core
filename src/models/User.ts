import { Model, snakeCaseMappers } from 'objection';

export class User extends Model {
  static tableName = 'users';

  declare id: string;
  declare email: string;
  declare passwordHash: string;
  declare role: string;
  declare createdAt?: Date;
  declare updatedAt?: Date;

  static get jsonSchema() {
    return {
      type: 'object',
      required: ['email', 'passwordHash'],
      properties: {
        id: { type: 'string', format: 'uuid' },
        email: { type: 'string', format: 'email' },
        passwordHash: { type: 'string' },
        role: { type: 'string', enum: ['user', 'admin'] },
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
      extensions: {
        relation: Model.HasManyRelation,
        modelClass: __dirname + '/Extension',
        join: {
          from: 'users.id',
          to: 'extensions.user_id',
        },
      },
    };
  }
}
