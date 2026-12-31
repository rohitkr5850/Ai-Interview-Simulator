import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import connectDB, { sequelize } from './config/database.js';
import './models/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { getAllowedOrigins, requireTrustedOrigin } from './middleware/csrfProtection.js';
import { requestContext } from './middleware/requestContext.js';
import passport from './config/passport.js';
import authRoutes from './routes/authRoutes.js';
import interviewRoutes from './routes/interviewRoutes.js';
import resumeRoutes from './routes/resumeRoutes.js';

const app = express();
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set to at least 32 characters.');
}
app.disable('x-powered-by');
app.set('trust proxy', 1);

const allowedOrigins = getAllowedOrigins();

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('This origin is not allowed by CORS.'));
  },
  credentials: true,
}));
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(requestContext);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use('/api', requireTrustedOrigin);
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again shortly.' },
}));
app.use('/api/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { success: false, message: 'Too many sign-in attempts. Try again in 15 minutes.' },
}));
app.use(passport.initialize());

app.get('/api/health/live', (req, res) => res.json({ success: true, service: 'prep-studio-api', status: 'alive', requestId: req.requestId }));

const readiness = async (req, res) => {
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Database readiness check timed out.')), 3_000);
      sequelize.authenticate().then(
        () => { clearTimeout(timer); resolve(); },
        (error) => { clearTimeout(timer); reject(error); },
      );
    });
    return res.json({ success: true, service: 'prep-studio-api', database: 'connected', requestId: req.requestId });
  } catch {
    return res.status(503).json({ success: false, service: 'prep-studio-api', database: 'unavailable', requestId: req.requestId });
  }
};
app.get('/api/health/ready', readiness);
app.get('/api/health', readiness);

app.use('/api/auth', authRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/resumes', resumeRoutes);
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found.' }));
app.use(errorHandler);

const port = Number(process.env.PORT || 5002);
await connectDB();
const server = app.listen(port, () => {
  console.info(`Interview Studio API listening on ${port}`);
});
server.requestTimeout = 60_000;
server.headersTimeout = 65_000;
server.keepAliveTimeout = 5_000;

let shuttingDown = false;
const shutdown = (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.info(`${signal} received; closing server.`);
  const forceExit = setTimeout(() => process.exit(1), 10_000);
  forceExit.unref();
  server.close(async () => {
    try {
      await sequelize.close();
      clearTimeout(forceExit);
      process.exit(0);
    } catch {
      process.exit(1);
    }
  });
};
process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
