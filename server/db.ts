import { AsyncLocalStorage } from 'node:async_hooks';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AppDatabase } from '../shared/types.ts';
import { createSeedDatabase } from './seed.ts';

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';
const USE_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_SERVICE_KEY);

/** 화면에 그대로 보여 줄 수 있는 DB 오류 */
export class DbError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** 요청 하나가 읽은 데이터. version은 읽은 시점의 updated_at입니다. */
export interface DbContext {
  db: AppDatabase;
  version: string | null;
  dirty: boolean;
}

const requestDb = new AsyncLocalStorage<DbContext>();

function getLocalPath(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(here, '..', 'data', 'schedule-db.json');
}

function applyMigrations(parsed: AppDatabase): { db: AppDatabase; changed: boolean } {
  let changed = false;
  if (!parsed.roles.some((r) => r.role === 'member')) {
    parsed.roles.push({
      role: 'member',
      label: '부원 (열람 전용)',
      department: 'all',
      pin: '9999',
    });
    changed = true;
  }
  const term28 = parsed.terms.find((t) => t.id === '28-1');
  if (!term28) {
    parsed.terms.unshift({
      id: '28-1',
      name: '28기',
      year: 2027,
      semester: 1,
      months: [1, 2, 3, 4, 5, 6],
    });
    parsed.activeTermId = '28-1';
    changed = true;
  } else if (!term28.months.includes(1)) {
    term28.months = [1, 2, 3, 4, 5, 6];
    changed = true;
  }
  const presRole = parsed.roles.find((r) => r.role === 'president');
  if (presRole && presRole.pin === '0000') {
    presRole.pin = '0605';
    changed = true;
  }
  if (parsed.initialPinSetupDone === undefined) {
    parsed.initialPinSetupDone = false;
    changed = true;
  }
  return { db: parsed, changed };
}

async function callSupabase(query: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/rest/v1/app_state${query}`, {
      ...init,
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      signal: AbortSignal.timeout(8000),
    });
  } catch (err) {
    console.error('[DB] Supabase unreachable:', err);
    throw new DbError(503, '데이터베이스에 연결하지 못했습니다. 저장되지 않았으니 잠시 뒤 다시 시도해 주세요.');
  }
  if (!res.ok && res.status !== 409) {
    console.error(`[DB] Supabase error (${res.status}): ${await res.text()}`);
    throw new DbError(503, '데이터베이스가 응답하지 않습니다. 저장되지 않았으니 잠시 뒤 다시 시도해 주세요.');
  }
  return res;
}

interface StateRow {
  data: AppDatabase;
  updated_at: string | null;
}

// 마지막으로 읽은 내용. 버전이 그대로면 다시 받지 않아 자동 새로고침의 전송량을 줄입니다.
let lastRow: StateRow | undefined;

async function readRow(): Promise<StateRow | undefined> {
  const changed = lastRow?.updated_at
    ? `&updated_at=neq.${encodeURIComponent(lastRow.updated_at)}`
    : '';
  const res = await callSupabase(`?id=eq.main${changed}&select=data,updated_at`);
  const row = ((await res.json()) as StateRow[])[0];
  if (row) lastRow = row;
  else if (!changed) return undefined;
  return structuredClone(lastRow);
}

/**
 * 요청에서 쓸 데이터를 읽습니다. 읽지 못하면 오류를 던집니다.
 * 샘플 데이터로 대신하지 않으므로 실제 데이터가 덮어써지지 않습니다.
 */
export async function openDb(): Promise<DbContext> {
  if (!USE_SUPABASE) {
    if (process.env.VERCEL) {
      throw new DbError(503, 'SUPABASE_URL과 SUPABASE_SERVICE_ROLE_KEY 환경 변수를 설정해 주세요.');
    }
    return { db: loadLocalDb(), version: null, dirty: false };
  }
  let row = await readRow();
  if (!row) {
    // 표가 비어 있는 첫 실행. 덮어쓰지 않는 추가(insert)만 하고, 겹치면 먼저 들어간 값을 씁니다.
    await callSupabase('', {
      method: 'POST',
      body: JSON.stringify({
        id: 'main',
        data: createSeedDatabase(),
        updated_at: new Date().toISOString(),
      }),
    });
    row = await readRow();
    if (!row) throw new DbError(503, '데이터베이스를 준비하지 못했습니다.');
  }
  return { db: applyMigrations(row.data).db, version: row.updated_at, dirty: false };
}

/** 바뀐 내용을 저장합니다. 읽은 뒤 다른 사람이 먼저 저장했다면 덮어쓰지 않고 알립니다. */
export async function commitDb(ctx: DbContext): Promise<void> {
  if (!USE_SUPABASE) {
    saveLocalDb(ctx.db);
    ctx.dirty = false;
    return;
  }
  const match = ctx.version ? `eq.${encodeURIComponent(ctx.version)}` : 'is.null';
  const res = await callSupabase(`?id=eq.main&updated_at=${match}&select=updated_at`, {
    method: 'PATCH',
    body: JSON.stringify({ data: ctx.db, updated_at: new Date().toISOString() }),
  });
  const rows = res.ok ? ((await res.json()) as { updated_at: string }[]) : [];
  if (rows.length === 0) {
    throw new DbError(409, '다른 사람이 동시에 저장해서 반영하지 못했습니다. 다시 한 번 저장해 주세요.');
  }
  ctx.version = rows[0].updated_at;
  ctx.dirty = false;
}

function loadLocalDb(): AppDatabase {
  const file = getLocalPath();
  if (!fs.existsSync(file)) {
    const seed = createSeedDatabase();
    saveLocalDb(seed);
    return seed;
  }
  try {
    const { db, changed } = applyMigrations(JSON.parse(fs.readFileSync(file, 'utf-8')) as AppDatabase);
    if (changed) saveLocalDb(db);
    return db;
  } catch (err) {
    console.error('[DB] Local file is unreadable:', err);
    throw new DbError(503, `데이터 파일을 읽지 못했습니다: ${file}`);
  }
}

function saveLocalDb(db: AppDatabase): void {
  const file = getLocalPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmpPath = `${file}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, file);
}

export function runWithDb(ctx: DbContext, fn: () => void): void {
  requestDb.run(ctx, fn);
}

function currentContext(): DbContext {
  const ctx = requestDb.getStore();
  if (!ctx) throw new Error('DB는 /api 요청 안에서만 쓸 수 있습니다.');
  return ctx;
}

export function loadDb(): AppDatabase {
  return currentContext().db;
}

/** 저장할 내용으로 표시합니다. 실제 저장은 응답을 보내기 직전에 끝냅니다(app.ts). */
export function saveDb(db: AppDatabase): void {
  const ctx = currentContext();
  ctx.db = db;
  ctx.dirty = true;
}

export function resetDbToSeed(): AppDatabase {
  const seed = createSeedDatabase();
  saveDb(seed);
  return seed;
}

export function getStorageMode(): 'supabase' | 'local' {
  return USE_SUPABASE ? 'supabase' : 'local';
}
