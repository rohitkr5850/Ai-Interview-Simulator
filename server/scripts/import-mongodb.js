import 'dotenv/config';
import { MongoClient } from 'mongodb';
import { sequelize } from '../config/database.js';
import '../models/index.js';
import User from '../models/User.js';
import InterviewSession from '../models/InterviewSession.js';

const sourceUri = process.env.MONGODB_URI;
if (!sourceUri) throw new Error('Set MONGODB_URI to the old MongoDB source before running this import.');

const mongo = new MongoClient(sourceUri, { serverSelectionTimeoutMS: 15_000 });
const asDate = (value, fallback) => value ? new Date(value) : fallback;
const asArray = (value) => Array.isArray(value) ? value : [];
const asObjectId = (value) => value && typeof value === 'object' && value._id ? String(value._id) : String(value || '');

try {
  await Promise.all([sequelize.authenticate(), mongo.connect()]);
  const source = mongo.db(process.env.MONGODB_DATABASE || undefined);
  const userCollection = source.collection(process.env.MONGO_USERS_COLLECTION || 'users');
  const sessionCollection = source.collection(process.env.MONGO_SESSIONS_COLLECTION || 'interviewsessions');
  const [sourceUsers, sourceSessions, targetUserCount, targetSessionCount] = await Promise.all([
    userCollection.find({}).toArray(),
    sessionCollection.find({}).toArray(),
    User.count(),
    InterviewSession.count(),
  ]);

  if (targetUserCount || targetSessionCount) {
    throw new Error(`Target MySQL tables are not empty (${targetUserCount} users, ${targetSessionCount} sessions). Import stopped to prevent duplicates.`);
  }
  const users = sourceUsers.filter((user) => user.email && user.name).map((user) => ({
    name: String(user.name).trim().slice(0, 80),
    email: String(user.email).trim().toLowerCase(),
    password: user.password || null,
    googleId: user.googleId || null,
    role: String(user.role || 'MERN').slice(0, 80),
    experienceLevel: ['Beginner', 'Intermediate', 'Advanced'].includes(user.experienceLevel) ? user.experienceLevel : 'Beginner',
    interviewCount: 0,
    createdAt: asDate(user.createdAt, new Date()),
    updatedAt: asDate(user.updatedAt || user.createdAt, new Date()),
  }));
  const sessions = sourceSessions.map((session) => ({ ...session, oldUserId: asObjectId(session.userId) }));
  const validUserEmails = new Set(users.map((user) => user.email));
  const userByOldId = new Map(sourceUsers.filter((user) => user.email && validUserEmails.has(String(user.email).trim().toLowerCase())).map((user) => [String(user._id), String(user.email).trim().toLowerCase()]));

  await sequelize.transaction(async (transaction) => {
    if (users.length) await User.bulkCreate(users, { transaction, validate: true });
    const importedUsers = await User.findAll({ attributes: ['id', 'email'], transaction, raw: true });
    const newIdByEmail = new Map(importedUsers.map((user) => [user.email, user.id]));
    const records = sessions.flatMap((session) => {
      const email = userByOldId.get(session.oldUserId);
      const userId = email ? newIdByEmail.get(email) : null;
      if (!userId) return [];
      const totalQuestions = [5, 7, 10].includes(Number(session.totalQuestions)) ? Number(session.totalQuestions) : Math.max(5, Math.min(10, Number(session.totalQuestions) || 7));
      const currentQuestionNumber = Math.max(0, Math.min(totalQuestions, Number(session.currentQuestionNumber) || 0));
      const status = ['in-progress', 'completed', 'abandoned'].includes(session.status) ? session.status : 'abandoned';
      return [{
        userId,
        role: String(session.role || 'MERN').slice(0, 100),
        difficulty: ['Beginner', 'Intermediate', 'Advanced'].includes(session.difficulty) ? session.difficulty : 'Intermediate',
        interviewType: ['Technical', 'HR', 'Mixed'].includes(session.interviewType) ? session.interviewType : 'Mixed',
        totalQuestions,
        currentQuestionNumber,
        questions: asArray(session.questions),
        answers: asArray(session.answers),
        conversationHistory: asArray(session.conversationHistory),
        aiFeedback: session.aiFeedback || null,
        score: Math.max(0, Math.min(100, Number(session.score) || 0)),
        status,
        completedAt: session.completedAt ? new Date(session.completedAt) : null,
        targetCompany: session.targetCompany || null,
        jobDescription: session.jobDescription || null,
        focusArea: session.focusArea || null,
        createdAt: asDate(session.createdAt, new Date()),
        updatedAt: asDate(session.updatedAt || session.createdAt, new Date()),
      }];
    });
    if (records.length) await InterviewSession.bulkCreate(records, { transaction, validate: true });
    const userSessionCounts = new Map();
    for (const session of records) userSessionCounts.set(session.userId, (userSessionCounts.get(session.userId) || 0) + (session.status === 'completed' ? 1 : 0));
    for (const [userId, count] of userSessionCounts) await User.update({ interviewCount: count }, { where: { id: userId }, transaction });
  });

  console.info(`MongoDB import complete: ${users.length} users and ${sessions.length} source sessions found; ${sessions.filter((session) => userByOldId.has(session.oldUserId)).length} sessions linked to imported users.`);
} finally {
  await mongo.close().catch(() => {});
  await sequelize.close().catch(() => {});
}
