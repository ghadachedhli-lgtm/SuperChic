require('dotenv').config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/superchic',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:4200',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@superchic.com',
  adminPassword: process.env.ADMIN_PASSWORD || 'ChangeMe123!',
};

if (!env.jwtSecret) {
  if (env.nodeEnv === 'production') throw new Error('JWT_SECRET must be set in production');
  env.jwtSecret = 'dev-only-secret';
}

module.exports = env;
