/*
 * Gets text items with positions out of a PDF and hands them to the Timebutler reader.
 * pdf.js is passed in (`pdfjs`), so the same code runs in the browser and in Node.
 */
import { parseTimebutlerItems } from './timebutler.js';

export async function pdfPages(pdfjs, data) {
  const doc = await pdfjs.getDocument({ data, isEvalSupported: false, useSystemFonts: true }).promise;
  const pages = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    const tc = await page.getTextContent();
    pages.push(tc.items
      .filter((i) => i.str && i.str.trim())
      .map((i) => ({ s: i.str, x: i.transform[4], y: vp.height - i.transform[5], w: i.width })));
  }
  return pages;
}

/** Reads every page and joins the people; month and year come from the first page that has them. */
export async function readTimebutlerPdf(pdfjs, data) {
  const pages = await pdfPages(pdfjs, data);
  const result = { month: null, year: null, daysInMonth: 31, people: [], warnings: [], pages: pages.length };
  pages.forEach((items, i) => {
    const r = parseTimebutlerItems(items);
    if (r.month && !result.month) { result.month = r.month; result.year = r.year; result.daysInMonth = r.daysInMonth; }
    else if (r.month && (r.month !== result.month || r.year !== result.year)) result.warnings.push(`Page ${i + 1} shows a different month.`);
    result.people.push(...r.people);
    result.warnings.push(...r.warnings.map((w) => (pages.length > 1 ? `Page ${i + 1}: ${w}` : w)));
  });
  if (!result.people.length) result.warnings.push('No people found. Is this the Timebutler calendar view?');
  return result;
}
