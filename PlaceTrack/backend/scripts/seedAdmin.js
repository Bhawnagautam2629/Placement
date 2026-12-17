const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const User = require('../models/User');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

async function seedAdmin() {
  const mongoUri = process.env.MONGO_URI;
  const adminName = process.env.ADMIN_NAME || 'Placement Administrator';
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!mongoUri || !adminEmail || !adminPassword) {
    console.error(
      '[SEED ERROR] MONGO_URI, ADMIN_EMAIL, and ADMIN_PASSWORD must be set in backend/.env'
    );
    process.exit(1);
  }

  if (adminPassword.length < 8) {
    console.error('[SEED ERROR] ADMIN_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  await connectDB(mongoUri);

  const normalizedEmail = adminEmail.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    console.log(`[SEED] Admin account already exists for ${normalizedEmail}. Skipping creation.`);
    await mongoose.disconnect();
    return;
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await User.create({
    fullName: adminName.trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'admin',
    isActive: true,
    theme: 'light',
  });

  console.log(`[SEED] Admin account created successfully: ${normalizedEmail}`);
  await mongoose.disconnect();
}

seedAdmin().catch(async (err) => {
  console.error('[SEED ERROR]', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
