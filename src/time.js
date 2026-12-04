export function fmtTime(item, lang) {
  if (!item.ts) return item.time || '';
  const ar = lang === 'ar';
  const m = Math.floor((Date.now() - item.ts) / 60000);
  if (m < 1) return ar ? 'الآن' : 'Just now';
  if (m < 60) return ar ? `منذ ${m} د` : `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return ar ? `منذ ${h} س` : `${h}h ago`;
  return new Date(item.ts).toLocaleDateString(ar ? 'ar-EG' : 'en-GB');
}
