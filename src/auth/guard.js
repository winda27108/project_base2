const { cekApiKey } = require('./apiKey');
const { verifyToken } = require('./token');

function kirimError(res, status, pesan) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: pesan }));
}

function authorize(req, rolesAllowed) {
  if (!cekApiKey(req)) {
    return { ok: false, status: 401, message: 'API key tidak ada atau salah' };
  }

  const header = req.headers['authorization'] || '';
  const [skema, token] = header.split(' ');
  if (skema !== 'Bearer' || !token) {
    return { ok: false, status: 401, message: 'Token tidak ada' };
  }

  const payload = verifyToken(token);
  if (!payload) {
    return { ok: false, status: 401, message: 'Token tidak valid atau kedaluwarsa' };
  }

  if (!rolesAllowed.includes(payload.role)) {
    return { ok: false, status: 403, message: 'Role tidak berhak mengakses' };
  }

  return { ok: true, user: payload };
}

module.exports = { authorize, kirimError };