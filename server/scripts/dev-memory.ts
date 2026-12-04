import path from 'node:path';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
process.env.MONGODB_URI = replSet.getUri('rentora');
process.env.JWT_SECRET ??= 'dev-memory-secret-chi-dung-khi-chay-thu';

const { env } = await import('../src/config/env.js');
const { connectDB } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');
const { seedDatabase } = await import('./seed-data.js');

await connectDB(env.mongoUri);
const result = await seedDatabase(path.resolve('uploads'), path.resolve('seed/images'));
console.log(`Đã seed dữ liệu mẫu: ${result.rooms} phòng, ${result.invoices} hóa đơn`);
console.table(result.accounts);

createApp().listen(env.port, () => {
  console.log(`API (MongoDB trong bộ nhớ) chạy tại http://localhost:${env.port}/api`);
});

const shutdown = async () => {
  await replSet.stop();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
