import * as esbuild from 'esbuild-wasm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

console.log('[build] Bundling React + TypeScript with esbuild-wasm...');
await esbuild.build({
  entryPoints: [path.join(rootDir, 'src', 'main.tsx')],
  bundle: true,
  format: 'esm',
  minify: true,
  sourcemap: true,
  jsx: 'automatic',
  target: ['es2020'],
  outfile: path.join(distDir, 'app.js'),
  loader: {
    '.css': 'empty',
  },
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});

const html = `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>아이프렌드 업무일정 관리 (i-Friend Scheduler)</title>
    <link
      rel="stylesheet"
      as="style"
      crossorigin
      href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
    />
    <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
    <style>
      html, body {
        max-width: 100%;
        overflow-x: hidden;
        -webkit-text-size-adjust: 100%;
      }
      body {
        font-family: 'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, system-ui, Roboto, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif;
      }
      input[type="date"] {
        min-width: 0 !important;
        max-width: 100% !important;
        box-sizing: border-box;
        -webkit-appearance: none;
        appearance: none;
      }
      input[type="date"]::-webkit-date-and-time-value {
        text-align: left;
      }
      @media (max-width: 767px) {
        input[type="text"], input[type="password"], textarea {
          font-size: 16px;
        }
        input[type="date"] {
          font-size: 14px;
          min-height: 36px;
        }
      }
      .safe-bottom {
        padding-bottom: max(0.375rem, env(safe-area-inset-bottom));
      }
      .print-only {
        display: none;
      }
      @media print {
        @page {
          size: A4 landscape;
          margin: 8mm;
        }
        body {
          background: white !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .no-print {
          display: none !important;
        }
        .print-only {
          display: block !important;
        }
        .print-page {
          page-break-after: always;
          break-after: page;
          page-break-inside: avoid;
          break-inside: avoid;
        }
        .print-page:last-child {
          page-break-after: auto;
          break-after: auto;
        }
      }
    </style>
  </head>
  <body class="bg-slate-50 text-slate-900 antialiased">
    <div id="root"></div>
    <script type="module" src="/app.js?v=${Date.now()}"></script>
  </body>
</html>
`;

fs.writeFileSync(path.join(distDir, 'index.html'), html, 'utf-8');

console.log('[build] Bundling Express server with esbuild-wasm...');
await esbuild.build({
  entryPoints: [path.join(rootDir, 'server', 'index.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  target: ['node20'],
  outfile: path.join(distDir, 'server.mjs'),
});

console.log('[build] Done -> dist/index.html, dist/app.js & dist/server.mjs');
