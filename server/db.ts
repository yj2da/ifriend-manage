import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AppDatabase } from '../shared/types.ts';
import { createSeedDatabase } from './seed.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'schedule-db.json');

export function loadDb(): AppDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedDatabase();
    saveDb(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as AppDatabase;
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
    if (changed) {
      saveDb(parsed);
    }
    return parsed;
  } catch {
    const seed = createSeedDatabase();
    saveDb(seed);
    return seed;
  }
}

export function saveDb(db: AppDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function resetDbToSeed(): AppDatabase {
  const seed = createSeedDatabase();
  saveDb(seed);
  return seed;
}
