import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { sequelize } from '../config/database.js';
import AuthSession from '../models/AuthSession.js';
import User from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';

const REFRESH_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
const makeRefreshToken = () => randomBytes(32).toString('base64url');
export const hashRefreshToken = (token) => createHash('sha256').update(String(token)).digest('hex');

export function createAuthSessionManager({
  sessionModel,
  userModel,
  transactionManager,
  accessTokenFactory,
  clock = () => new Date(),
  refreshTokenFactory = makeRefreshToken,
  idFactory = randomUUID,
}) {
  const newSessionValues = (userId, familyId, refreshToken, now) => ({
    id: idFactory(),
    userId,
    familyId,
    refreshTokenHash: hashRefreshToken(refreshToken),
    expiresAt: new Date(now.getTime() + REFRESH_LIFETIME_MS),
  });

  return {
    async create(userId) {
      const refreshToken = refreshTokenFactory();
      const now = clock();
      await sessionModel.create(newSessionValues(userId, idFactory(), refreshToken, now));
      return { accessToken: accessTokenFactory(userId), refreshToken };
    },

    async rotate(rawToken) {
      if (!rawToken || String(rawToken).length > 128) return { ok: false, reason: 'missing' };
      const tokenHash = hashRefreshToken(rawToken);
      return transactionManager.transaction(async (transaction) => {
        const current = await sessionModel.findOne({
          where: { refreshTokenHash: tokenHash },
          transaction,
          lock: transaction.LOCK.UPDATE,
        });
        if (!current) return { ok: false, reason: 'invalid' };

        const now = clock();
        if (current.revokedAt) {
          await sessionModel.update(
            { revokedAt: now },
            { where: { familyId: current.familyId, revokedAt: null }, transaction }
          );
          return { ok: false, reason: 'reuse' };
        }
        if (new Date(current.expiresAt).getTime() <= now.getTime()) {
          current.revokedAt = now;
          await current.save({ transaction });
          return { ok: false, reason: 'expired' };
        }

        const user = await userModel.findByPk(current.userId, { transaction });
        if (!user) {
          current.revokedAt = now;
          await current.save({ transaction });
          return { ok: false, reason: 'invalid' };
        }

        const replacementToken = refreshTokenFactory();
        const replacementId = idFactory();
        current.revokedAt = now;
        current.lastUsedAt = now;
        current.replacedById = replacementId;
        await current.save({ transaction });
        await sessionModel.create({
          ...newSessionValues(current.userId, current.familyId, replacementToken, now),
          id: replacementId,
        }, { transaction });

        return {
          ok: true,
          user,
          accessToken: accessTokenFactory(user.id),
          refreshToken: replacementToken,
        };
      });
    },

    async revoke(rawToken) {
      if (!rawToken || String(rawToken).length > 128) return;
      await sessionModel.update(
        { revokedAt: clock() },
        { where: { refreshTokenHash: hashRefreshToken(rawToken), revokedAt: null } }
      );
    },

    async revokeAll(userId) {
      await sessionModel.update(
        { revokedAt: clock() },
        { where: { userId, revokedAt: null } }
      );
    },
  };
}

const manager = createAuthSessionManager({
  sessionModel: AuthSession,
  userModel: User,
  transactionManager: sequelize,
  accessTokenFactory: generateToken,
});

export const createAuthSession = manager.create;
export const rotateAuthSession = manager.rotate;
export const revokeAuthSession = manager.revoke;
export const revokeAllAuthSessions = manager.revokeAll;
