const cheerio = require('cheerio');

const SEARCH_TIMEOUT_MS = 9000;
const SEARCH_ENDPOINTS = [
  { name: 'DuckDuckGo Lite', url: 'https://lite.duckduckgo.com/lite/' },
  { name: 'DuckDuckGo HTML', url: 'https://html.duckduckgo.com/html/' },
  { name: 'Bing', url: 'https://www.bing.com/search' },
  { name: 'Google', url: 'https://www.google.com/search' }
];

const blockedHosts = new Set([
  'duckduckgo.com',
  'bing.com',
  'google.com',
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
  const resultLinks = [];

  $('a.result-link, a.result__a, li.b_algo h2 a').each((_, element) => {
    resultLinks.push(element);
  });
  $('h3').each((_, heading) => {
    const link = $(heading).closest('a').get(0);
    if (link) resultLinks.push(link);
  });

  for (const element of resultLinks) {
    if (candidates.length >= count) break;

    const title = $(element).text().trim();
    const href = $(element).attr('href');
    if (!title || !href) continue;

    try {
      const resultUrl = new URL(href, baseUrl);
      let destination =
        resultUrl.searchParams.get('uddg') ||
        resultUrl.searchParams.get('url') ||
        resultUrl.searchParams.get('q');
      const bingDestination = resultUrl.searchParams.get('u');
      if (!destination && bingDestination?.startsWith('a1')) {
        destination = Buffer.from(bingDestination.slice(2), 'base64').toString('utf8');
      }
      const parsed = new URL(destination || resultUrl.href);
      if (!['http:', 'https:'].includes(parsed.protocol)) continue;

      const hostname = parsed.hostname.toLowerCase();
      if ([...blockedHosts].some((host) => hostname === host || hostname.endsWith(`.${host}`))) continue;

      const website = parsed.origin;
      if (seen.has(website)) continue;

      seen.add(website);
      candidates.push({ title, website });
    } catch {
      continue;
    }
  }

  return candidates;
}

async function searchEndpoint(provider, query, count) {
  const url = new URL(provider.url);
  url.searchParams.set('q', query);

  try {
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
  } catch (error) {
    const providerError = new Error(`${provider.name}: ${error.message}`, { cause: error });
    providerError.name = error?.name || 'Error';
    throw providerError;
  }
}

function isTimeoutError(error) {
  return error?.name === 'TimeoutError' || error?.name === 'AbortError';
}

async function searchCandidates(niche, location, count = 6) {
  const query = `${niche} companies in ${location}`;

  try {
    console.log('[Discovery] Searching:', niche, location);

    // Try all providers at once; the first usable result format wins.
    const candidates = await Promise.any(
      SEARCH_ENDPOINTS.map((provider) => searchEndpoint(provider, query, count))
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
