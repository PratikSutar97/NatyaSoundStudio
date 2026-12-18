import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function classifyScriptLine(rawText) {
  const text = rawText.trim();
  if (!text) return null;

  const isSceneHeader =
    /^(scene|act|दृश्य|अंक|प्रवेश)\s*[\d०-९ivx]+/i.test(text) ||
    /^(int\.|ext\.|सकाळ|दुपार|संध्याकाळ|रात्र)/i.test(text);

  if (isSceneHeader) {
    return { type: 'scene', character: '', text };
  }

  const isStageDirection =
    /^[\[(].*[\])]$/.test(text) ||
    /^(प्रकाश|नेपथ्य|पार्श्वसंगीत|संगीतासह|प्रवेश|निर्गमन|lights|sound|music|stage|exit|enter)/i.test(
      text
    );

  if (isStageDirection) {
    return { type: 'direction', character: '', text };
  }

  // Match "CHARACTER: dialogue" or "पात्र : संवाद"
  const colonMatch = text.match(/^([^:：]{1,35})[:：]\s*(.+)$/);
  if (colonMatch) {
    return {
      type: 'dialogue',
      character: colonMatch[1].trim(),
      text: colonMatch[2].trim(),
    };
  }

  return { type: 'dialogue', character: '', text };
}

export async function parseScriptPdf(file) {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const extractedLines = [];
  let lineCounter = 1;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();

    const rows = [];
    for (const item of textContent.items) {
      if (!('str' in item) || !item.str.trim()) continue;
      const x = item.transform[4];
      const y = item.transform[5];

      let matchingRow = rows.find((r) => Math.abs(r.y - y) < 6);
      if (!matchingRow) {
        matchingRow = { y, items: [] };
        rows.push(matchingRow);
      }
      matchingRow.items.push({ x, str: item.str });
    }

    rows.sort((a, b) => b.y - a.y);

    for (const row of rows) {
      row.items.sort((a, b) => a.x - b.x);
      const lineText = row.items
        .map((it) => it.str)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

      const classified = classifyScriptLine(lineText);
      if (classified) {
        extractedLines.push({
          id: `line_${Date.now()}_${lineCounter++}`,
          page: pageNum,
          ...classified,
        });
      }
    }
  }

  return extractedLines;
}

export function parseRawScriptText(rawText) {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((lineText, idx) => {
    const classified = classifyScriptLine(lineText) || {
      type: 'dialogue',
      character: '',
      text: lineText,
    };
    return {
      id: `line_raw_${Date.now()}_${idx + 1}`,
      page: 1,
      ...classified,
    };
  });
}