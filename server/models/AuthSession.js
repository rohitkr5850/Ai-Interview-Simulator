import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const AuthSession = sequelize.define('AuthSession', {
  id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
  userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'user_id' },
  familyId: { type: DataTypes.UUID, allowNull: false, field: 'family_id' },
  refreshTokenHash: { type: DataTypes.CHAR(64), allowNull: false, unique: true, field: 'refresh_token_hash' },
  expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
  revokedAt: { type: DataTypes.DATE, allowNull: true, field: 'revoked_at' },
  replacedById: { type: DataTypes.UUID, allowNull: true, field: 'replaced_by_id' },
  lastUsedAt: { type: DataTypes.DATE, allowNull: true, field: 'last_used_at' },
}, {
  tableName: 'auth_sessions',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['user_id', 'revoked_at', 'expires_at'] },
    { fields: ['family_id'] },
  ],
});

export default AuthSession;
