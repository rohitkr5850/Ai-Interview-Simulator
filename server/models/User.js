import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING(80),
    allowNull: false,
    validate: { notEmpty: true, len: [2, 80] },
  },
  email: {
    type: DataTypes.STRING(320),
    allowNull: false,
    unique: true,
    set(value) {
      this.setDataValue('email', value?.trim().toLowerCase());
    },
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  googleId: {
    type: DataTypes.STRING(255),
    allowNull: true,
    unique: true,
    field: 'google_id',
  },
  role: {
    type: DataTypes.STRING(80),
    allowNull: false,
    defaultValue: 'MERN',
  },
  experienceLevel: {
    type: DataTypes.STRING(30),
    allowNull: false,
    defaultValue: 'Beginner',
    field: 'experience_level',
  },
  interviewCount: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    defaultValue: 0,
    field: 'interview_count',
  },
}, {
  tableName: 'users',
  timestamps: true,
  underscored: true,
});

export default User;
