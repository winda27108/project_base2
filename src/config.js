const fs = require('fs');
const path = require('path');

const envFile = path.join(__dirname, '..', '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i > 0) process.env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
}

module.exports = {
  PORT: process.env.PORT || 3000,
  OPENWEATHER_KEY: process.env.OPENWEATHER_KEY,
  API_KEY: process.env.API_KEY,
  TOKEN_SECRET: process.env.TOKEN_SECRET,
};