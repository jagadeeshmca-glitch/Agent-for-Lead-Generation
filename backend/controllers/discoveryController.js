
const { pool } = require('../db');
const { validateDiscoveryPayload } = require('../validators/aiValidator');
const { searchCandidates } = require('../services/discoveryService');
const { inspectWebsite } = require('../services/websiteService');
const { discoverAndQualifyLeads } = require('../services/geminiService');

async function runDiscovery(req, res, next) {
  try {
    // 1. Validate request
    const errors = validateDiscoveryPayload(req.body);

    if (errors.length) {
      return res.status(400).json({
        success: false,
        message: errors.join(' ')
      });
    }

    // 2. Read and normalize input
    const niche = String(req.body.niche).trim();
    const location = String(req.body.location).trim();
    const icp = String(req.body.icp).trim();
    const offer = String(req.body.offer).trim();
    const count = Number(req.body.count ?? 5);
    const saveToDb = req.body.saveToDb === true;

    console.log('\n========== DISCOVERY STARTED ==========');
    console.log('[Discovery] Niche:', niche);
    console.log('[Discovery] Location:', location);
    console.log('[Discovery] Requested count:', count);

    // 3. Search for candidate companies
    const candidates = await searchCandidates(niche, location, count);

    console.log('[Discovery] Candidates received:', candidates.length);

    // Stop if no companies are found
    if (!candidates.length) {
      return res.status(502).json({
        success: false,
        message: 'No companies found. Please check the discovery search service.'
      });
    }

    // 4. Inspect candidate websites
    const scrapedPages = await Promise.all(
      candidates.map(async (candidate) => {
        try {
          return await inspectWebsite(candidate.website);
        } catch (error) {
          console.error(
            '[Discovery] Website inspection failed:',
            candidate.website,
            error.message
          );

          return {
            url: candidate.website,
            summary: '',
            emails: []
          };
        }
      })
    );

    console.log('[Discovery] Websites inspected:', scrapedPages.length);

    // 5. Qualify leads using Gemini
    const qualified = await discoverAndQualifyLeads({
      niche,
      location,
      icp,
      offer,
      count,
      candidates,
      scrapedPages
    });

    if (!Array.isArray(qualified)) {
      throw new Error('Gemini returned an invalid lead response.');
    }

    // 6. Sort by fit score
    qualified.sort((a, b) => b.fit_score - a.fit_score);

    console.log('[Discovery] Qualified leads:', qualified.length);

    // 7. Save leads to PostgreSQL if requested
    const savedLeads = [];

    if (saveToDb && req.user && qualified.length) {
      for (const lead of qualified) {
        const inserted = await pool.query(
          `INSERT INTO leads
           (
             user_id,
             company_name,
             website,
             contact_email,
             niche,
             location,
             fit_score,
             reasoning,
             outreach_email,
             status
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'new')
           RETURNING *`,
          [
            req.user.id,
            lead.company_name,
            lead.website,
            lead.contact_email,
            niche,
            location,
            lead.fit_score,
            lead.reasoning,
            lead.outreach_email
          ]
        );

        savedLeads.push(inserted.rows[0]);
      }
    }

    console.log('[Discovery] Saved leads:', savedLeads.length);
    console.log('========== DISCOVERY COMPLETED ==========\n');

    // 8. Return response
    return res.json({
      success: true,
      count: qualified.length,
      savedCount: savedLeads.length,
      leads: saveToDb && req.user ? savedLeads : qualified
    });

  } catch (err) {
    console.error('\n[Discovery] ERROR:', err.message);
    return next(err);
  }
}

module.exports = { runDiscovery };
