import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

const InterviewSession = sequelize.define('InterviewSession', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    primaryKey: true,
    autoIncrement: true,
  },
  userId: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    field: 'user_id',
  },
  role: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  difficulty: {
    type: DataTypes.STRING(30),
    allowNull: false,
  },
  interviewType: {
    type: DataTypes.STRING(30),
    allowNull: false,
    field: 'interview_type',
  },
  targetCompany: {
    type: DataTypes.STRING(120),
    allowNull: true,
    field: 'target_company',
  },
  jobDescription: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'job_description',
  },
  focusArea: {
    type: DataTypes.STRING(200),
    allowNull: true,
    field: 'focus_area',
  },
  totalQuestions: {
    type: DataTypes.TINYINT.UNSIGNED,
    allowNull: false,
    defaultValue: 7,
    field: 'total_questions',
  },
  currentQuestionNumber: {
    type: DataTypes.TINYINT.UNSIGNED,
    allowNull: false,
    defaultValue: 0,
    field: 'current_question_number',
  },
  questions: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: [],
  },
  answers: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: [],
  },
  conversationHistory: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: [],
    field: 'conversation_history',
  },
  topicLedger: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: [],
    field: 'topic_ledger',
  },
  aiFeedback: {
    type: DataTypes.JSON,
    allowNull: true,
    field: 'ai_feedback',
  },
  score: {
    type: DataTypes.TINYINT.UNSIGNED,
    allowNull: false,
    defaultValue: 0,
  },
  status: {
    type: DataTypes.ENUM('in-progress', 'completed', 'abandoned'),
    allowNull: false,
    defaultValue: 'in-progress',
  },
  completedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'completed_at',
  },
}, {
  tableName: 'interview_sessions',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['user_id', 'created_at'] },
    { fields: ['user_id', 'status'] },
  ],
});

export default InterviewSession;
