/**
 * Helper fitur Bagikan Event menggunakan Web Share API dengan fallback Clipboard API.
 */

import { showToast } from '../components/eh-toast.js';
import { decodeHtmlEntities } from './format.js';

/**
 * Bangun URL lengkap halaman detail event sesuai sistem hash routing (#/events/:id).
 */
export function getEventDetailUrl(eventId) {
  return new URL(`#/events/${eventId}`, window.location.href).href;
}

/**
 * Fallback penyalinan teks menggunakan textarea sementara jika Clipboard API tidak tersedia.
 */
function fallbackCopyText(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.select();

  try {
    return document.execCommand('copy');
  } finally {
    textarea.remove();
  }
}

/**
 * Salin teks ke clipboard via Clipboard API (dengan fallback execCommand).
 */
async function copyToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    await navigator.clipboard.writeText(text);
    return true;
  }
  return fallbackCopyText(text);
}

/**
 * Bagikan event melalui Web Share API jika didukung, atau salin link ke clipboard.
 * Menampilkan notifikasi hasil menggunakan komponen <eh-toast>.
 */
export async function shareEvent(event) {
  if (!event || !event.id) {
    showToast('Gagal membagikan event: data event tidak valid.', 'error');
    return { success: false, method: 'none' };
  }

  const title = decodeHtmlEntities(event.title || 'EventHub');
  const url = getEventDetailUrl(event.id);
  const text = `Yuk cek event "${title}" di EventHub!`;

  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text, url });
      showToast('Event berhasil dibagikan.', 'success');
      return { success: true, method: 'web-share' };
    } catch (err) {
      if (err?.name === 'AbortError') {
        return { success: false, method: 'aborted' };
      }
      // Jika Web Share gagal karena alasan lain (mis. tidak diizinkan), lanjut fallback ke clipboard.
    }
  }

  try {
    const copied = await copyToClipboard(url);
    if (copied) {
      showToast('Link event berhasil disalin ke clipboard.', 'success');
      return { success: true, method: 'clipboard' };
    }
    showToast('Gagal menyalin link event.', 'error');
    return { success: false, method: 'none' };
  } catch {
    showToast('Gagal menyalin link event ke clipboard.', 'error');
    return { success: false, method: 'none' };
  }
}
