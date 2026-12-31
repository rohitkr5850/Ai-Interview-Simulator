import test from 'node:test';
import assert from 'node:assert/strict';
import { createAuthSessionManager, hashRefreshToken } from '../services/authSessionService.js';

const makeManager = () => {
  const rows = [];
  let id = 0;
  let now = new Date('2026-12-30T00:00:00.000Z');
  const transaction = { LOCK: { UPDATE: 'UPDATE' } };
  const sessionModel = {
    async create(data) { const row = { revokedAt: null, ...data, async save() {} }; rows.push(row); return row; },
    async findOne({ where }) { return rows.find((row) => row.refreshTokenHash === where.refreshTokenHash) || null; },
    async update(values, { where }) {
      for (const row of rows) {
        const matches = Object.entries(where).every(([key, value]) => row[key] === value);
        if (matches) Object.assign(row, values);
      }
    },
  };
  const manager = createAuthSessionManager({
    sessionModel,
    userModel: { async findByPk(idValue) { return idValue === 7 ? { id: 7, name: 'Candidate' } : null; } },
    transactionManager: { async transaction(callback) { return callback(transaction); } },
    accessTokenFactory: (userId) => `access-${userId}`,
    clock: () => new Date(now),
    refreshTokenFactory: (() => { let next = 0; return () => `refresh-${++next}`; })(),
    idFactory: (() => { let next = 0; return () => `id-${++next}`; })(),
  });
  return { manager, rows, setNow(value) { now = new Date(value); } };
};

test('creates a session with a one-way refresh-token hash', async () => {
  const { manager, rows } = makeManager();
  const result = await manager.create(7);
  assert.equal(result.accessToken, 'access-7');
  assert.equal(result.refreshToken, 'refresh-1');
  assert.equal(rows[0].refreshTokenHash, hashRefreshToken(result.refreshToken));
  assert.notEqual(rows[0].refreshTokenHash, result.refreshToken);
});

test('rotates a valid refresh token and links the replacement to its family', async () => {
  const { manager, rows } = makeManager();
  const initial = await manager.create(7);
  const rotated = await manager.rotate(initial.refreshToken);
  assert.equal(rotated.ok, true);
  assert.equal(rotated.user.id, 7);
  assert.equal(rotated.refreshToken, 'refresh-2');
  assert.ok(rows[0].revokedAt);
  assert.equal(rows[0].replacedById, rows[1].id);
  assert.equal(rows[0].familyId, rows[1].familyId);
});

test('detects replay of a rotated token and revokes the active family', async () => {
  const { manager, rows } = makeManager();
  const initial = await manager.create(7);
  await manager.rotate(initial.refreshToken);
  const replay = await manager.rotate(initial.refreshToken);
  assert.deepEqual(replay, { ok: false, reason: 'reuse' });
  assert.ok(rows.every((row) => row.revokedAt));
});

test('rejects and revokes an expired refresh token', async () => {
  const { manager, rows, setNow } = makeManager();
  const initial = await manager.create(7);
  setNow('2027-02-01T00:00:00.000Z');
  const result = await manager.rotate(initial.refreshToken);
  assert.deepEqual(result, { ok: false, reason: 'expired' });
  assert.ok(rows[0].revokedAt);
});
