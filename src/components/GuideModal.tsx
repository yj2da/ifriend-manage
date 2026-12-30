import React from 'react';
import type { RoleId } from '../../shared/types';
import { BTN, Modal } from './ui';

const STEPS: Record<'president' | 'dept' | 'member', { title: string; desc: string }[]> = {
  president: [
    { title: '명단과 접속코드 준비', desc: 'PC 설정에서 임원 명단을 등록하고 접속코드를 공유하세요. 부원은 명단에 있는 이름으로 로그인합니다.' },
    { title: '이번 달 일정 만들기', desc: '추천 일정을 채택하거나 주요 일정을 등록하면 부서 업무가 함께 만들어집니다. 등록한 주요 일정은 달력에서 눌러 고칠 수 있습니다.' },
    { title: '월별로 공개하기', desc: '새 달은 비공개로 시작합니다. 수정 요청 기간을 정하면 부장까지, 공개하기를 누르면 부원까지 볼 수 있습니다.' },
    { title: '담당자 정하기', desc: '달력이나 업무 리스트에서 업무를 눌러 담당자와 날짜를 정하세요.' },
    { title: '완료 체크하기', desc: '끝난 업무는 업무표에서 동그라미를 눌러 완료로 표시하세요. 마감이 지났는데 완료되지 않으면 지연으로 나옵니다.' },
    { title: '수정 요청 받기', desc: '수정 요청 기간을 열어 두면 부장단이 요청을 보냅니다. 요청함에서 수락하면 바로 반영됩니다.' },
  ],
  dept: [
    { title: '우리 부서 일정 보기', desc: '부서를 고르면 초안, 최종 제출, 업로드 날짜가 달력에 나옵니다. 자물쇠가 있는 달은 부원에게 아직 보이지 않습니다.' },
    { title: '완료 체크하기', desc: '끝난 우리 부서 업무는 업무표에서 동그라미를 눌러 완료로 표시하세요. 수정 요청 기간이 아니어도 됩니다.' },
    { title: '바꿀 내용 요청하기', desc: '수정 요청이 가능한 기간에 우리 부서 업무를 누르면 담당자나 날짜 변경을 요청할 수 있습니다.' },
    { title: '결과 확인하기', desc: '내 요청에서 수락 여부를 볼 수 있습니다. 수락되면 달력에 반영됩니다.' },
  ],
  member: [
    { title: '내 업무 보기', desc: '이름으로 로그인하면 내가 맡은 업무부터 보입니다. 체크를 끄면 전체 업무가 나옵니다. 자물쇠가 있는 달은 회장단이 공개하면 볼 수 있습니다.' },
    { title: '날짜와 마감 확인하기', desc: '달력에서 일정을 누르면 담당자와 마감 시간이 나옵니다.' },
    { title: '피드백 참여하기', desc: '전체 피드백은 모두가 마감 전까지 꼭 참여해 주세요.' },
  ],
};

const TERMS: [string, string][] = [
  ['초안 → 최종', '초안을 먼저 내고, 피드백을 반영해 최종본을 냅니다.'],
  ['전체 피드백', '회장단·부장단·부원 모두 꼭 참여합니다.'],
  ['선택 피드백', '원하는 사람만 참여합니다.'],
  ['1정 / 1소', '1월 정규행사 / 1월 소모임의 줄임말입니다. 숫자는 월입니다.'],
  ['마감 시간', '달력에서 날짜나 업무를 누르면 나옵니다.'],
];

export const GuideModal: React.FC<{ role: RoleId; onClose: () => void }> = ({ role, onClose }) => {
  const steps = STEPS[role === 'president' || role === 'member' ? role : 'dept'];
  return (
    <Modal
      title="이용 방법"
      size="sm"
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className={BTN.primary}>
          확인했어요
        </button>
      }
    >
      <ol className="space-y-4">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-900">
              {i + 1}
            </span>
            <div className="break-keep">
              <h3 className="text-base font-bold text-slate-900">{s.title}</h3>
              <p className="text-sm text-slate-700">{s.desc}</p>
            </div>
          </li>
        ))}
      </ol>
      <section className="border-t border-slate-200 pt-4">
        <h3 className="mb-2 text-base font-bold text-slate-900">자주 나오는 말</h3>
        <dl className="space-y-2 text-sm">
          {TERMS.map(([term, desc]) => (
            <div key={term} className="flex gap-3">
              <dt className="w-24 shrink-0 font-semibold text-slate-900">{term}</dt>
              <dd className="break-keep text-slate-700">{desc}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Modal>
  );
};
