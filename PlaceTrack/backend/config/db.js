const mongoose = require('mongoose');

let resumeBucket = null;

async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI is not configured.');
  }
  const conn = await mongoose.connect(mongoUri, {
    autoIndex: true,
  });
  resumeBucket = new mongoose.mongo.GridFSBucket(conn.connection.db, {
    bucketName: 'resumes',
  });
  return conn;
}

function getResumeBucket() {
  if (!resumeBucket && mongoose.connection.readyState === 1 && mongoose.connection.db) {
    resumeBucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
      bucketName: 'resumes',
    });
  }
  if (!resumeBucket) {
    throw new Error('Database connection not initialized for GridFS.');
  }
  return resumeBucket;
}

module.exports = { connectDB, getResumeBucket };
