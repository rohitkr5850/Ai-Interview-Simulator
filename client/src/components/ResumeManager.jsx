import { useEffect, useRef, useState } from 'react';
import { FiFileText, FiTrash2, FiUploadCloud } from 'react-icons/fi';
import { extractResumeText } from '../services/resumeParser.js';
import { resumeService } from '../services/resumeService.js';

export default function ResumeManager() {
  const [resumes, setResumes] = useState([]);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    let active = true;
    resumeService.list().then((data) => { if (active) setResumes(data.resumes || []); })
      .catch((err) => { if (active) setError(err.response?.data?.message || 'Saved resumes could not be loaded.'); });
    return () => { active = false; };
  }, []);

  const saveResume = async (event) => {
    event.preventDefault();
    if (!file || busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const { fileType, text } = await extractResumeText(file);
      const result = await resumeService.create({ fileName: file.name, fileType, text });
      setResumes((current) => [result.resume, ...current].slice(0, 20));
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
      setNotice('Resume saved. Its original file was not uploaded or retained.');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'This resume could not be processed.');
    } finally { setBusy(false); }
  };

  const removeResume = async (resume) => {
    setDeleting(resume.id); setError(''); setNotice('');
    try {
      await resumeService.remove(resume.id);
      setResumes((current) => current.filter((item) => item.id !== resume.id));
    } catch (err) { setError(err.response?.data?.message || 'This resume could not be deleted.'); }
    finally { setDeleting(null); }
  };

  return <section className="studio-card mt-5 p-6 sm:p-8">
    <div className="studio-eyebrow">Resume workspace</div>
    <h2 className="mt-2 text-2xl font-black">Prepare from your experience</h2>
    <p className="mt-2 max-w-2xl text-sm leading-6 studio-muted">PDF and DOCX text is extracted in this browser. Only the extracted text and skill summary are saved to your account database; the original file is not retained or sent to an AI provider.</p>
    <form onSubmit={saveResume} className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
      <label className="block min-w-0 flex-1"><span className="mb-2 block text-sm font-bold">Resume file</span><input ref={inputRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => { setFile(event.target.files?.[0] || null); setError(''); setNotice(''); }} className="studio-input file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--surface-raised)] file:px-3 file:py-2 file:text-sm file:font-bold"/><span className="mt-2 block text-xs studio-muted">PDF or DOCX · up to 5 MB · text-based documents up to 20 pages</span></label>
      <button className="studio-button studio-button-primary shrink-0" disabled={!file || busy}>{busy ? 'Reading resume…' : <><FiUploadCloud/> Save resume</>}</button>
    </form>
    {error && <p role="alert" className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{error}</p>}
    {notice && <p role="status" className="mt-4 rounded-xl border border-[#c8dca2] bg-[#f2f7e8] px-4 py-3 text-sm font-bold text-[#4d6925] dark:border-[#4c6133] dark:bg-[#25301e] dark:text-[#c7f36b]">{notice}</p>}
    <div className="mt-6 space-y-3">
      {resumes.length === 0 ? <div className="rounded-2xl border border-dashed border-[var(--line)] p-5 text-sm studio-muted">No saved resumes yet.</div> : resumes.map((resume) => <article key={resume.id} className="rounded-2xl border border-[var(--line)] p-4 sm:p-5">
        <div className="flex items-start justify-between gap-4"><div className="flex min-w-0 items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--surface-raised)]"><FiFileText/></span><div className="min-w-0"><h3 className="break-words font-bold">{resume.fileName}</h3><p className="mt-1 text-xs uppercase tracking-wide studio-muted">{resume.fileType} · {new Date(resume.createdAt).toLocaleDateString()}</p></div></div><button type="button" className="studio-button studio-button-quiet min-h-9 shrink-0 px-3 text-xs text-red-700 dark:text-red-300" disabled={deleting === resume.id} onClick={() => removeResume(resume)} aria-label={`Delete ${resume.fileName}`} title="Delete resume">{deleting === resume.id ? 'Deleting…' : <FiTrash2/>}</button></div>
        <div className="mt-4"><div className="text-[10px] font-black uppercase tracking-wider studio-muted">Detected skills</div><div className="mt-2 flex flex-wrap gap-2">{resume.skills?.length ? resume.skills.map((skill) => <span className="studio-pill" key={skill}>{skill}</span>) : <span className="text-xs studio-muted">No known skills detected in the text.</span>}</div></div>
        <div className="mt-4 flex flex-wrap gap-2">{resume.sectionLabels?.map((label) => <span className="rounded-full border border-[var(--line)] px-2.5 py-1 text-[10px] font-bold studio-muted" key={label}>{label}</span>)}</div>
        {resume.suggestions?.length > 0 && <ul className="mt-4 space-y-1 text-xs leading-5 studio-muted">{resume.suggestions.map((suggestion) => <li key={suggestion}>• {suggestion}</li>)}</ul>}
      </article>)}
    </div>
  </section>;
}
