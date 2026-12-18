function validateDiscoveryPayload(body) {
  const errors = [];
  if (!body.niche || !String(body.niche).trim()) {
    errors.push('niche is required.');
  }
  if (!body.location || !String(body.location).trim()) {
    errors.push('location is required.');
  }
  if (!body.icp || !String(body.icp).trim()) {
    errors.push('icp is required.');
  }
  if (!body.offer || !String(body.offer).trim()) {
    errors.push('offer is required.');
  }
  const count = Number(body.count ?? 5);
  if (Number.isNaN(count) || count < 1 || count > 12) {
    errors.push('count must be between 1 and 12.');
  }
  return errors;
}

function validateQualifyPayload(body) {
  const errors = [];
  if (!body.company_name || !String(body.company_name).trim()) {
    errors.push('company_name is required.');
  }
  if (!body.icp || !String(body.icp).trim()) {
    errors.push('icp is required.');
  }
  if (!body.offer || !String(body.offer).trim()) {
    errors.push('offer is required.');
  }
  return errors;
}

module.exports = { validateDiscoveryPayload, validateQualifyPayload };