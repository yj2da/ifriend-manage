import type { AppDatabase } from '../../shared/types';
import { api, type AuthSession } from '../api';

export interface BackupSummary {
  fileName: string;
  majorEvents: number;
  tasks: number;
  members: number;
}

/** 서버의 최신 데이터 전체(모든 기수)를 JSON 파일로 내려받습니다. 접속코드는 넣지 않습니다. */
export async function downloadBackup(session: AuthSession): Promise<BackupSummary> {
  const { serverToday, ...db } = await api.getState(session);
  const data: AppDatabase = { ...db, roles: db.roles.map((r) => ({ ...r, pin: '' })) };
  const content = JSON.stringify(
    { app: 'ifriend-manage', version: 1, savedAt: new Date().toISOString(), data },
    null,
    2
  );
  const fileName = `아이프렌드_백업_${serverToday}.json`;
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);

  return {
    fileName,
    majorEvents: data.majorEvents.length,
    tasks: data.tasks.length,
    members: data.members.length,
  };
}

export interface BackupFile {
  fileName: string;
  savedAt: string;
  data: AppDatabase;
}

/** 고른 파일이 이 앱의 백업인지 확인하고 읽습니다. 자세한 검사는 서버가 합니다. */
export async function readBackup(file: File): Promise<BackupFile> {
  let parsed: { app?: string; savedAt?: string; data?: AppDatabase } | null = null;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    // 아래에서 같은 안내를 보여 줍니다.
  }
  const data = parsed?.data;
  if (
    parsed?.app !== 'ifriend-manage' ||
    ![data?.terms, data?.majorEvents, data?.tasks, data?.members].every(Array.isArray)
  ) {
    throw new Error('아이프렌드 백업 파일이 아닙니다. "아이프렌드_백업_날짜.json" 파일을 골라 주세요.');
  }
  return { fileName: file.name, savedAt: parsed.savedAt || '', data: data as AppDatabase };
}
