import * as esbuild from 'esbuild-wasm';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from 'tailwindcss';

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

// 휴대폰에서 화면이 뜬 뒤 스타일이 바뀌며 밀리지 않도록 CSS를 미리 만들어 둡니다.
console.log('[build] Compiling Tailwind CSS...');
const require = createRequire(import.meta.url);
const themeCss = fs.readFileSync(path.join(rootDir, 'src', 'theme.css'), 'utf-8');
const tailwind = await compile(`@import "tailwindcss";\n${themeCss}`, {
  base: rootDir,
  loadStylesheet: async (id, base) => {
    const file = require.resolve(id === 'tailwindcss' ? 'tailwindcss/index.css' : id);
    return { path: file, base, content: fs.readFileSync(file, 'utf-8') };
  },
});
const sources = ['src', 'shared'].flatMap((dir) =>
  fs
    .readdirSync(path.join(rootDir, dir), { recursive: true })
    .filter((name) => /\.tsx?$/.test(name))
    .map((name) => fs.readFileSync(path.join(rootDir, dir, name), 'utf-8'))
);
// body에 쓰는 클래스는 아래 HTML에만 있어 함께 넣습니다.
const BODY_CLASS = 'bg-slate-50 text-slate-900 antialiased';
const candidates = new Set([BODY_CLASS, ...sources].join(' ').match(/[^<>"'`\s]*[^<>"'`\s:]/g));
const { code: appCss } = await esbuild.transform(tailwind.build([...candidates]), {
  loader: 'css',
  minify: true,
  target: ['safari16', 'chrome111'],
});
fs.writeFileSync(path.join(distDir, 'app.css'), appCss, 'utf-8');

const version = Date.now();

const html = `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>아이프렌드 업무일정 관리 (i-Friend Scheduler)</title>
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/manifest.json" />
    <meta name="apple-mobile-web-app-title" content="아이프렌드" />
    <link
      rel="stylesheet"
      as="style"
      crossorigin
      href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
    />
    <link rel="stylesheet" href="/app.css?v=${version}" />
    <style>
      html, body {
        max-width: 100%;
        overflow-x: clip;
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
      /* 아이폰 전용: 날짜 칸이 block이면 글자가 위로 붙으므로 flex로 세로 가운데에 둡니다. */
      @supports (-webkit-touch-callout: none) {
        input[type="date"] {
          display: flex !important;
          align-items: center;
        }
        input[type="date"]::-webkit-date-and-time-value {
          margin: 0;
        }
      }
      @media (max-width: 767px) {
        /* 아이폰은 16px보다 작은 입력칸을 누르면 화면을 확대해 옆으로 밀립니다. */
        input, select, textarea {
          font-size: 16px !important;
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
  <body class="${BODY_CLASS}">
    <div id="root"></div>
    <script type="module" src="/app.js?v=${version}"></script>
  </body>
</html>
`;

fs.writeFileSync(path.join(distDir, 'index.html'), html, 'utf-8');

// 홈 화면·브라우저 탭 아이콘
const publicDir = path.join(rootDir, 'public');
fs.cpSync(publicDir, distDir, { recursive: true });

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

// Vercel에서는 화면은 정적 파일로, /api만 함수로 배포합니다. (로컬 확인: npm run build -- --vercel)
if (process.env.VERCEL || process.argv.includes('--vercel')) {
  const outDir = path.join(rootDir, '.vercel', 'output');
  const funcDir = path.join(outDir, 'functions', 'api.func');
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outDir, 'static'), { recursive: true });
  fs.mkdirSync(funcDir, { recursive: true });
  for (const file of ['index.html', 'app.js', 'app.css']) {
    fs.copyFileSync(path.join(distDir, file), path.join(outDir, 'static', file));
  }
  fs.cpSync(publicDir, path.join(outDir, 'static'), { recursive: true });
  await esbuild.build({
    entryPoints: [path.join(rootDir, 'server', 'app.ts')],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: ['node22'],
    outfile: path.join(funcDir, 'index.cjs'),
    footer: { js: 'module.exports = module.exports.default;' },
    // import.meta는 로컬 데이터 파일 경로에만 쓰이고, Vercel에서는 그 코드를 실행하지 않습니다.
    logOverride: { 'empty-import-meta': 'silent' },
  });
  const writeJson = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2));
  writeJson(path.join(funcDir, '.vc-config.json'), {
    runtime: 'nodejs22.x',
    handler: 'index.cjs',
    launcherType: 'Nodejs',
    shouldAddHelpers: false,
    regions: ['icn1'],
    maxDuration: 30,
  });
  writeJson(path.join(outDir, 'config.json'), {
    version: 3,
    routes: [
      { src: '^/api(?:/.*)?$', dest: '/api' },
      { handle: 'filesystem' },
      { src: '/.*', dest: '/index.html' },
    ],
    // 하루 한 번 DB를 읽어 Supabase 무료 프로젝트가 미사용으로 멈추는 일을 줄입니다.
    crons: [{ path: '/api/health', schedule: '0 18 * * *' }],
  });
  console.log('[build] Done -> .vercel/output');
}

console.log('[build] Done -> dist/index.html, dist/app.js & dist/server.mjs');
