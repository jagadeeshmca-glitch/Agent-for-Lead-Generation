const ALLOWED_STATUSES = new Set(['new', 'contacted', 'qualified', 'archived']);

function validateCreateLead(body) {
  const errors = [];
  if (!body.company_name || !String(body.company_name).trim()) {
    errors.push('company_name is required.');
  }
  if (!body.website || !String(body.website).trim()) {
    errors.push('website is required.');
  }
  if (body.fit_score !== undefined) {
    const score = Number(body.fit_score);
    if (Number.isNaN(score) || score < 0 || score > 100) {
      errors.push('fit_score must be between 0 and 100.');
    }
  }
  if (body.status && !ALLOWED_STATUSES.has(body.status)) {
    errors.push(`status must be one of: ${Array.from(ALLOWED_STATUSES).join(', ')}`);
  }
  return errors;
}

function validateUpdateLead(body) {
  const errors = [];
  if (body.status !== undefined && !ALLOWED_STATUSES.has(body.status)) {
    errors.push(`status must be one of: ${Array.from(ALLOWED_STATUSES).join(', ')}`);
  }
  if (body.fit_score !== undefined) {
    const score = Number(body.fit_score);
    if (Number.isNaN(score) || score < 0 || score > 100) {
      errors.push('fit_score must be between 0 and 100.');
    }
  }
  return errors;
}

module.exports = { validateCreateLead, validateUpdateLead };