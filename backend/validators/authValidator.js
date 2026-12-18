function validateRegister(body) {
  const errors = [];
  if (!body.name || String(body.name).trim().length < 2) {
    errors.push('Name must be at least 2 characters.');
  }
  if (!body.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(body.email).trim())) {
    errors.push('Valid email is required.');
  }
  if (!body.password || String(body.password).length < 6) {
    errors.push('Password must be at least 6 characters.');
  }
  return errors;
}

function validateLogin(body) {
  const errors = [];
  if (!body.email || !String(body.email).trim()) {
    errors.push('Email is required.');
  }
  if (!body.password) {
    errors.push('Password is required.');
  }
  return errors;
}

module.exports = { validateRegister, validateLogin };