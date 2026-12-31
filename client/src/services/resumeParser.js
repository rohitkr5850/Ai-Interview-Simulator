const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_EXTRACTED_CHARS = 24_000;
const MAX_PDF_PAGES = 20;
const MAX_DOCX_EXPANDED_BYTES = 12 * 1024 * 1024;

const resumeType = (file) => {
  const extension = String(file.name || '').split('.').pop().toLowerCase();
  if (extension === 'pdf') return 'pdf';
  if (extension === 'docx') return 'docx';
  throw new Error('Choose a PDF or DOCX resume.');
};

export const extractResumeText = async (file) => {
  if (!file) throw new Error('Choose a resume file first.');
  if (file.size > MAX_FILE_BYTES) throw new Error('Resume files must be 5 MB or smaller.');
  const fileType = resumeType(file);
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const startsWith = (signature) => signature.every((byte, index) => bytes[index] === byte);
  if (fileType === 'pdf' && !startsWith([0x25, 0x50, 0x44, 0x46, 0x2d])) throw new Error('This file does not appear to be a valid PDF.');
  if (fileType === 'docx' && !startsWith([0x50, 0x4b, 0x03, 0x04])) throw new Error('This file does not appear to be a valid DOCX document.');

  let text = '';
  if (fileType === 'pdf') {
    const [{ getDocument, GlobalWorkerOptions }, workerUrlModule] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);
    GlobalWorkerOptions.workerSrc = workerUrlModule.default;
    const loadingTask = getDocument({ data: bytes, isEvalSupported: false, useWorkerFetch: false });
    try {
      const document = await loadingTask.promise;
      if (document.numPages > MAX_PDF_PAGES) throw new Error(`Resume PDFs can have up to ${MAX_PDF_PAGES} pages.`);
      const pages = [];
      for (let number = 1; number <= document.numPages; number += 1) {
        const page = await document.getPage(number);
        const content = await page.getTextContent();
        pages.push(content.items.map((item) => item.str || '').join(' '));
        page.cleanup();
      }
      text = pages.join('\n');
    } finally {
      await loadingTask.destroy();
    }
  } else {
    const JSZipModule = await import('jszip');
    const JSZip = JSZipModule.default || JSZipModule;
    const archive = await JSZip.loadAsync(buffer, { checkCRC32: false, createFolders: false });
    const expandedBytes = Object.values(archive.files).reduce((total, entry) => total + (entry._data?.uncompressedSize || 0), 0);
    if (expandedBytes > MAX_DOCX_EXPANDED_BYTES) throw new Error('This DOCX expands beyond the safe 12 MB processing limit.');
    if (!archive.file('word/document.xml')) throw new Error('This file does not contain a DOCX document.');
    const mammothModule = await import('mammoth');
    const mammoth = mammothModule.default || mammothModule;
    const result = await mammoth.extractRawText({ arrayBuffer: buffer, buffer: bytes });
    text = result.value || '';
  }

  const cleanText = text.split(String.fromCharCode(0)).join('').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (cleanText.length < 80) throw new Error('Not enough selectable text was found. This may be a scanned PDF; try a text-based PDF or DOCX.');
  if (cleanText.length > MAX_EXTRACTED_CHARS) throw new Error(`Resume text is over the ${MAX_EXTRACTED_CHARS.toLocaleString()} character limit.`);
  return { fileType, text: cleanText };
};
