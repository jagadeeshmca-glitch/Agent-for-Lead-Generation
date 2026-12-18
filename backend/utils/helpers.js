function normalizeUrl(rawUrl) {
  if (!rawUrl) return '';
  const trimmed = String(rawUrl).trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function extractEmails(htmlOrText) {
  if (!htmlOrText) return [];
  const matches = htmlOrText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  const filtered = matches.filter(
    (email) => !/\.(png|jpg|jpeg|gif|svg|webp|woff2?)$/i.test(email)
  );
  return Array.from(new Set(filtered));
}

function parseJsonSafe(text) {
  if (!text) return null;
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    const candidate = arrayMatch ? arrayMatch[0] : objMatch ? objMatch[0] : null;
    if (!candidate) return null;
    try {
      return JSON.parse(candidate);
    } catch {
      return null;
    }
  }
}

module.exports = { normalizeUrl, extractEmails, parseJsonSafe };