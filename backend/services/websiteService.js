const cheerio = require('cheerio');
const { normalizeUrl, extractEmails } = require('../utils/helpers');

async function inspectWebsite(rawUrl) {
  const url = normalizeUrl(rawUrl);
  if (!url) {
    return { url: '', summary: '', emails: [] };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; LeadAgentBot/1.0)',
        Accept: 'text/html,application/xhtml+xml'
      },
      redirect: 'follow'
    });

    if (!res.ok) {
      return { url, summary: '', emails: [] };
    }

    const html = await res.text();
    const emails = extractEmails(html);
    const $ = cheerio.load(html);
    $('script, style, nav, footer, noscript').remove();

    const title = $('title').text().trim();
    const metaDesc = $('meta[name="description"]').attr('content') || '';
    const bodyText = $('body').text().replace(/\s+/g, ' ').trim().slice(0, 2200);

    return {
      url: res.url || url,
      summary: `${title} | ${metaDesc} | ${bodyText}`.trim().slice(0, 2400),
      emails
    };
  } catch {
    return { url, summary: '', emails: [] };
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { inspectWebsite };