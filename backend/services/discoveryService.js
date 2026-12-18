const cheerio = require('cheerio');

const SEARCH_TIMEOUT_MS = 9000;
const SEARCH_ENDPOINTS = [
  'https://lite.duckduckgo.com/lite/',
  'https://html.duckduckgo.com/html/'
];

const blockedHosts = new Set([
  'duckduckgo.com',
  'linkedin.com',
  'clutch.co',
  'yelp.com',
  'justdial.com',
  'facebook.com',
  'instagram.com'
]);

function extractCandidates(html, baseUrl, count) {
  const $ = cheerio.load(html);
  const candidates = [];
  const seen = new Set();

  $('a.result-link, a.result__a').each((_, element) => {
    if (candidates.length >= count) return false;

    const title = $(element).text().trim();
    const href = $(element).attr('href');
    if (!title || !href) return;

    try {
      const resultUrl = new URL(href, baseUrl);
      const destination = resultUrl.searchParams.get('uddg');
      const parsed = new URL(destination || resultUrl.href);
      if (!['http:', 'https:'].includes(parsed.protocol)) return;

      const hostname = parsed.hostname.toLowerCase();
      if ([...blockedHosts].some((host) => hostname === host || hostname.endsWith(`.${host}`))) return;

      const website = parsed.origin;
      if (seen.has(website)) return;

      seen.add(website);
      candidates.push({ title, website });
    } catch {
      return;
    }
  });

  return candidates;
}

async function searchEndpoint(endpoint, query, count) {
  const url = new URL(endpoint);
  url.searchParams.set('q', query);

  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; LeadAgentBot/1.0)',
      Accept: 'text/html,application/xhtml+xml'
    },
    signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS)
  });

  if (!response.ok) {
    throw new Error(`Search provider returned HTTP ${response.status}.`);
  }

  const html = await response.text();
  const candidates = extractCandidates(html, url, count);
  if (!candidates.length) {
    throw new Error('Search provider returned no company results.');
  }

  return candidates;
}

function isTimeoutError(error) {
  return error?.name === 'TimeoutError' || error?.name === 'AbortError';
}

async function searchCandidates(niche, location, count = 6) {
  const query = `${niche} companies in ${location}`;

  try {
    console.log('[Discovery] Searching:', niche, location);

    // Try both DuckDuckGo result formats at once; the first usable response wins.
    const candidates = await Promise.any(
      SEARCH_ENDPOINTS.map((endpoint) => searchEndpoint(endpoint, query, count))
    );

    console.log('[Discovery] Candidates found:', candidates.length);
    return candidates.slice(0, count);
  } catch (error) {
    const failures = error instanceof AggregateError ? error.errors : [error];
    const timedOut = failures.length > 0 && failures.every(isTimeoutError);
    const searchError = new Error(
      timedOut
        ? 'Company search timed out. Please try again in a moment.'
        : 'Company search is temporarily unavailable. Please try again shortly.'
    );
    searchError.statusCode = timedOut ? 504 : 503;
    searchError.cause = error;

    console.error('[Discovery] Search failed:', failures.map((failure) => failure.message).join('; '));
    throw searchError;
  }
}

module.exports = { searchCandidates };
