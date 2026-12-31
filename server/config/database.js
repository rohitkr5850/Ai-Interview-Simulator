import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Sequelize } from 'sequelize';

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env') });

const databaseUrl = process.env.DATABASE_URL || process.env.MYSQL_URL;
let urlHost = '';
try { urlHost = databaseUrl ? new URL(databaseUrl).hostname : ''; } catch { /* Sequelize reports malformed URLs during connection. */ }
const databaseHost = process.env.DB_HOST || urlHost || '127.0.0.1';
const useTls = process.env.DB_SSL === 'true' || databaseHost.endsWith('.tidbcloud.com');
const serverPublicKeyPath = process.env.DB_SERVER_PUBLIC_KEY_PATH;
const dialectOptions = {
  connectTimeout: Math.max(1_000, Number(process.env.DB_CONNECT_TIMEOUT_MS) || 10_000),
  ...(useTls ? { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } } : {}),
  ...(!useTls && serverPublicKeyPath ? { serverPublicKey: fs.readFileSync(serverPublicKeyPath) } : {}),
};

export const sequelize = databaseUrl
  ? new Sequelize(databaseUrl, {
    dialect: 'mysql',
    dialectOptions,
    logging: process.env.NODE_ENV === 'development' && process.env.DB_LOG_SQL === 'true'
      ? (query) => console.info(query)
      : false,
    pool: { max: 10, min: 0, acquire: 30_000, idle: 10_000 },
    timezone: '+00:00',
  })
  : new Sequelize(
    process.env.DB_NAME || 'ai_interview_simulator',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || '',
    {
      host: databaseHost,
      port: Number(process.env.DB_PORT || 3306),
      dialect: 'mysql',
      dialectOptions,
      logging: process.env.NODE_ENV === 'development' && process.env.DB_LOG_SQL === 'true'
        ? (query) => console.info(query)
        : false,
      pool: { max: 10, min: 0, acquire: 30_000, idle: 10_000 },
      timezone: '+00:00',
    }
  );

export async function connectDB() {
  const attempts = Math.max(1, Math.min(5, Number(process.env.DB_CONNECT_ATTEMPTS) || 3));
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      await sequelize.authenticate();
      console.info(`MySQL connected: ${sequelize.config.host || 'connection URL'}`);
      return;
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, 400 * (2 ** (attempt - 1))));
    }
  }
  throw lastError;
}

export default connectDB;
