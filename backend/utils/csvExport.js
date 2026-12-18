function escapeCsvCell(val) {
  const str = val === null || val === undefined ? '' : String(val);
  return `"${str.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
}

function leadsToCsv(leads) {
  const headers = [
    'ID',
    'Company Name',
    'Website',
    'Contact Email',
    'Niche',
    'Location',
    'Fit Score',
    'Status',
    'Reasoning',
    'Outreach Email'
  ];

  const lines = [headers.map(escapeCsvCell).join(',')];

  for (const lead of leads) {
    lines.push(
      [
        lead.id,
        lead.company_name,
        lead.website,
        lead.contact_email,
        lead.niche,
        lead.location,
        lead.fit_score,
        lead.status,
        lead.reasoning,
        lead.outreach_email
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  return lines.join('\n');
}

module.exports = { leadsToCsv };