const { config, validateEnv } = require('./config/env');
const { connectDB } = require('./config/db');
const app = require('./app');

validateEnv();

async function startServer() {
  try {
    await connectDB(config.mongoUri);
    console.log('[DB] Connected to MongoDB successfully');

    app.listen(config.port, () => {
      console.log(`[SERVER] PlaceTrack API listening on port ${config.port} (${config.nodeEnv})`);
    });
  } catch (err) {
    console.error('[STARTUP ERROR]', err.message);
    process.exit(1);
  }
}

startServer();
