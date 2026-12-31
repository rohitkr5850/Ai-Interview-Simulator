import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const ResumeProfile = sequelize.define('ResumeProfile', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'user_id' },
  fileName: { type: DataTypes.STRING(120), allowNull: false, field: 'file_name' },
  fileType: { type: DataTypes.ENUM('pdf', 'docx'), allowNull: false, field: 'file_type' },
  extractedText: { type: DataTypes.TEXT, allowNull: false, field: 'extracted_text' },
  skills: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
  sectionLabels: { type: DataTypes.JSON, allowNull: false, defaultValue: [], field: 'section_labels' },
  suggestions: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
}, {
  tableName: 'resume_profiles',
  timestamps: true,
  underscored: true,
  indexes: [{ fields: ['user_id', 'created_at'] }],
});

export default ResumeProfile;
