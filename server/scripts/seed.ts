import path from 'node:path';
import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import { seedDatabase } from './seed-data.js';

const run = async () => {
  await mongoose.connect(env.mongoUri);
  console.log(`Đang seed vào database "${mongoose.connection.name}"...`);
  const result = await seedDatabase(path.resolve('uploads'), path.resolve('seed/images'));
  console.log('Seed xong:', JSON.stringify({ ...result, accounts: undefined }));
  console.table(result.accounts);
  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
