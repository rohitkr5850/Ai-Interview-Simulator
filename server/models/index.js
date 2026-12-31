import User from './User.js';
import InterviewSession from './InterviewSession.js';
import AuthSession from './AuthSession.js';
import ResumeProfile from './ResumeProfile.js';

User.hasMany(InterviewSession, {
  as: 'interviews',
  foreignKey: 'userId',
  onDelete: 'CASCADE',
});
InterviewSession.belongsTo(User, { as: 'user', foreignKey: 'userId' });
User.hasMany(AuthSession, { as: 'authSessions', foreignKey: 'userId', onDelete: 'CASCADE' });
AuthSession.belongsTo(User, { as: 'user', foreignKey: 'userId' });
User.hasMany(ResumeProfile, { as: 'resumes', foreignKey: 'userId', onDelete: 'CASCADE' });
ResumeProfile.belongsTo(User, { as: 'user', foreignKey: 'userId' });

export { User, InterviewSession, AuthSession, ResumeProfile };
