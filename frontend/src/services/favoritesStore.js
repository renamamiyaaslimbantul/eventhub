const STORAGE_KEY = 'eventhub-favorite-event-ids';

function normalizeId(id) {
  const value = String(id ?? '').trim();
  return value || null;
}

export function getFavoriteIds() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];

  const ids = JSON.parse(stored);
  if (!Array.isArray(ids)) return [];

  return [...new Set(ids.map(normalizeId).filter(Boolean))];
}

export function isFavorite(id) {
  const normalizedId = normalizeId(id);
  return normalizedId ? getFavoriteIds().includes(normalizedId) : false;
}

export function toggleFavorite(id) {
  const normalizedId = normalizeId(id);
  if (!normalizedId) {
    throw new Error('ID event tidak valid.');
  }

  const ids = getFavoriteIds();
  const isNowFavorite = !ids.includes(normalizedId);
  const nextIds = isNowFavorite ? [...ids, normalizedId] : ids.filter((item) => item !== normalizedId);

  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextIds));
  window.dispatchEvent(new CustomEvent('eh:favorites-change'));

  return isNowFavorite;
}
