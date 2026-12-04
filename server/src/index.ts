import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { UPLOAD_DIR } from './middleware/upload.js';
import { ensureSeedImages } from './utils/seedImages.js';

const start = async () => {
  await connectDB(env.mongoUri);
  await ensureSeedImages(UPLOAD_DIR);
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`API đang chạy tại http://localhost:${env.port}/api`);
  });
};

start().catch((error) => {
  console.error('Không khởi động được server:', error);
  process.exit(1);
});
