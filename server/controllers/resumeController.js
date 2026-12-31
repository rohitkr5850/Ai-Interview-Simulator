import ResumeProfile from '../models/ResumeProfile.js';
import { buildResumeInsights, toResumeSummary } from '../services/resumeInsights.js';

export const listResumes = async (req, res, next) => {
  try {
    const resumes = await ResumeProfile.findAll({
      where: { userId: req.user.id },
      attributes: ['id', 'fileName', 'fileType', 'skills', 'sectionLabels', 'suggestions', 'createdAt'],
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
      limit: 20,
    });
    return res.json({ success: true, resumes: resumes.map(toResumeSummary) });
  } catch (error) { return next(error); }
};

export const createResume = async (req, res, next) => {
  try {
    const text = String(req.body.text || '').replace(/\0/g, '').trim();
    const fileName = String(req.body.fileName || 'Resume').replace(/[\\/\r\n\0]/g, '').trim().slice(0, 120) || 'Resume';
    const fileType = String(req.body.fileType || '').toLowerCase();
    if (!['pdf', 'docx'].includes(fileType)) {
      return res.status(400).json({ success: false, message: 'Upload a PDF or DOCX resume.' });
    }
    if (text.length < 80 || text.length > 24_000) {
      return res.status(400).json({ success: false, message: 'Resume text must be between 80 and 24,000 characters.' });
    }
    const count = await ResumeProfile.count({ where: { userId: req.user.id } });
    if (count >= 20) return res.status(409).json({ success: false, message: 'You can keep up to 20 resumes. Delete one before adding another.' });

    const insights = buildResumeInsights(text);
    const resume = await ResumeProfile.create({ userId: req.user.id, fileName, fileType, extractedText: text, ...insights });
    return res.status(201).json({ success: true, resume: toResumeSummary(resume) });
  } catch (error) { return next(error); }
};

export const deleteResume = async (req, res, next) => {
  try {
    const resume = await ResumeProfile.findOne({ where: { id: req.params.resumeId, userId: req.user.id }, attributes: ['id'] });
    if (!resume) return res.status(404).json({ success: false, message: 'Resume not found.' });
    await resume.destroy();
    return res.json({ success: true });
  } catch (error) { return next(error); }
};

