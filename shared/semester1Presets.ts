import type { MajorEvent, TaskItem } from './types';

export interface MonthlyRecommendationBundle {
  month: number;
  headline: string;
  summary: string;
  majorEvents: Omit<MajorEvent, 'id' | 'termId'>[];
  tasks: Omit<TaskItem, 'id' | 'termId'>[];
}

export function getSemester1Preset(
  year: number,
  month: number
): MonthlyRecommendationBundle | null {
  const d = (m: number, day: number) =>
    `${year}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  if (month === 1) {
    return {
      month: 1,
      headline: '1월 회장단 초기 세팅 · 신입 임원 모집 & 참가자 모집 준비',
      summary: '새 기수 회장단 초기 세팅 추천 일정입니다 — 임원 모집·면접·OT, 인수인계 및 참가자 모집 준비 일정을 채택해 관리하세요.',
      majorEvents: [
        { type: 'meeting', title: '회장단 인수인계 및 1학기 계획 회의', date: d(1, 5), showOnAllDepts: true, presidentOnly: true },
        { type: 'special', title: '신입 임원 모집 기간', shortTag: '임원모집', date: d(1, 8), endDate: d(1, 16), showOnAllDepts: true, presidentOnly: true },
        { type: 'special', title: '신입 임원 면접', shortTag: '임원면접', date: d(1, 18), endDate: d(1, 20), showOnAllDepts: true, presidentOnly: true },
        { type: 'meeting', title: '신입 임원 합격 발표 & 첫 전체 OT', date: d(1, 25), showOnAllDepts: true },
        { type: 'special', title: '참가자 모집 시작', shortTag: '참가모집', date: d(1, 27), showOnAllDepts: true },
      ],
      tasks: [
        // 회장단 (회장단 로그인 시에만 표시)
        { eventName: '신입 임원 모집', shortEventTag: '임원면접', department: 'president', title: '면접 평가표 및 진행 대본 작성', assignee: '미배정', feedbackType: 'none', finalDate: d(1, 16), finalTime: '23:59', presidentOnly: true },
        { eventName: '회장단 초기 세팅', shortEventTag: '세팅', department: 'president', title: '1학기 전체 로드맵 및 부서별 업무 배정안', assignee: '미배정', feedbackType: 'none', finalDate: d(1, 24), finalTime: '23:59', presidentOnly: true },
        { eventName: '참가자 모집', shortEventTag: '참가모집', department: 'president', title: '참가자 면접 대본 및 모집 일정 최종 확정', assignee: '미배정', feedbackType: 'none', finalDate: d(1, 26), finalTime: '18:00', presidentOnly: true },
        // 홍보부
        { eventName: '신입 임원 모집', shortEventTag: '임원모집', department: 'pr', title: '임원 모집 카드뉴스, 홍보글', assignee: '미배정', draftDate: d(1, 6), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(1, 7), finalTime: '23:59', uploadDate: d(1, 8), uploadNote: 'SNS, 에브리타임', presidentOnly: true },
        { eventName: '참가자 모집', shortEventTag: '참가모집', department: 'pr', title: '참가자 모집 카드뉴스, 홍보글', assignee: '미배정', draftDate: d(1, 24), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(1, 26), finalTime: '18:00', uploadDate: d(1, 27), uploadNote: 'SNS, 에브리타임' },
        // 행정부
        { eventName: '신입 임원 모집', shortEventTag: '임원모집', department: 'admin', title: '임원 모집 구글폼 & 면접 시간표 제작', assignee: '미배정', feedbackType: 'none', finalDate: d(1, 8), finalTime: '12:00', presidentOnly: true },
        { eventName: '회장단 초기 세팅', shortEventTag: '세팅', department: 'admin', title: '1학기 예산안 및 동방 인수인계 정리', assignee: '미배정', feedbackType: 'none', finalDate: d(1, 25), finalTime: '18:00', presidentOnly: true },
        { eventName: '참가자 모집', shortEventTag: '참가모집', department: 'admin', title: '참가자 모집 구글폼 & 면접 장소 대관', assignee: '미배정', feedbackType: 'none', finalDate: d(1, 26), finalTime: '23:59' },
        // 기획부
        { eventName: '회장단 초기 세팅', shortEventTag: '세팅', department: 'planning', title: '1학기 월별 정규행사 가안 및 대관 계획', assignee: '미배정', feedbackType: 'none', finalDate: d(1, 28), finalTime: '23:59', presidentOnly: true },
        // 관리번역부
        { eventName: '회장단 초기 세팅', shortEventTag: '세팅', department: 'translation', title: '유학생 OT 및 언어권별 모집 일정 초안', assignee: '미배정', feedbackType: 'none', finalDate: d(1, 29), finalTime: '23:59', presidentOnly: true },
      ],
    };
  }

  if (month === 2) {
    return {
      month: 2,
      headline: '2월 학기 시작 · 참가자/유학생 OT & 모집 준비',
      summary: '26기 2월 회의록 기반 — 면접, 참가자 OT, 유학생 OT, 유학생 모집 및 3월 기획안 추천 일정입니다.',
      majorEvents: [
        { type: 'special', title: '참가자 면접', date: d(2, 5), endDate: d(2, 7), location: '향파관', showOnAllDepts: true },
        { type: 'meeting', title: '1차 정기 회의', date: d(2, 4), showOnAllDepts: true },
        { type: 'meeting', title: '2차 정기 회의', date: d(2, 11), showOnAllDepts: true },
        { type: 'regular_event', title: '참가자 OT', shortTag: '참OT', date: d(2, 24), location: '대회의실', showOnAllDepts: true },
        { type: 'special', title: '유학생 OT', shortTag: '유OT', date: d(2, 27), showOnAllDepts: true },
      ],
      tasks: [
        // 회장단 (26기 회의록 기반 · 회장단 전용)
        { eventName: '참가자 OT', shortEventTag: '참OT', department: 'president', title: '1부 대본', assignee: '미배정', feedbackType: 'none', finalDate: d(2, 19), finalTime: '18:00', presidentOnly: true },
        { eventName: '유학생 OT', shortEventTag: '유OT', department: 'president', title: '유학생 OT 대본', assignee: '미배정', feedbackType: 'none', finalDate: d(2, 22), finalTime: '23:59', presidentOnly: true },
        // 기획부
        { eventName: '참가자 OT', shortEventTag: '참OT', department: 'planning', title: 'OT 기획안', assignee: '미배정', draftDate: d(2, 11), draftTime: '23:59', feedbackType: 'all', feedbackTime: '18:00', finalDate: d(2, 12), finalTime: '23:59' },
        { eventName: '참가자 OT', shortEventTag: '참OT', department: 'planning', title: '2부 PPT', assignee: '미배정', draftDate: d(2, 14), draftTime: '23:59', feedbackType: 'all', feedbackTime: '18:00', finalDate: d(2, 16), finalTime: '18:00' },
        { eventName: '참가자 OT', shortEventTag: '참OT', department: 'planning', title: '2부 대본', assignee: '미배정', feedbackType: 'none', finalDate: d(2, 19), finalTime: '18:00' },
        { eventName: '참가자 OT', shortEventTag: '참OT', department: 'planning', title: '임원역할표', assignee: '미배정', feedbackType: 'none', finalDate: d(2, 19), finalTime: '18:00' },
        { eventName: '3월 정규행사 (오프닝)', shortEventTag: '3정', department: 'planning', title: '기획안', assignee: '미배정', draftDate: d(2, 25), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(2, 26), finalTime: '18:00' },
        // 홍보부
        { eventName: '참가자 OT', shortEventTag: '참OT', department: 'pr', title: '1부 PPT', assignee: '미배정', draftDate: d(2, 14), draftTime: '23:59', feedbackType: 'all', feedbackTime: '18:00', finalDate: d(2, 16), finalTime: '18:00' },
        { eventName: '유학생 OT', shortEventTag: '유OT', department: 'pr', title: '유학생 OT PPT', assignee: '미배정', draftDate: d(2, 18), draftTime: '23:59', feedbackType: 'all', feedbackTime: '18:00', finalDate: d(2, 19), finalTime: '23:59', uploadDate: d(2, 23), uploadNote: '번역본 공지방' },
        { eventName: '참가자 OT', shortEventTag: '참OT', department: 'pr', title: '(결과) 포토앨범, 결과글', assignee: '미배정', draftDate: d(2, 25), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(2, 26), finalTime: '18:00', uploadNote: '공지방, SNS, 참가자방' },
        { eventName: '3월 소모임', shortEventTag: '3소', department: 'pr', title: '기획안', assignee: '미배정', draftDate: d(2, 25), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(2, 26), finalTime: '18:00' },
        { eventName: '유학생 모집', shortEventTag: '모집', department: 'pr', title: '유학생 모집 QR 업로드', assignee: '미배정', feedbackType: 'none', finalDate: d(2, 27), finalTime: '14:30', uploadNote: 'SNS' },
        { eventName: '유학생 OT', shortEventTag: '유OT', department: 'pr', title: '(결과) 포토앨범, 결과글', assignee: '미배정', draftDate: d(2, 28), draftTime: '23:59', feedbackType: 'all', feedbackTime: '18:00', finalDate: d(3, 1), finalTime: '23:59', uploadNote: '공지방, SNS' },
        // 관리번역부
        { eventName: '참가자 OT', shortEventTag: '참OT', department: 'translation', title: '참가자 조 편성', assignee: '미배정', feedbackType: 'none', finalDate: d(2, 18), finalTime: '23:59' },
        { eventName: '유학생 OT', shortEventTag: '유OT', department: 'translation', title: '유학생 OT PPT 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(2, 21), finalTime: '23:59' },
        { eventName: '유학생 모집', shortEventTag: '모집', department: 'translation', title: '언어권별 오픈채팅방·QR 및 모집글 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(2, 22), finalTime: '23:59' },
        { eventName: '유학생 OT', shortEventTag: '유OT', department: 'translation', title: '유학생 OT 대본 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(2, 24), finalTime: '23:59' },
        // 행정부
        { eventName: '2월 행정', shortEventTag: '행정', department: 'admin', title: '1차 임원 회의록 업로드', assignee: '미배정', feedbackType: 'none', finalDate: d(2, 5), finalTime: '12:00' },
        { eventName: '2월 행정', shortEventTag: '행정', department: 'admin', title: '2차 임원 회의록 업로드', assignee: '미배정', feedbackType: 'none', finalDate: d(2, 12), finalTime: '12:00' },
        { eventName: '2월 행정', shortEventTag: '행정', department: 'admin', title: '3차 임원 회의록 업로드', assignee: '미배정', feedbackType: 'none', finalDate: d(2, 25), finalTime: '12:00' },
      ],
    };
  }

  if (month === 3) {
    return {
      month: 3,
      headline: '3월 오프닝 세레머니 · 3월 소모임 · I-CONNECT · 4월 준비',
      summary: '26기 3월 회의록 기반 — 오프닝 세레머니, 유학생 조 편성, 소모임, 아이커넥트 및 4월 행사 준비 추천 일정입니다.',
      majorEvents: [
        { type: 'meeting', title: '정규 회의', date: d(3, 3), showOnAllDepts: true },
        { type: 'meeting', title: '정규 회의', date: d(3, 10), showOnAllDepts: true },
        { type: 'regular_event', title: '3월 정규행사 (오프닝 세레머니)', shortTag: '3정', date: d(3, 17), location: '대학극장', showOnAllDepts: true },
        { type: 'small_group', title: '3월 소모임', shortTag: '3소', date: d(3, 16), endDate: d(3, 29), showOnAllDepts: false },
        { type: 'special', title: 'I-CONNECT 활동', shortTag: '아커', date: d(3, 23), endDate: d(3, 30), showOnAllDepts: true },
        { type: 'meeting', title: '정규 회의', date: d(3, 24), showOnAllDepts: true },
        { type: 'meeting', title: '정규 회의', date: d(3, 31), showOnAllDepts: true },
      ],
      tasks: [
        // 회장단 (26기 회의록 I-CONNECT 총괄 · 회장단 전용)
        { eventName: 'I-CONNECT', shortEventTag: '아커', department: 'president', title: '유학생 고민 모집글·카드뉴스 업로드', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 16), finalTime: '23:59', presidentOnly: true },
        { eventName: 'I-CONNECT', shortEventTag: '아커', department: 'president', title: '참가자 고민 모집글 업로드', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 20), finalTime: '18:00', presidentOnly: true },
        { eventName: 'I-CONNECT', shortEventTag: '아커', department: 'president', title: '유학생·참가자 매칭 발표글 업로드', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 22), finalTime: '18:00', presidentOnly: true },
        { eventName: '3월 마감', shortEventTag: '마감', department: 'president', title: '3월 임원 활동보고서 취합', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 31), finalTime: '23:59', presidentOnly: true },
        // 기획부
        { eventName: '3월 정규행사 (오프닝)', shortEventTag: '3정', department: 'planning', title: '대본', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 7), finalTime: '23:59' },
        { eventName: '3월 정규행사 (오프닝)', shortEventTag: '3정', department: 'planning', title: '임원역할표', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 15), finalTime: '18:00' },
        { eventName: '4월 정규행사 (핑크캠퍼스)', shortEventTag: '4정', department: 'planning', title: '기획안', assignee: '미배정', draftDate: d(3, 15), draftTime: '23:59', feedbackType: 'all', feedbackTime: '18:00', finalDate: d(3, 16), finalTime: '23:59' },
        { eventName: '4월 정규행사 (핑크캠퍼스)', shortEventTag: '4정', department: 'planning', title: '임원역할표', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 29), finalTime: '23:59' },
        // 홍보부
        { eventName: '3월 정규행사 (오프닝)', shortEventTag: '3정', department: 'pr', title: '카드뉴스, 홍보글', assignee: '미배정', draftDate: d(3, 2), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(3, 3), finalTime: '23:59', uploadDate: d(3, 7), uploadNote: 'SNS, 참가자, 유학생방' },
        { eventName: '3월 달력', shortEventTag: '3달력', department: 'pr', title: '달력', assignee: '미배정', draftDate: d(3, 4), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(3, 5), finalTime: '18:00', uploadNote: '공지방, SNS' },
        { eventName: '유학생 픽업서비스', shortEventTag: '픽업', department: 'pr', title: '(결과) 포토앨범, 결과글', assignee: '미배정', draftDate: d(3, 7), draftTime: '23:59', feedbackType: 'all', feedbackTime: '18:00', finalDate: d(3, 9), finalTime: '12:00' },
        { eventName: '3월 소모임', shortEventTag: '3소', department: 'pr', title: '카드뉴스, 홍보글', assignee: '미배정', draftDate: d(3, 12), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(3, 13), finalTime: '23:59', uploadDate: d(3, 16), uploadNote: 'SNS, 참가자, 유학생방' },
        { eventName: '3월 정규행사 (오프닝)', shortEventTag: '3정', department: 'pr', title: '(결과) 포토앨범, 결과글', assignee: '미배정', draftDate: d(3, 20), draftTime: '23:59', feedbackType: 'all', feedbackTime: '18:00', finalDate: d(3, 21), finalTime: '23:59', uploadDate: d(3, 23), uploadNote: 'SNS, 참가자, 유학생방' },
        { eventName: '4월 소모임', shortEventTag: '4소', department: 'pr', title: '기획안', assignee: '미배정', draftDate: d(3, 23), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(3, 24), finalTime: '23:59' },
        { eventName: '4월 정규행사 (핑크캠퍼스)', shortEventTag: '4정', department: 'pr', title: '카드뉴스, 홍보글', assignee: '미배정', draftDate: d(3, 25), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(3, 26), finalTime: '18:00', uploadDate: d(3, 27), uploadNote: 'SNS, 참가자, 유학생방' },
        { eventName: '4월 소모임', shortEventTag: '4소', department: 'pr', title: '카드뉴스, 홍보글', assignee: '미배정', draftDate: d(3, 28), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(3, 29), finalTime: '23:59', uploadDate: d(3, 31), uploadNote: 'SNS, 참가자, 유학생방' },
        { eventName: '3월 소모임', shortEventTag: '3소', department: 'pr', title: '우수조 투표/결과 발표', assignee: '미배정', draftDate: d(3, 29), draftTime: '18:00', feedbackType: 'none', finalDate: d(3, 31), finalTime: '18:00', uploadNote: 'SNS, 참가자방' },
        { eventName: '4월 달력', shortEventTag: '4달력', department: 'pr', title: '달력', assignee: '미배정', draftDate: d(3, 30), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(3, 31), finalTime: '18:00', uploadNote: '공지방, SNS' },
        // 행정부 (현수막·배너 행정부 기준)
        { eventName: '3월 행정', shortEventTag: '행정', department: 'admin', title: '벌금 통장 개설', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 1), finalTime: '18:00' },
        { eventName: '3월 정규행사 (오프닝)', shortEventTag: '3정', department: 'admin', title: '현수막', assignee: '미배정', draftDate: d(3, 2), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(3, 3), finalTime: '18:00' },
        { eventName: '3월 정규행사 (오프닝)', shortEventTag: '3정', department: 'admin', title: '상품 수령서', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 16), finalTime: '18:00' },
        { eventName: '4월 정규행사 (핑크캠퍼스)', shortEventTag: '4정', department: 'admin', title: '배너/현수막', assignee: '미배정', draftDate: d(3, 25), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(3, 26), finalTime: '18:00' },
        { eventName: '4월 정규행사 (핑크캠퍼스)', shortEventTag: '4정', department: 'admin', title: '임원 상주시간표', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 25), finalTime: '23:59' },
        // 관리번역부
        { eventName: '3월 정규행사 (오프닝)', shortEventTag: '3정', department: 'translation', title: '홍보글 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 4), finalTime: '23:59' },
        { eventName: '유학생 모집', shortEventTag: '모집', department: 'translation', title: '유학생 모집 마감 및 명단 작성', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 7), finalTime: '23:59' },
        { eventName: '유학생 모집', shortEventTag: '조편성', department: 'translation', title: '유학생 포함 조 편성', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 9), finalTime: '23:59' },
        { eventName: '3월 정규행사 (오프닝)', shortEventTag: '3정', department: 'translation', title: '수요조사 글', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 11), finalTime: '18:00' },
        { eventName: '3월 소모임', shortEventTag: '3소', department: 'translation', title: '홍보글 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 14), finalTime: '23:59' },
        { eventName: '3월 정규행사 (오프닝)', shortEventTag: '3정', department: 'translation', title: '결과글 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 22), finalTime: '23:59' },
        { eventName: '4월 정규행사 (핑크캠퍼스)', shortEventTag: '4정', department: 'translation', title: '홍보글 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 26), finalTime: '23:59' },
        { eventName: '4월 소모임', shortEventTag: '4소', department: 'translation', title: '홍보글 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 30), finalTime: '23:59' },
        { eventName: '3월 소모임', shortEventTag: '3소', department: 'translation', title: '참여자 명단 조사', assignee: '미배정', feedbackType: 'none', finalDate: d(3, 31), finalTime: '18:00' },
      ],
    };
  }

  if (month === 4) {
    return {
      month: 4,
      headline: '4월 핑크캠퍼스 부스 · 중간고사 · 5월 대동제/정규행사 준비',
      summary: '26기 4월 회의록 기반 — 핑크캠퍼스 부스, 4월 소모임, 중간고사 기간 및 5월 대동제·정규행사 기획 추천 일정입니다.',
      majorEvents: [
        { type: 'regular_event', title: '4월 정규행사 (핑크캠퍼스 부스)', shortTag: '4정', date: d(4, 1), location: '백경광장', showOnAllDepts: true },
        { type: 'small_group', title: '4월 소모임', shortTag: '4소', date: d(4, 1), endDate: d(4, 21), showOnAllDepts: false },
        { type: 'exam', title: '중간고사 (회의 휴무)', date: d(4, 14), endDate: d(4, 21), showOnAllDepts: true },
        { type: 'meeting', title: '정규 회의', date: d(4, 28), showOnAllDepts: true },
      ],
      tasks: [
        // 회장단 (회장단 전용)
        { eventName: '4월 운영', shortEventTag: '운영', department: 'president', title: '5월 업무 달력 초안 검토 및 배정', assignee: '미배정', feedbackType: 'none', finalDate: d(4, 27), finalTime: '23:59', presidentOnly: true },
        // 기획부
        { eventName: '5월 대동제 (International Day)', shortEventTag: '대동제', department: 'planning', title: '부스 기획안', assignee: '미배정', draftDate: d(4, 11), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(4, 12), finalTime: '23:59' },
        { eventName: '5월 정규행사', shortEventTag: '5정', department: 'planning', title: '기획안', assignee: '미배정', draftDate: d(4, 28), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(4, 29), finalTime: '23:59' },
        // 홍보부
        { eventName: '4월 정규행사 (핑크캠퍼스)', shortEventTag: '4정', department: 'pr', title: '(결과) 포토앨범, 결과글', assignee: '미배정', draftDate: d(4, 4), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(4, 5), finalTime: '18:00', uploadDate: d(4, 6), uploadNote: 'SNS, 참가자, 유학생방' },
        { eventName: '4월 소모임', shortEventTag: '4소', department: 'pr', title: '우수조 투표 업로드', assignee: '미배정', feedbackType: 'none', finalDate: d(4, 21), finalTime: '23:59' },
        { eventName: '4월 소모임', shortEventTag: '4소', department: 'pr', title: '우수조 카드뉴스, 발표글', assignee: '미배정', draftDate: d(4, 27), draftTime: '23:59', feedbackType: 'all', feedbackTime: '18:00', finalDate: d(4, 30), finalTime: '12:00', uploadNote: 'SNS, 참가자방' },
        { eventName: '5월 소모임', shortEventTag: '5소', department: 'pr', title: '기획안', assignee: '미배정', draftDate: d(4, 29), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(4, 30), finalTime: '23:59' },
        { eventName: '5월 달력', shortEventTag: '5달력', department: 'pr', title: '달력', assignee: '미배정', draftDate: d(4, 30), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(5, 1), finalTime: '12:00', uploadNote: '공지방, SNS' },
        // 행정부
        { eventName: '3월 벌금', shortEventTag: '3벌금', department: 'admin', title: '벌금 집계 내역서', assignee: '미배정', feedbackType: 'none', finalDate: d(4, 2), finalTime: '23:59' },
        // 관리번역부
        { eventName: '4월 정규행사 (핑크캠퍼스)', shortEventTag: '4정', department: 'translation', title: '결과글 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(4, 5), finalTime: '23:59' },
        { eventName: '4월 소모임', shortEventTag: '4소', department: 'translation', title: '참여자 명단 조사', assignee: '미배정', feedbackType: 'none', finalDate: d(4, 30), finalTime: '23:59' },
      ],
    };
  }

  if (month === 5) {
    return {
      month: 5,
      headline: '5월 대동제 International Day · 5월 정규행사 · 6월 클로징 준비',
      summary: '26기 5월 회의록 기반 — 대동제 부스, 5월 정규행사, 5월 소모임 및 6월 클로징 세레머니 준비 추천 일정입니다.',
      majorEvents: [
        { type: 'meeting', title: '정규 회의', date: d(5, 5), showOnAllDepts: true },
        { type: 'small_group', title: '5월 소모임', shortTag: '5소', date: d(5, 6), endDate: d(5, 27), showOnAllDepts: false },
        { type: 'special', title: 'International Day (대동제 부스)', shortTag: '대동제', date: d(5, 14), showOnAllDepts: true },
        { type: 'regular_event', title: '5월 정규행사', shortTag: '5정', date: d(5, 19), location: '농구장', showOnAllDepts: true },
        { type: 'meeting', title: '정규 회의', date: d(5, 26), showOnAllDepts: true },
      ],
      tasks: [
        // 회장단 (회장단 전용)
        { eventName: '5월 운영', shortEventTag: '운영', department: 'president', title: '4월 임원 활동보고서 취합', assignee: '미배정', feedbackType: 'none', finalDate: d(5, 3), finalTime: '23:59', presidentOnly: true },
        { eventName: '5월 운영', shortEventTag: '운영', department: 'president', title: '차기 기수 연임 여부 조사', assignee: '미배정', feedbackType: 'none', finalDate: d(5, 26), finalTime: '18:00', presidentOnly: true },
        // 기획부
        { eventName: '5월 정규행사', shortEventTag: '5정', department: 'planning', title: '대본', assignee: '미배정', feedbackType: 'none', finalDate: d(5, 3), finalTime: '18:00' },
        { eventName: '5월 정규행사', shortEventTag: '5정', department: 'planning', title: '임원역할표', assignee: '미배정', feedbackType: 'none', finalDate: d(5, 10), finalTime: '18:00' },
        { eventName: '5월 대동제 (International Day)', shortEventTag: '대동제', department: 'planning', title: '임원역할표', assignee: '미배정', feedbackType: 'none', finalDate: d(5, 13), finalTime: '12:00' },
        { eventName: '6월 정규행사 (클로징)', shortEventTag: '6정', department: 'planning', title: '기획안', assignee: '미배정', draftDate: d(5, 30), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(6, 1), finalTime: '18:00' },
        // 홍보부
        { eventName: '5월 소모임', shortEventTag: '5소', department: 'pr', title: '카드뉴스, 홍보글', assignee: '미배정', draftDate: d(5, 4), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(5, 5), finalTime: '18:00', uploadDate: d(5, 6), uploadNote: 'SNS, 참가자, 유학생방' },
        { eventName: '5월 대동제 (International Day)', shortEventTag: '대동제', department: 'pr', title: '카드뉴스, 홍보글', assignee: '미배정', draftDate: d(5, 6), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(5, 7), finalTime: '23:59', uploadDate: d(5, 9), uploadNote: 'SNS, 참가자, 유학생방' },
        { eventName: '5월 정규행사', shortEventTag: '5정', department: 'pr', title: '카드뉴스, 홍보글', assignee: '미배정', draftDate: d(5, 9), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(5, 10), finalTime: '18:00', uploadDate: d(5, 11), uploadNote: 'SNS, 참가자, 유학생방' },
        { eventName: '5월 대동제 (International Day)', shortEventTag: '대동제', department: 'pr', title: '(결과) 포토앨범', assignee: '미배정', draftDate: d(5, 17), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(5, 18), finalTime: '18:00', uploadDate: d(5, 19), uploadNote: 'SNS, 참가자, 유학생방' },
        { eventName: '5월 정규행사', shortEventTag: '5정', department: 'pr', title: '(결과) 포토앨범', assignee: '미배정', draftDate: d(5, 23), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(5, 24), finalTime: '18:00', uploadDate: d(5, 25), uploadNote: 'SNS, 참가자, 유학생방' },
        { eventName: '5월 소모임', shortEventTag: '5소', department: 'pr', title: '우수조 투표/결과 발표', assignee: '미배정', draftDate: d(5, 28), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(5, 30), finalTime: '12:00', uploadNote: 'SNS, 참가자방' },
        { eventName: '6월 소모임', shortEventTag: '6소', department: 'pr', title: '기획안', assignee: '미배정', draftDate: d(5, 27), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(5, 28), finalTime: '23:59' },
        { eventName: '6월 달력', shortEventTag: '6달력', department: 'pr', title: '달력', assignee: '미배정', draftDate: d(5, 28), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(5, 29), finalTime: '12:00', uploadNote: '공지방, SNS' },
        { eventName: '6월 소모임', shortEventTag: '6소', department: 'pr', title: '카드뉴스, 홍보글', assignee: '미배정', draftDate: d(5, 29), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(5, 30), finalTime: '18:00', uploadDate: d(5, 31), uploadNote: 'SNS, 참가자, 유학생방' },
        // 행정부
        { eventName: '4월 벌금', shortEventTag: '4벌금', department: 'admin', title: '벌금 집계 내역서', assignee: '미배정', feedbackType: 'none', finalDate: d(5, 2), finalTime: '12:00' },
        { eventName: '5월 정규행사', shortEventTag: '5정', department: 'admin', title: '현수막', assignee: '미배정', draftDate: d(5, 2), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(5, 3), finalTime: '18:00' },
        { eventName: '5월 대동제 (International Day)', shortEventTag: '대동제', department: 'admin', title: '임원 상주시간표', assignee: '미배정', feedbackType: 'none', finalDate: d(5, 11), finalTime: '23:59' },
        { eventName: '5월 정규행사', shortEventTag: '5정', department: 'admin', title: '상품 수령서', assignee: '미배정', feedbackType: 'none', finalDate: d(5, 18), finalTime: '23:59' },
        // 관리번역부
        { eventName: '5월 소모임', shortEventTag: '5소', department: 'translation', title: '홍보글 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(5, 5), finalTime: '23:59' },
        { eventName: '5월 대동제 (International Day)', shortEventTag: '대동제', department: 'translation', title: '홍보글 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(5, 8), finalTime: '23:59' },
        { eventName: '5월 정규행사', shortEventTag: '5정', department: 'translation', title: '홍보글 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(5, 10), finalTime: '23:59' },
        { eventName: '5월 정규행사', shortEventTag: '5정', department: 'translation', title: '수요조사 글', assignee: '미배정', feedbackType: 'none', finalDate: d(5, 11), finalTime: '18:00' },
        { eventName: '5월 대동제 (International Day)', shortEventTag: '대동제', department: 'translation', title: '포토앨범 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(5, 18), finalTime: '23:59' },
        { eventName: '5월 정규행사', shortEventTag: '5정', department: 'translation', title: '포토앨범 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(5, 24), finalTime: '23:59' },
        { eventName: '5월 소모임', shortEventTag: '5소', department: 'translation', title: '참여자 명단 조사', assignee: '미배정', feedbackType: 'none', finalDate: d(5, 28), finalTime: '18:00' },
        { eventName: '6월 소모임', shortEventTag: '6소', department: 'translation', title: '홍보글 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(5, 30), finalTime: '23:59' },
      ],
    };
  }

  if (month === 6) {
    return {
      month: 6,
      headline: '6월 클로징 세레머니 · 수료/점수 마감 · 1학기 종료',
      summary: '26기 6월 회의록 기반 — 클로징 세레머니, 6월 소모임 마감, 참가자 수료여부·점수 정리 및 간담회 추천 일정입니다.',
      majorEvents: [
        { type: 'meeting', title: '1학기 마지막 정규 회의', date: d(6, 2), showOnAllDepts: true },
        { type: 'small_group', title: '6월 소모임', shortTag: '6소', date: d(6, 1), endDate: d(6, 8), showOnAllDepts: false },
        { type: 'regular_event', title: '6월 정규행사 (클로징 세레머니)', shortTag: '6정', date: d(6, 9), location: '대학극장', showOnAllDepts: true },
        { type: 'special', title: '1학기 간담회', date: d(6, 19), showOnAllDepts: true },
      ],
      tasks: [
        // 회장단 (회장단 전용)
        { eventName: '6월 마감', shortEventTag: '마감', department: 'president', title: '5월 임원 활동보고서 취합', assignee: '미배정', feedbackType: 'none', finalDate: d(6, 1), finalTime: '18:00', presidentOnly: true },
        { eventName: '1학기 간담회', shortEventTag: '간담회', department: 'president', title: '간담회 장소 확정 및 공지', assignee: '미배정', feedbackType: 'none', finalDate: d(6, 15), finalTime: '18:00', presidentOnly: true },
        // 기획부
        { eventName: '6월 정규행사 (클로징)', shortEventTag: '6정', department: 'planning', title: '대본, PPT', assignee: '미배정', feedbackType: 'none', finalDate: d(6, 7), finalTime: '23:59' },
        { eventName: '6월 정규행사 (클로징)', shortEventTag: '6정', department: 'planning', title: '자리배치표, 임원역할표', assignee: '미배정', feedbackType: 'none', finalDate: d(6, 7), finalTime: '23:59' },
        // 홍보부
        { eventName: '6월 정규행사 (클로징)', shortEventTag: '6정', department: 'pr', title: '카드뉴스, 홍보글', assignee: '미배정', draftDate: d(6, 3), draftTime: '23:59', feedbackType: 'all', feedbackTime: '18:00', finalDate: d(6, 4), finalTime: '23:59', uploadDate: d(6, 5), uploadNote: 'SNS, 참가자, 유학생방' },
        { eventName: '6월 소모임', shortEventTag: '6소', department: 'pr', title: '우수조 투표 업로드', assignee: '미배정', feedbackType: 'none', finalDate: d(6, 8), finalTime: '00:30' },
        { eventName: '6월 정규행사 (클로징)', shortEventTag: '6정', department: 'pr', title: '(결과) 포토앨범', assignee: '미배정', draftDate: d(6, 12), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(6, 13), finalTime: '18:00', uploadDate: d(6, 14), uploadNote: 'SNS, 참가자, 유학생방' },
        { eventName: '6월 소모임', shortEventTag: '6소', department: 'pr', title: '우수조 카드뉴스, 발표글', assignee: '미배정', draftDate: d(6, 12), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(6, 13), finalTime: '18:00', uploadNote: 'SNS, 참가자방' },
        // 행정부
        { eventName: '5월 벌금', shortEventTag: '5벌금', department: 'admin', title: '벌금 집계 내역서', assignee: '미배정', feedbackType: 'none', finalDate: d(6, 1), finalTime: '23:59' },
        { eventName: '6월 정규행사 (클로징)', shortEventTag: '6정', department: 'admin', title: '현수막', assignee: '미배정', draftDate: d(6, 3), draftTime: '18:00', feedbackType: 'all', feedbackTime: '23:59', finalDate: d(6, 4), finalTime: '18:00' },
        { eventName: '6월 정규행사 (클로징)', shortEventTag: '6정', department: 'admin', title: '소모임·정규행사 상품수령서', assignee: '미배정', feedbackType: 'none', finalDate: d(6, 8), finalTime: '23:59' },
        // 관리번역부
        { eventName: '6월 정규행사 (클로징)', shortEventTag: '6정', department: 'translation', title: '홍보글 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(6, 5), finalTime: '12:00' },
        { eventName: '6월 정규행사 (클로징)', shortEventTag: '6정', department: 'translation', title: '수요조사 글', assignee: '미배정', feedbackType: 'none', finalDate: d(6, 5), finalTime: '23:59' },
        { eventName: '6월 소모임', shortEventTag: '6소', department: 'translation', title: '참여자 명단 조사', assignee: '미배정', feedbackType: 'none', finalDate: d(6, 9), finalTime: '18:00' },
        { eventName: '6월 정규행사 (클로징)', shortEventTag: '6정', department: 'translation', title: '포토앨범 번역', assignee: '미배정', feedbackType: 'none', finalDate: d(6, 13), finalTime: '23:59' },
        { eventName: '참가자 점수표 (수료파일)', shortEventTag: '수료', department: 'translation', title: '수료여부·점수 엑셀 (초안→최종)', assignee: '미배정', draftDate: d(6, 13), draftTime: '18:00', feedbackType: 'all', feedbackTime: '18:00', finalDate: d(6, 15), finalTime: '12:00' },
      ],
    };
  }

  return null;
}
