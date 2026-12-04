import fs from 'node:fs/promises';
import path from 'node:path';

export const ensureSeedImages = async (uploadDir: string, imageDir = path.resolve('seed/images')) => {
  await fs.mkdir(uploadDir, { recursive: true });
  const files = await fs.readdir(imageDir).catch(() => [] as string[]);
  await Promise.all(
    files
      .filter((file) => file.endsWith('.jpg'))
      .map(async (file) => {
        const target = path.join(uploadDir, `seed-${file}`);
        const exists = await fs.access(target).then(() => true, () => false);
        if (!exists) await fs.copyFile(path.join(imageDir, file), target);
      }),
  );
};
