// Boots the app without MongoDB and checks routing, auth guards and security headers.
process.env.NODE_ENV = 'test';
const http = require('http');
const app = require('../src/app');

const server = http.createServer(app).listen(0, async () => {
  const base = `http://127.0.0.1:${server.address().port}/api/v1`;
  const get = (p, opts) => fetch(base + p, opts);
  const results = [];
  const check = (name, ok) => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); };

  let r = await get('/health');
  check('health returns 200', r.status === 200);
  check('helmet headers present', r.headers.has('x-content-type-options'));
  r = await get('/cart');
  check('cart requires auth (401)', r.status === 401);
  r = await get('/admin/stats', { headers: { Authorization: 'Bearer garbage' } });
  check('invalid token rejected (401)', r.status === 401);
  r = await get('/nope');
  check('unknown route returns JSON 404', r.status === 404 && (await r.json()).success === false);
  r = await get('/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'x', email: 'a@b.c', password: 'short' }) });
  check('weak password rejected (400)', r.status === 400);

  server.close();
  process.exit(results.every(Boolean) ? 0 : 1);
});
