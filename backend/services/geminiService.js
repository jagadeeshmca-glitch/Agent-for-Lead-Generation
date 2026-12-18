
const { GoogleGenAI } = require('@google/genai');
const { parseJsonSafe } = require('../utils/helpers');

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in backend/.env');
  }

  const configuredTimeout = Number(process.env.GEMINI_TIMEOUT_MS);
  const timeout = Number.isFinite(configuredTimeout) && configuredTimeout > 0
    ? configuredTimeout
    : 22000;

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout,
      retryOptions: { attempts: 1 }
    }
  });
}

function getModelName() {
  return process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
}

// Discover and qualify multiple leads
async function discoverAndQualifyLeads({
  niche,
  location,
  icp,
  offer,
  count,
  candidates = [],
  scrapedPages = []
}) {
  const ai = getClient();

  const contextItems = candidates.map((c, idx) => {
    const page = scrapedPages[idx] || {};

    return {
      title: c.title,
      website: page.url || c.website,
      foundEmails: page.emails || [],
      pageExcerpt: (page.summary || '').slice(0, 1200)
    };
  });

  const prompt = `
You are a professional B2B lead qualification and outreach agent.

Target Niche: ${niche}
Target Location: ${location}
Ideal Customer Profile (ICP): ${icp}
Offer: ${offer}
Requested Count: ${count}

Candidate sources and scraped website information:
${JSON.stringify(contextItems, null, 2)}

Instructions:
1. Evaluate each supplied company against the ICP.
2. Prioritize companies matching the target niche and location.
3. Use only the supplied company and website information.
4. Never invent company names, websites, or email addresses.
5. Use a discovered email only when it is present in the supplied information.
6. If no email is available, return "Not found".
7. Give each company a fit score between 0 and 100.
8. Generate a short personalized B2B outreach email.
9. Return no more than ${count} leads.

Return ONLY a valid JSON array with these exact keys:
[
  {
    "company_name": "string",
    "website": "https://...",
    "contact_email": "string or Not found",
    "fit_score": 80,
    "reasoning": "1-2 concise sentences explaining ICP fit",
    "outreach_email": "short personalized cold email"
  }
]
`;

  const response = await ai.models.generateContent({
    model: getModelName(),
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      temperature: 0.35
    }
  });

  const parsed = parseJsonSafe(response.text);

  if (!Array.isArray(parsed)) {
    throw new Error('Gemini did not return a valid lead array.');
  }

  return parsed.slice(0, count).map((item) => ({
    company_name: String(item.company_name || 'Unknown Company').trim(),
    website: String(item.website || '').trim(),
    contact_email: String(item.contact_email || 'Not found').trim(),
    fit_score: Math.max(0, Math.min(100, Number(item.fit_score) || 0)),
    reasoning: String(item.reasoning || '').trim(),
    outreach_email: String(item.outreach_email || '').trim()
  }));
}

// Qualify an individual lead
async function qualifySingleLead({
  company_name,
  website,
  content,
  icp,
  offer
}) {
  const ai = getClient();

  const prompt = `
Evaluate this company against the ICP and write a concise outreach email.

Company: ${company_name}
Website: ${website || 'N/A'}
Details: ${content || 'N/A'}
ICP: ${icp}
Offer: ${offer}

Return ONLY a JSON object:
{
  "fit_score": 80,
  "reasoning": "1-2 concise sentences",
  "outreach_email": "short personalized cold email"
}
`;

  const response = await ai.models.generateContent({
    model: getModelName(),
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      temperature: 0.3
    }
  });

  const parsed = parseJsonSafe(response.text);

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Failed to parse qualification response.');
  }

  return {
    fit_score: Math.max(0, Math.min(100, Number(parsed.fit_score) || 0)),
    reasoning: String(parsed.reasoning || '').trim(),
    outreach_email: String(parsed.outreach_email || '').trim()
  };
}

// Generate personalized outreach email
async function generateOutreachEmail({
  company_name,
  website,
  icp,
  offer,
  tone
}) {
  const ai = getClient();

  const prompt = `
Write a short, personalized B2B cold outreach email.

Company: ${company_name}
Website: ${website || 'N/A'}
ICP Context: ${icp}
Offer: ${offer}
Tone: ${tone || 'concise and helpful'}

Return ONLY a JSON object:
{
  "subject": "short subject line",
  "email": "email body"
}
`;

  const response = await ai.models.generateContent({
    model: getModelName(),
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      temperature: 0.5
    }
  });

  const parsed = parseJsonSafe(response.text);

  return {
    subject: String(
      parsed?.subject || `Quick note for ${company_name}`
    ).trim(),
    email: String(parsed?.email || '').trim()
  };
}

module.exports = {
  discoverAndQualifyLeads,
  qualifySingleLead,
  generateOutreachEmail
};
