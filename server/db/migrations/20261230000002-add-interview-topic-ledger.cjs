'use strict';

const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    await queryInterface.addColumn('interview_sessions', 'topic_ledger', {
      type: DataTypes.JSON,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('interview_sessions', 'topic_ledger');
  },
};
