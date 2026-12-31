'use strict';

const path = require('node:path');
const fs = require('node:fs');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const databaseUrl = process.env.DATABASE_URL || process.env.MYSQL_URL;
let urlHost = '';
try { urlHost = databaseUrl ? new URL(databaseUrl).hostname : ''; } catch { /* Sequelize reports malformed URLs during connection. */ }
const host = process.env.DB_HOST || urlHost || '127.0.0.1';
const serverPublicKeyPath = process.env.DB_SERVER_PUBLIC_KEY_PATH;
const dialectOptions = process.env.DB_SSL === 'true' || host.endsWith('.tidbcloud.com')
  ? { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } }
  : serverPublicKeyPath
    ? { serverPublicKey: fs.readFileSync(serverPublicKeyPath) }
    : {};

const config = databaseUrl
  ? {
    url: databaseUrl,
    dialect: 'mysql',
    dialectOptions,
    migrationStorageTableName: 'sequelize_meta',
  }
  : {
    username: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ai_interview_simulator',
    host,
    port: Number(process.env.DB_PORT || 3306),
    dialect: 'mysql',
    dialectOptions,
    migrationStorageTableName: 'sequelize_meta',
  };

module.exports = {
  development: config,
  test: config,
  production: config,
};
