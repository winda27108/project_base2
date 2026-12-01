const fs = require('fs');
const path = require('path');
const { verifyPassword } = require('./password');
const { createToken } = require('./token');

const USERS_FILE = path.join(__dirname, '..', 'data', 'users.json');

function login(username, password) {
  if (!username || !password) return null;

  const users = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
  const user = users.find((u) => u.username === username);
  if (!user || !verifyPassword(password, user.password)) return null;

  return { token: createToken(user), expiresIn: 3600, role: user.role };
}

module.exports = { login };