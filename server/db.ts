import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AppDatabase } from '../shared/types.ts';
import { createSeedDatabase } from './seed.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'schedule-db.json');

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';
const USE_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_SERVICE_KEY);

let cachedDb: AppDatabase | null = null;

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

async function fetchFromSupabase(): Promise<AppDatabase | null> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/app_state?id=eq.main&select=data`, {
    headers: {
      apikey: SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase fetch failed (${res.status}): ${text}`);
  }
  const rows = (await res.json()) as { data: AppDatabase }[];
  return rows.length > 0 ? rows[0].data : null;
}

async function persistToSupabase(db: AppDatabase): Promise<void> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/app_state`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({
      id: 'main',
      data: db,
      updated_at: new Date().toISOString(),
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    console.error(`[DB] Supabase save error (${res.status}): ${text}`);
  }
}

export async function initDb(): Promise<void> {
  if (USE_SUPABASE) {
    try {
      const remote = await fetchFromSupabase();
      if (remote) {
        const { db, changed } = applyMigrations(remote);
        cachedDb = db;
        if (changed) {
          await persistToSupabase(db);
        }
        console.log('[DB] Connected to Supabase (loaded existing state)');
      } else {
        const seed = createSeedDatabase();
        cachedDb = seed;
        await persistToSupabase(seed);
        console.log('[DB] Connected to Supabase (seeded initial state)');
      }
      return;
    } catch (err) {
      console.error('[DB] Supabase init failed, falling back to local file:', err);
    }
  }
  cachedDb = loadLocalDb();
  console.log('[DB] Using local JSON file persistence');
}

function loadLocalDb(): AppDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedDatabase();
    saveLocalDb(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as AppDatabase;
    const { db, changed } = applyMigrations(parsed);
    if (changed) {
      saveLocalDb(db);
    }
    return db;
  } catch {
    const seed = createSeedDatabase();
    saveLocalDb(seed);
    return seed;
  }
}

function saveLocalDb(db: AppDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function loadDb(): AppDatabase {
  if (USE_SUPABASE) {
    if (!cachedDb) {
      cachedDb = createSeedDatabase();
    }
    return cachedDb;
  }
  return loadLocalDb();
}

export function saveDb(db: AppDatabase): void {
  cachedDb = db;
  if (USE_SUPABASE) {
    void persistToSupabase(db);
  } else {
    saveLocalDb(db);
  }
}

export function resetDbToSeed(): AppDatabase {
  const seed = createSeedDatabase();
  saveDb(seed);
  return seed;
}

export function getStorageMode(): 'supabase' | 'local' {
  return USE_SUPABASE ? 'supabase' : 'local';
}
