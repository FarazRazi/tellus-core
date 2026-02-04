import knex, { Knex } from 'knex';
import path from 'path';

export interface DatabaseConfig {
  host: string;
  user: string;
  password: string;
  database: string;
  port: number;
  poolMin: number;
  poolMax: number;
}

const getDatabaseConfig = (): DatabaseConfig => {
  return {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'tellus',
    password: process.env.DB_PASS || 'secret',
    database: process.env.DB_NAME || 'tellus_core',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    poolMin: parseInt(process.env.DB_POOL_MIN || '2', 10),
    poolMax: parseInt(process.env.DB_POOL_MAX || '10', 10),
  };
};

export const initializeDatabase = (): Knex => {
  const config = getDatabaseConfig();

  const knexInstance = knex({
    client: 'pg',
    connection: {
      host: config.host,
      user: config.user,
      password: config.password,
      database: config.database,
      port: config.port,
    },
    pool: {
      min: config.poolMin,
      max: config.poolMax,
    },
    migrations: {
      directory: path.join(__dirname, '../database/migrations'),
      extension: 'ts',
    },
  });

  return knexInstance;
};

let dbInstance: Knex | null = null;

export const getDatabase = (): Knex => {
  if (!dbInstance) {
    dbInstance = initializeDatabase();
  }
  return dbInstance;
};

export const closeDatabase = async (): Promise<void> => {
  if (dbInstance) {
    await dbInstance.destroy();
    dbInstance = null;
  }
};
