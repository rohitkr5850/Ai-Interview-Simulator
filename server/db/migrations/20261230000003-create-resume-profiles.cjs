'use strict';

const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    await queryInterface.createTable('resume_profiles', {
      id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
      user_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      file_name: { type: DataTypes.STRING(120), allowNull: false },
      file_type: { type: DataTypes.ENUM('pdf', 'docx'), allowNull: false },
      extracted_text: { type: DataTypes.TEXT, allowNull: false },
      skills: { type: DataTypes.JSON, allowNull: false },
      section_labels: { type: DataTypes.JSON, allowNull: false },
      suggestions: { type: DataTypes.JSON, allowNull: false },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    });
    await queryInterface.addIndex('resume_profiles', ['user_id', 'created_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('resume_profiles');
  },
};
