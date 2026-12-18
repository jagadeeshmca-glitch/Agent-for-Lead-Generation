-- Password for demo@leadgen.local is: Password123!
INSERT INTO users (name, email, password_hash)
VALUES (
  'Demo Founder',
  'demo@leadgen.local',
  '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW'
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO leads (user_id, company_name, website, contact_email, niche, location, fit_score, reasoning, outreach_email, status)
SELECT
  u.id,
  'Northstar Cloud Labs',
  'https://example.com',
  'hello@northstarlabs.example',
  'B2B SaaS',
  'Bengaluru',
  88,
  'Growing SaaS team with active web presence and workflow automation needs.',
  'Hi Northstar team, noticed your product growth in Bengaluru—we help SaaS teams automate lead routing and support workflows.',
  'new'
FROM users u
WHERE u.email = 'demo@leadgen.local'
LIMIT 1;