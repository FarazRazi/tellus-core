import type { Knex } from 'knex';
import path from 'path';

const config: { [key: string]: Knex.Config } = {
  development: {
    client: 'pg',
    connection: {
      host: process.env.DB_HOST || '127.0.0.1',
      user: process.env.DB_USER || 'tellus',
      password: process.env.DB_PASS || 'secret',
      database: process.env.DB_NAME || 'tellus_core',
      port: parseInt(process.env.DB_PORT || '5432', 10),
      connectionTimeoutMillis: 5000,
    },
    pool: {
      min: 1,
      max: 2,
      acquireTimeoutMillis: 30000,
      idleTimeoutMillis: 30000,
      reapIntervalMillis: 1000,
    },
    migrations: {
      directory: path.join(__dirname, 'src/database/migrations'),
      extension: 'ts',
    },
    seeds: {
      directory: path.join(__dirname, 'src/database/seeds'),
      extension: 'ts',
    },
  },

  production: {
    client: 'pg',
    connection: {
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: process.env.DB_NAME,
      port: parseInt(process.env.DB_PORT || '5432', 10),
    },
    pool: {
      min: 2,
      max: 20,
    },
    migrations: {
      directory: path.join(__dirname, 'dist/src/database/migrations'),
      extension: 'js',
    },
    seeds: {
      directory: path.join(__dirname, 'dist/src/database/seeds'),
      extension: 'js',
    },
  },
};

module.exports = config;
