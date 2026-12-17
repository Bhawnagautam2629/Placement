const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const requiredVars = ['MONGO_URI', 'JWT_SECRET'];

function validateEnv(options = {}) {
  const { skipExit = false } = options;
  const missing = requiredVars.filter((key) => !process.env[key] || process.env[key].trim() === '');
  if (missing.length > 0) {
    const msg = `Missing required environment variables: ${missing.join(', ')}. Please configure backend/.env based on backend/.env.example.`;
    if (skipExit) {
      throw new Error(msg);
    }
    console.error(`[ENV ERROR] ${msg}`);
    process.exit(1);
  }
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 16 && process.env.NODE_ENV === 'production') {
    const msg = 'JWT_SECRET must be at least 16 characters in production.';
    if (skipExit) throw new Error(msg);
    console.error(`[ENV ERROR] ${msg}`);
    process.exit(1);
  }
}

const config = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
};

module.exports = { config, validateEnv };
