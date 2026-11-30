const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');

connectDB()
  .then(() => app.listen(env.port, () => console.log(`API on http://localhost:${env.port}/api/v1`)))
  .catch((err) => { console.error('Failed to start:', err.message); process.exit(1); });
