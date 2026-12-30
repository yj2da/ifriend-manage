import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import app from './app.ts';
import { getStorageMode } from './db.ts';

// 내 컴퓨터나 일반 서버에서 실행할 때 화면 파일도 함께 제공합니다. (Vercel은 app.ts만 사용)
const here = path.dirname(fileURLToPath(import.meta.url));
const distDir = fs.existsSync(path.resolve(here, 'index.html'))
  ? here
  : path.resolve(here, '..', 'dist');
if (fs.existsSync(distDir)) {
  const noStore = 'no-store, no-cache, must-revalidate';
  app.use(
    express.static(distDir, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) res.setHeader('Cache-Control', noStore);
      },
    })
  );
  app.get('/{*splat}', (_req, res) => {
    res.setHeader('Cache-Control', noStore);
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, () => {
  console.log(`[i-Friend Scheduler] Server listening on http://localhost:${PORT} (storage: ${getStorageMode()})`);
});
