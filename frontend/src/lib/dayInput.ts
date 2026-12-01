/**
 * The text of a date field, `dd/mm/yyyy` in both languages, and the ISO day (`YYYY-MM-DD`) the forms and the API use. A
 * native `<input type="date">` would show the browser's own order (mm/dd/yyyy in a US browser), so the fields take text.
 */

const SHAPE = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** `2026-07-01` -> `01/07/2026`; anything that is not an ISO day gives an empty field. */
export function toDayText(iso: string): string {
  const match = ISO.exec(iso);
  return match ? `${match[3] ?? ''}/${match[2] ?? ''}/${match[1] ?? ''}` : '';
}

/** `01/07/2026` -> `2026-07-01`; an unfinished text or a day that does not exist (31/02) gives `''`. */
export function toIsoDay(text: string): string {
  const match = SHAPE.exec(text);
  if (!match) return '';
  const [, day = '', month = '', year = ''] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  const iso = `${year}-${month}-${day}`;
  return date.toISOString().slice(0, 10) === iso ? iso : '';
}

/**
 * What the field shows while someone types: digits only, with the slashes put in for them ("0107" -> "01/07"). A day or
 * month closed early with a slash gets its zero ("1/7/" -> "01/07/"), and a pasted ISO day is turned round.
 */
export function typedDay(raw: string): string {
  if (ISO.test(raw.trim())) return toDayText(raw.trim());
  const pieces = raw.split('/');
  let digits = '';
  pieces.forEach((piece, index) => {
    let part = piece.replace(/\D/g, '');
    const closed = index < pieces.length - 1;
    if (closed && index < 2 && part.length === 1) part = `0${part}`;
    digits += part;
  });
  digits = digits.slice(0, 8);
  if (digits.length <= 2) return digits.length === 2 && raw.endsWith('/') ? `${digits}/` : digits;
  if (digits.length <= 4) {
    const text = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits.length === 4 && raw.endsWith('/') ? `${text}/` : text;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}
