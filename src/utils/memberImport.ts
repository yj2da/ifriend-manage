import type { Member } from '../../shared/types';

export type MemberInput = Pick<Member, 'name' | 'department' | 'roleLabel'>;

const DEPT_NAMES: Record<string, Member['department']> = {
  회장단: 'president',
  기획부: 'planning',
  기획: 'planning',
  홍보부: 'pr',
  홍보: 'pr',
  행정부: 'admin',
  행정: 'admin',
  관리번역부: 'translation',
  관리번역: 'translation',
  관번부: 'translation',
  관번: 'translation',
  미션총괄: 'mission',
  미션부: 'mission',
  미션: 'mission',
};
const ROLES = ['회장', '부회장', '부장', '차장', '부원', '총괄'];

const compact = (s: string) => s.replace(/\s/g, '');

/** "기획부", "부장", "기획부장"을 부서와 직책으로 읽습니다. 둘 다 아니면 null입니다. */
function readTag(raw: string): Partial<MemberInput> | null {
  const s = compact(raw);
  if (DEPT_NAMES[s]) return { department: DEPT_NAMES[s] };
  if (s === '회장' || s === '부회장') return { department: 'president', roleLabel: s };
  if (ROLES.includes(s)) return { roleLabel: s };
  const role = ROLES.find((r) => s.endsWith(r) && DEPT_NAMES[s.slice(0, -r.length)]);
  return role ? { department: DEPT_NAMES[s.slice(0, -role.length)], roleLabel: role } : null;
}

/**
 * 한 줄에 한 명씩 읽습니다. 엑셀에서 복사한 표(탭), 쉼표, 띄어쓰기로 나눈 목록을 모두 받습니다.
 * 부서나 직책이 없는 줄은 기본값을 씁니다.
 */
export function parseMembers(text: string, defaults: Omit<MemberInput, 'name'>): MemberInput[] {
  const result: MemberInput[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw
      .replace(/^\s*(?:\d+\s*[.)]|[-•·*])\s*/, '')
      .replace(/미션\s+총괄/g, '미션총괄')
      .trim();
    if (!line) continue;
    const isTable = /[\t,/]/.test(line);
    const cells = line.split(isTable ? /[\t,/]+/ : /\s+/).map((c) => c.trim());
    const found: Partial<MemberInput> = {};
    const names: string[] = [];
    for (const cell of cells) {
      if (!cell || /^[\d\s-]+$/.test(cell)) continue; // 번호, 학번, 전화번호
      const tag = readTag(cell);
      // 표 한 칸에 "기획부 부장"처럼 함께 적힌 경우
      const tags = tag ? [tag] : cell.split(/\s+/).map(readTag);
      if (tags.every(Boolean)) tags.forEach((t) => Object.assign(found, t));
      else names.push(cell);
    }
    // 표에서는 첫 칸만 이름으로 보고, 국적 같은 나머지 칸은 가져오지 않습니다.
    const name = isTable ? names[0] : names.join(' ');
    if (!name || ['이름', '성명', '이름부서', '이름부서직책'].includes(compact(name))) continue;
    result.push({
      name,
      department: found.department || defaults.department,
      roleLabel: found.roleLabel || (found.department === 'president' ? '회장단' : defaults.roleLabel),
    });
  }
  return result;
}
