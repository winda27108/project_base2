const crypto = require('crypto');
const config = require('../config');

function cekApiKey(req) {
  const key = req.headers['x-api-key'];
  if (!key || !config.API_KEY) return false;

  const given = Buffer.from(String(key));
  const expected = Buffer.from(config.API_KEY);
  if (given.length !== expected.length) return false;
  return crypto.timingSafeEqual(given, expected);
}

module.exports = { cekApiKey };