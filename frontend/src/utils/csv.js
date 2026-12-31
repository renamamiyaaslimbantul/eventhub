/**
 * Helper Export Daftar Peserta ke CSV yang kompatibel dengan Microsoft Excel (UTF-8 BOM + RFC 4180).
 */

import { decodeHtmlEntities, formatDateTimeID } from './format.js';

const STATUS_LABELS = {
  registered: 'Terdaftar',
  attended: 'Hadir',
  canceled: 'Dibatalkan',
};

/**
 * Amankan nilai sel CSV terhadap karakter khusus & potensi formula injection di Excel.
 */
export function escapeCsvCell(value) {
  let str = decodeHtmlEntities(value ?? '').replace(/\r\n|\r|\n/g, ' ').trim();
  if (/^[=+\-@\t]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Buat nama file CSV yang rapi berdasarkan judul event & tanggal unduh.
 */
export function buildCsvFilename(eventTitle) {
  const plain = decodeHtmlEntities(eventTitle || 'event')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  return `peserta-${plain || 'event'}-${stamp}.csv`;
}

/**
 * Bangun string CSV daftar peserta lengkap dengan UTF-8 BOM agar Excel membaca karakter dengan benar.
 */
export function buildParticipantsCsv(event, participants) {
  const headers = [
    'No',
    'Nama Mahasiswa',
    'Email',
    'Status Kehadiran',
    'Waktu Daftar',
  ];

  const rows = (Array.isArray(participants) ? participants : []).map((p, index) => [
    String(index + 1),
    p.name || '-',
    p.email || '-',
    STATUS_LABELS[p.status] || p.status || '-',
    formatDateTimeID(p.registered_at),
  ]);

  const lines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

/**
 * Picu unduhan file CSV daftar peserta langsung dari browser.
 */
export function downloadParticipantsCsv(event, participants) {
  const csv = buildParticipantsCsv(event, participants);
  const filename = buildCsvFilename(event?.title);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
