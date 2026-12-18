
async function searchCandidates(niche, location, count = 6) {
  const query = encodeURIComponent(`${niche} companies in ${location}`);
  const url = `https://html.duckduckgo.com/html/?q=${query}`;

  const blockedHosts = [
    'duckduckgo.com',
    'linkedin.com',
    'clutch.co',
    'yelp.com',
    'justdial.com',
    'facebook.com',
    'instagram.com'
  ];

  try {
    console.log('[Discovery] Searching:', niche, location);

    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        'Accept': 'text/html'
      },
      signal: AbortSignal.timeout(10000)
    });

    console.log('[Discovery] HTTP status:', res.status);

    if (!res.ok) {
      throw new Error(`Search returned HTTP ${res.status}`);
    }

    const html = await res.text();

    console.log('[Discovery] HTML length:', html.length);

    const linkRegex =
      /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;

    const candidates = [];
    const seen = new Set();

    let match;

    while ((match = linkRegex.exec(html)) !== null && candidates.length < count * 2) {
      let href = match[1];
      const title = match[2].replace(/<[^>]+>/g, '').trim();

      const uddgMatch = href.match(/uddg=([^&]+)/);

      if (uddgMatch) {
        href = decodeURIComponent(uddgMatch[1]);
      }

      if (!/^https?:\/\//i.test(href)) continue;

      try {
        const parsed = new URL(href);

        if (blockedHosts.some(host => parsed.hostname.includes(host))) {
          continue;
        }

        if (seen.has(parsed.origin)) continue;

        seen.add(parsed.origin);

        candidates.push({
          title,
          website: parsed.origin
        });

      } catch {
        continue;
      }
    }

    console.log('[Discovery] Candidates found:', candidates.length);

    return candidates.slice(0, count);

  } catch (error) {
    console.error('[Discovery] Search failed:', error.message);
    throw error;
  }
}

module.exports = { searchCandidates };
