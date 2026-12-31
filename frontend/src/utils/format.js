/**
 * Helper format tampilan, sanitasi HTML, tanggal Indonesia, dan kuota kursi.
 */

const ENTITY_MAP = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#039;': "'",
  '&#39;': "'",
  '&apos;': "'",
};

/**
 * Decode HTML entities yang disanitasi backend (agar tidak double-encoded di form/UI).
 */
export function decodeHtmlEntities(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(
    /&(amp|lt|gt|quot|#039|#39|apos);/g,
    (match) => ENTITY_MAP[match] ?? match
  );
}

/**
 * Escape teks untuk interpolasi HTML yang aman dari XSS (sekali, tanpa double-encode).
 */
export function escapeHtml(value) {
  const plain = decodeHtmlEntities(value);
  return plain
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Format YYYY-MM-DD menjadi tanggal Indonesia (ringkas atau lengkap).
 */
export function formatDateID(dateStr, { full = false } = {}) {
  if (!dateStr) return '-';
  const parts = String(dateStr).split(' ')[0].split('-');
  if (parts.length !== 3) return String(dateStr);
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return String(dateStr);

  return new Intl.DateTimeFormat('id-ID', {
    weekday: full ? 'long' : undefined,
    day: 'numeric',
    month: full ? 'long' : 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Ekstrak komponen tanggal (hari, bulan singkat, tahun) untuk blok kalender editorial.
 */
export function getDateBadgeParts(dateStr) {
  if (!dateStr) return { day: '--', month: '---', year: '' };
  const parts = String(dateStr).split(' ')[0].split('-');
  if (parts.length !== 3) return { day: '--', month: '---', year: '' };
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return { day: '--', month: '---', year: '' };

  const day = String(date.getDate()).padStart(2, '0');
  const month = new Intl.DateTimeFormat('id-ID', { month: 'short' })
    .format(date)
    .replace('.', '')
    .toUpperCase();
  const year = String(date.getFullYear());
  return { day, month, year };
}

/**
 * Format timestamp YYYY-MM-DD HH:mm:ss menjadi tanggal & jam singkat.
 */
export function formatDateTimeID(dateTimeStr) {
  if (!dateTimeStr) return '-';
  const normalized = String(dateTimeStr).replace(' ', 'T');
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return String(dateTimeStr);

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * Cek apakah tanggal event (YYYY-MM-DD) sudah lewat dari hari ini.
 */
export function isPastDate(dateStr) {
  if (!dateStr) return false;
  const [y, m, d] = String(dateStr).split('-').map(Number);
  if (!y || !m || !d) return false;
  const eventDay = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return eventDay < today;
}

/**
 * Hitung metadata kuota kursi sebuah event.
 */
export function getQuotaMeta(registeredCount, maxSeats) {
  const registered = Math.max(0, Number(registeredCount) || 0);
  const max = Math.max(1, Number(maxSeats) || 1);
  const remaining = Math.max(0, max - registered);
  const percent = Math.min(100, Math.round((registered / max) * 100));
  const isFull = remaining === 0;
  const isAlmostFull = !isFull && (remaining <= 5 || percent >= 80);

  let statusLabel = `${remaining} kursi tersisa`;
  if (isFull) statusLabel = 'Kuota Penuh';
  else if (isAlmostFull) statusLabel = `Sisa ${remaining} kursi!`;

  return {
    registered,
    max,
    remaining,
    percent,
    isFull,
    isAlmostFull,
    statusLabel,
  };
}

/**
 * Ambil inisial nama (maks 2 huruf) untuk avatar.
 */
export function getInitials(name) {
  const plain = decodeHtmlEntities(name).trim();
  if (!plain) return 'EH';
  const words = plain.split(/\s+/).slice(0, 2);
  return words.map((w) => w[0]?.toUpperCase() || '').join('') || 'EH';
}

/**
 * Konfigurasi visual fallback poster per kategori (saat poster_url kosong/gagal dimuat).
 */
export function getCategoryVisual(category) {
  switch (category) {
    case 'Workshop':
      return {
        gradient: 'linear-gradient(145deg, #172F28 0%, #24483B 100%)',
        tagClass: 'cat-workshop',
        subtitle: 'Hands-on Studio Session',
        patternSvg: `<svg class="fallback-pattern" viewBox="0 0 320 200" fill="none" aria-hidden="true"><path d="M0 50H320M0 100H320M0 150H320M80 0V200M160 0V200M240 0V200" stroke="#B69A69" stroke-opacity="0.14" stroke-width="1"/><circle cx="240" cy="100" r="56" stroke="#B69A69" stroke-opacity="0.22" stroke-width="1"/><circle cx="240" cy="100" r="28" stroke="#F6F3EC" stroke-opacity="0.12" stroke-width="1"/></svg>`,
        iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"/></svg>`,
      };
    case 'Seminar':
      return {
        gradient: 'linear-gradient(145deg, #212A24 0%, #334239 100%)',
        tagClass: 'cat-seminar',
        subtitle: 'Academic & Cultural Forum',
        patternSvg: `<svg class="fallback-pattern" viewBox="0 0 320 200" fill="none" aria-hidden="true"><path d="M180 200C180 128 238 70 310 70M140 200C140 106 216 30 310 30M220 200C220 150 260 110 310 110" stroke="#B69A69" stroke-opacity="0.22" stroke-width="1"/><line x1="24" y1="156" x2="128" y2="156" stroke="#F6F3EC" stroke-opacity="0.16" stroke-width="1"/></svg>`,
        iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/><line x1="8" x2="16" y1="22" y2="22"/></svg>`,
      };
    case 'Webinar':
    default:
      return {
        gradient: 'linear-gradient(145deg, #1B362E 0%, #2D4E42 100%)',
        tagClass: 'cat-webinar',
        subtitle: 'Live Interactive Discourse',
        patternSvg: `<svg class="fallback-pattern" viewBox="0 0 320 200" fill="none" aria-hidden="true"><rect x="196" y="26" width="98" height="148" rx="49" stroke="#B69A69" stroke-opacity="0.22" stroke-width="1"/><rect x="218" y="48" width="54" height="104" rx="27" stroke="#F6F3EC" stroke-opacity="0.12" stroke-width="1"/><path d="M24 140H168" stroke="#B69A69" stroke-opacity="0.2" stroke-width="1"/></svg>`,
        iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg>`,
      };
  }
}
