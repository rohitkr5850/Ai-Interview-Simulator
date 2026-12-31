'use strict';

const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    await queryInterface.createTable('users', {
      id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
      name: { type: DataTypes.STRING(80), allowNull: false },
      email: { type: DataTypes.STRING(320), allowNull: false, unique: true },
      password: { type: DataTypes.STRING(255), allowNull: true },
      google_id: { type: DataTypes.STRING(255), allowNull: true, unique: true },
      role: { type: DataTypes.STRING(80), allowNull: false, defaultValue: 'MERN' },
      experience_level: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'Beginner' },
      interview_count: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });

    await queryInterface.createTable('interview_sessions', {
      id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
      user_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      role: { type: DataTypes.STRING(100), allowNull: false },
      difficulty: { type: DataTypes.STRING(30), allowNull: false },
      interview_type: { type: DataTypes.STRING(30), allowNull: false },
      target_company: { type: DataTypes.STRING(120), allowNull: true },
      job_description: { type: DataTypes.TEXT, allowNull: true },
      focus_area: { type: DataTypes.STRING(200), allowNull: true },
      total_questions: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 7 },
      current_question_number: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },
      questions: { type: DataTypes.JSON, allowNull: false },
      answers: { type: DataTypes.JSON, allowNull: false },
      conversation_history: { type: DataTypes.JSON, allowNull: false },
      ai_feedback: { type: DataTypes.JSON, allowNull: true },
      score: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },
      status: { type: DataTypes.ENUM('in-progress', 'completed', 'abandoned'), allowNull: false, defaultValue: 'in-progress' },
      completed_at: { type: DataTypes.DATE, allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });

    await queryInterface.addIndex('interview_sessions', ['user_id', 'created_at']);
    await queryInterface.addIndex('interview_sessions', ['user_id', 'status']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('interview_sessions');
    await queryInterface.dropTable('users');
  },
};
