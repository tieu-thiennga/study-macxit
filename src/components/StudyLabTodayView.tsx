import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Check,
  FileText,
  Flame,
  Moon,
  Play,
  RotateCcw,
  Scale,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import { StudyState, SubjectId } from '../types';
import { LoadedSubjectData } from '../lib/questionLoader';
import { ActiveScene, SceneMode, todayISO } from '../lib/storage';
import { RollingNumber } from './RollingNumber';

function getTimeGreeting(scene: ActiveScene): string {
  if (scene === 'morning') return 'Chào buổi sáng';
  if (scene === 'noon') return 'Chào buổi trưa';
  if (scene === 'afternoon') return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

function getDateClock() {
  const d = new Date();
  const weekdays = ['CHỦ NHẬT', 'THỨ HAI', 'THỨ BA', 'THỨ TƯ', 'THỨ NĂM', 'THỨ SÁU', 'THỨ BẢY'];
  return {
    dateLabel: `${weekdays[d.getDay()]}, ${d.getDate()} THÁNG ${d.getMonth() + 1}, ${d.getFullYear()}`,
    clock: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
  };
}

const SCENE_BUTTONS: {
  id: Exclude<SceneMode, 'auto'>;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'morning', label: 'Sáng', icon: Sunrise },
  { id: 'noon', label: 'Trưa', icon: Sun },
  { id: 'afternoon', label: 'Chiều', icon: Sunset },
  { id: 'night', label: 'Đêm', icon: Moon },
];

export function StudyLabTodayView({
  cnxhData,
  pldcData,
  states,
  scene,
  sceneMode,
  reduceMotion,
  userName,
  dailyGoal,
  onChangeScene,
  onContinueLast,
  onSelectSubject,
  onOpenWrongReview,
  onOpenExam,
}: {
  cnxhData: LoadedSubjectData;
  pldcData: LoadedSubjectData;
  states: Record<SubjectId, StudyState>;
  scene: ActiveScene;
  sceneMode: SceneMode;
  reduceMotion: boolean;
  userName: string | null;
  dailyGoal: number;
  onChangeScene: (mode: SceneMode) => void;
  onContinueLast: () => void;
  onSelectSubject: (subject: SubjectId, tab: 'practice' | 'exam' | 'theory' | 'lecture') => void;
  onOpenWrongReview: (subject: SubjectId) => void;
  onOpenExam: (subject: SubjectId) => void;
}) {
  const [taskFilter, setTaskFilter] = useState<'all' | 'todo' | 'done'>('all');
  const [dateClock, setDateClock] = useState(() => getDateClock());

  useEffect(() => {
    const id = window.setInterval(() => setDateClock(getDateClock()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const todayKey = todayISO();

  const stats = useMemo(() => {
    const cnxhDone = cnxhData.questions.filter((q) => states.cnxh.answers[q.id]).length;
    const cnxhCorrect = cnxhData.questions.filter((q) => states.cnxh.answers[q.id]?.isCorrect).length;
    const cnxhWrong = cnxhDone - cnxhCorrect;

    const pldcDone = pldcData.questions.filter((q) => states.pldc.answers[q.id]).length;
    const pldcCorrect = pldcData.questions.filter((q) => states.pldc.answers[q.id]?.isCorrect).length;
    const pldcWrong = pldcDone - pldcCorrect;

    const totalCorrect = cnxhCorrect + pldcCorrect;
    const totalDone = cnxhDone + pldcDone;
    const totalWrong = cnxhWrong + pldcWrong;
    const totalExams = states.cnxh.examHistory.length + states.pldc.examHistory.length;
    const streak = Math.max(states.cnxh.streak.count, states.pldc.streak.count);

    // Real gamification points & level derived strictly from user progress
    const points = totalCorrect * 10 + totalExams * 50;
    const level = Math.floor(points / 150) + 1;

    const answeredToday =
      (states.cnxh.dailyAnswered[todayKey] || 0) + (states.pldc.dailyAnswered[todayKey] || 0);
    const goalPct = dailyGoal > 0 ? Math.min(100, Math.round((answeredToday / dailyGoal) * 100)) : 0;

    const latestSubject: SubjectId =
      states.pldc.updatedAt > states.cnxh.updatedAt && pldcDone > 0 ? 'pldc' : 'cnxh';

    return {
      cnxhDone,
      cnxhTotal: cnxhData.questions.length,
      cnxhWrong,
      pldcDone,
      pldcTotal: pldcData.questions.length,
      pldcWrong,
      totalCorrect,
      totalDone,
      totalWrong,
      totalExams,
      streak,
      points,
      level,
      answeredToday,
      goalPct,
      latestSubject,
    };
  }, [cnxhData, pldcData, states, todayKey, dailyGoal]);

  // 5 signature pastel action cards matching the brief
  const actionCards = useMemo(() => {
    const cnxhToday = states.cnxh.dailyAnswered[todayKey] || 0;
    const pldcToday = states.pldc.dailyAnswered[todayKey] || 0;
    const todayExamDone =
      states.cnxh.examHistory.some((e) => e.createdAt.startsWith(todayKey)) ||
      states.pldc.examHistory.some((e) => e.createdAt.startsWith(todayKey));

    return [
      {
        id: 'continue',
        title: 'Học tiếp',
        sub: `${stats.latestSubject === 'pldc' ? 'PLĐC' : 'CNXHKH'} đang dở`,
        meta: `${stats.answeredToday}/${dailyGoal} hôm nay`,
        done: stats.answeredToday >= dailyGoal,
        cls: 'pastel-card-coral',
        icon: Play,
        iconBg: scene === 'night' ? 'rgba(255, 146, 128, 0.24)' : 'rgba(224, 107, 88, 0.22)',
        dots: Math.min(6, Math.round((stats.answeredToday / Math.max(1, dailyGoal)) * 6)),
        onClick: onContinueLast,
      },
      {
        id: 'cnxh',
        title: 'CNXHKH',
        sub: `${stats.cnxhTotal.toLocaleString('vi-VN')} câu ôn tập`,
        meta: `${stats.cnxhDone}/${stats.cnxhTotal.toLocaleString('vi-VN')} câu`,
        done: cnxhToday >= 5,
        cls: 'pastel-card-amber',
        icon: Sparkles,
        iconBg: scene === 'night' ? 'rgba(255, 208, 102, 0.24)' : 'rgba(230, 160, 58, 0.24)',
        dots: Math.min(6, Math.round((stats.cnxhDone / Math.max(1, stats.cnxhTotal)) * 6)),
        onClick: () => onSelectSubject('cnxh', 'practice'),
      },
      {
        id: 'pldc',
        title: 'PLĐC',
        sub: `${stats.pldcTotal.toLocaleString('vi-VN')} câu + bài giảng`,
        meta: `${stats.pldcDone}/${stats.pldcTotal.toLocaleString('vi-VN')} câu`,
        done: pldcToday >= 5,
        cls: 'pastel-card-mint',
        icon: Scale,
        iconBg: scene === 'night' ? 'rgba(110, 224, 168, 0.24)' : 'rgba(37, 133, 90, 0.20)',
        dots: Math.min(6, Math.round((stats.pldcDone / Math.max(1, stats.pldcTotal)) * 6)),
        onClick: () => onSelectSubject('pldc', 'practice'),
      },
      {
        id: 'wrong',
        title: 'Ôn câu sai',
        sub: stats.totalWrong > 0 ? `${stats.totalWrong} câu cần xem lại` : 'Không có câu sai',
        meta: stats.totalWrong > 0 ? 'Sửa ngay' : 'Sạch lỗi',
        done: stats.totalDone > 0 && stats.totalWrong === 0,
        cls: 'pastel-card-teal',
        icon: RotateCcw,
        iconBg: scene === 'night' ? 'rgba(110, 226, 218, 0.24)' : 'rgba(42, 157, 143, 0.22)',
        dots: stats.totalDone > 0 && stats.totalWrong === 0 ? 6 : Math.min(5, stats.totalWrong > 0 ? 2 : 0),
        onClick: () => onOpenWrongReview(stats.cnxhWrong >= stats.pldcWrong ? 'cnxh' : 'pldc'),
      },
      {
        id: 'exam',
        title: 'Thi thử',
        sub: 'Đếm ngược vòng cung',
        meta: `${stats.totalExams} lượt thi`,
        done: todayExamDone,
        cls: 'pastel-card-sky',
        icon: FileText,
        iconBg: scene === 'night' ? 'rgba(130, 188, 255, 0.24)' : 'rgba(63, 126, 198, 0.22)',
        dots: Math.min(6, stats.totalExams),
        onClick: () => onOpenExam(stats.latestSubject),
      },
    ];
  }, [stats, states, todayKey, dailyGoal, onContinueLast, onSelectSubject, onOpenWrongReview, onOpenExam]);

  const visibleCards = useMemo(() => {
    if (taskFilter === 'todo') return actionCards.filter((c) => !c.done);
    if (taskFilter === 'done') return actionCards.filter((c) => c.done);
    return actionCards;
  }, [actionCards, taskFilter]);

  const doneTaskCount = actionCards.filter((c) => c.done).length;
  const r = 16;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ - (stats.goalPct / 100) * circ;

  const isNight = scene === 'night';

  const cardAnim = (i: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.28, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <div className="flex flex-col min-h-[calc(100vh-110px)] lg:min-h-[calc(100vh-36px)] justify-between gap-4">
      {/* ================= TOP HERO OVER CLEAR PAPER-CUT LANDSCAPE ================= */}
      <section className="flex flex-col justify-between min-h-[33vh] lg:min-h-[42vh] pt-1 sm:pt-2 pb-2 gap-4">
        {/* Top bar: date/clock left, streak/points/level pills right */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div
            className={`text-[11px] sm:text-[12px] font-bold tracking-[0.08em] tabular-nums ${
              isNight ? 'text-[#E4EBFF]/90' : 'text-[#232A4D]/80'
            }`}
          >
            {dateClock.dateLabel} <span className="opacity-50 mx-1">·</span> {dateClock.clock}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <div
              className={`px-3 py-1.5 rounded-full border backdrop-blur-md text-[13px] font-bold inline-flex items-center gap-1.5 shadow-sm tabular-nums ${
                isNight
                  ? 'bg-[#1D2654]/78 border-white/22 text-[#F4F7FF]'
                  : 'bg-white/70 border-white/85 text-[#232A4D]'
              }`}
            >
              <Flame className={`w-3.5 h-3.5 ${isNight ? 'text-[#FF9E8A]' : 'text-[#E06B58]'}`} />
              <span>
                <RollingNumber value={stats.streak} suffix=" ngày" reduceMotion={reduceMotion} />
              </span>
            </div>

            <div
              className={`px-3 py-1.5 rounded-full border backdrop-blur-md text-[13px] font-bold inline-flex items-center gap-1.5 shadow-sm tabular-nums ${
                isNight
                  ? 'bg-[#1D2654]/78 border-white/22 text-[#F4F7FF]'
                  : 'bg-white/70 border-white/85 text-[#232A4D]'
              }`}
            >
              <Award className={`w-3.5 h-3.5 ${isNight ? 'text-[#FCD174]' : 'text-[#E6A03A]'}`} />
              <span>
                <RollingNumber value={stats.points} suffix=" điểm" reduceMotion={reduceMotion} />
              </span>
              <span className={isNight ? 'text-[#CBD4F0] font-semibold' : 'text-[#485175] font-semibold'}>
                · Cấp {stats.level}
              </span>
            </div>
          </div>
        </div>

        {/* Center-left Greeting + Right 4-Scene Pill & Goal Ring */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mt-auto">
          <div className="space-y-1.5 max-w-xl">
            <h1
              className={`font-display text-[32px] sm:text-[44px] lg:text-[52px] font-medium leading-[1.06] tracking-tight ${
                isNight ? 'text-white drop-shadow-[0_2px_10px_rgba(8,12,32,0.5)]' : 'text-[#232A4D]'
              }`}
            >
              {getTimeGreeting(scene)},{' '}
              <em className="italic font-normal">{userName || 'Tiểu Thiên Nga'}</em>
            </h1>
            <p
              className={`text-[15px] sm:text-[16px] font-medium ${
                isNight ? 'text-[#D6E0FF]/90' : 'text-[#232A4D]/78'
              }`}
            >
              {stats.answeredToday >= dailyGoal
                ? 'Bạn đã hoàn thành mục tiêu hôm nay — thiên nga đã bơi về bên nhà gỗ!'
                : `Còn ${Math.max(0, dailyGoal - stats.answeredToday)} câu nữa là thiên nga bơi tới nhà gỗ.`}
            </p>
          </div>

          {/* 4-Scene Switcher Pill + Mini Goal Ring (matching video!) */}
          <div
            className={`flex items-center gap-2 p-1.5 rounded-full border backdrop-blur-xl shadow-sm self-start md:self-auto shrink-0 ${
              isNight
                ? 'bg-[#1B2450]/78 border-white/22 text-[#F4F7FF]'
                : 'bg-white/62 border-white/85 text-[#232A4D]'
            }`}
          >
            {/* Mini circular goal ring */}
            <div
              className={`flex items-center gap-2 pl-1.5 pr-2 border-r ${
                isNight ? 'border-white/16' : 'border-[#232A4D]/12'
              }`}
            >
              <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                <svg width="40" height="40" className="-rotate-90">
                  <circle
                    cx="20"
                    cy="20"
                    r={r}
                    fill="none"
                    stroke={isNight ? 'rgba(255,255,255,0.22)' : 'rgba(35,42,77,0.14)'}
                    strokeWidth="3.5"
                  />
                  <circle
                    cx="20"
                    cy="20"
                    r={r}
                    fill="none"
                    stroke={isNight ? '#FCD174' : '#E6A03A'}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={circ}
                    strokeDashoffset={dashOffset}
                    style={{ transition: reduceMotion ? 'none' : 'stroke-dashoffset 0.7s ease' }}
                  />
                </svg>
                <span
                  className={`absolute font-dot text-[17px] leading-none ${
                    isNight ? 'text-[#F4F7FF]' : 'text-[#232A4D]'
                  }`}
                >
                  {stats.answeredToday}
                </span>
              </div>
              <div className="leading-tight hidden sm:block">
                <div className={`text-[12px] font-bold tabular-nums ${isNight ? 'text-[#F4F7FF]' : 'text-[#232A4D]'}`}>
                  {stats.answeredToday}/{dailyGoal}
                </div>
                <div className={`text-[11px] ${isNight ? 'text-[#CBD4F0]' : 'text-[#485175]'}`}>mục tiêu</div>
              </div>
            </div>

            {/* 4 scene buttons: Sáng / Trưa / Chiều / Đêm */}
            <div className="flex items-center gap-1" role="group" aria-label="Chọn cảnh ngày và đêm">
              {SCENE_BUTTONS.map(({ id, label, icon: Icon }) => {
                const active = scene === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangeScene(id)}
                    title={`Cảnh ${label}${sceneMode === 'auto' && active ? ' (tự động)' : ''}`}
                    aria-label={`Chuyển sang cảnh ${label}`}
                    aria-pressed={active}
                    className={`w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center cursor-pointer transition ${
                      active
                        ? isNight
                          ? 'bg-white text-[#1A2145] shadow-sm'
                          : 'bg-[#232A4D] text-white shadow-sm'
                        : isNight
                        ? 'text-[#CBD4F0] hover:bg-white/14 hover:text-white'
                        : 'text-[#485175] hover:bg-white/70 hover:text-[#232A4D]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ================= LOWER FROSTED PANEL: "NHIỆM VỤ HÔM NAY" ================= */}
      <section className="lab-card p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-[22px] sm:text-[26px] font-medium text-primary leading-tight">
              Nhiệm vụ hôm nay
            </h2>
            <p className="text-[14px] text-secondary">
              {doneTaskCount}/{actionCards.length} mục đã xong · nhấn vào thẻ để bắt đầu ngay
            </p>
          </div>

          {/* Filter pills: Tất cả / Chưa làm / Xong */}
          <div
            role="tablist"
            aria-label="Lọc nhiệm vụ hôm nay"
            className="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--rule)]"
          >
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'todo', label: 'Chưa làm' },
              { id: 'done', label: 'Xong' },
            ].map((tab) => {
              const active = taskFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setTaskFilter(tab.id as 'all' | 'todo' | 'done')}
                  className={`min-h-[40px] sm:min-h-[38px] px-4 rounded-full text-[14px] font-semibold cursor-pointer transition ${
                    active
                      ? 'bg-[var(--navy)] text-[var(--navy-ink)] shadow-sm'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 5 Signature Pastel Cards: Horizontal swipe on mobile 360px+, 5-col grid on desktop */}
        {visibleCards.length === 0 ? (
          <div className="py-8 text-center text-[15px] text-secondary">
            Không có nhiệm vụ nào ở mục này.
          </div>
        ) : (
          <div className="flex lg:grid lg:grid-cols-5 gap-3 overflow-x-auto lg:overflow-visible snap-x snap-mandatory pb-2 lg:pb-0 -mx-1 px-1">
            {visibleCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.button
                  key={card.id}
                  type="button"
                  {...cardAnim(idx)}
                  onClick={card.onClick}
                  className={`${card.cls} lab-card-interactive snap-start shrink-0 w-[210px] sm:w-[228px] lg:w-auto min-h-[158px] p-4 rounded-[22px] text-left flex flex-col justify-between gap-3 cursor-pointer shadow-sm`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className="w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: card.iconBg }}
                    >
                      <Icon className={`w-5 h-5 ${isNight ? 'text-[#F4F7FF]' : 'text-[#232A4D]'}`} />
                    </div>
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center border shrink-0 ${
                        card.done
                          ? isNight
                            ? 'bg-white border-white text-[#1A2145]'
                            : 'bg-[#232A4D] border-[#232A4D] text-white'
                          : isNight
                          ? 'bg-white/14 border-white/28 text-[#E4EBFF]'
                          : 'bg-white/75 border-white text-[#6C7596]'
                      }`}
                    >
                      {card.done ? <Check className="w-4 h-4" /> : <ArrowRight className="w-3.5 h-3.5" />}
                    </div>
                  </div>

                  <div className="space-y-0.5">
                    <div className={`font-display text-[20px] font-semibold leading-tight ${isNight ? 'text-[#F4F7FF]' : 'text-[#232A4D]'}`}>
                      {card.title}
                    </div>
                    <div className={`text-[13.5px] font-medium leading-snug ${isNight ? 'text-[#DDE6FF]/85' : 'text-[#485175]'}`}>
                      {card.sub}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className={`text-[12px] font-semibold tabular-nums whitespace-nowrap ${isNight ? 'text-[#EBF0FF]/90' : 'text-[#232A4D]/80'}`}>
                      {card.meta}
                    </span>
                    <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                      {Array.from({ length: 6 }, (_, di) => (
                        <span
                          key={di}
                          className={`w-1.5 h-1.5 rounded-full ${
                            di < card.dots
                              ? isNight
                                ? 'bg-[#F4F7FF]'
                                : 'bg-[#232A4D]'
                              : isNight
                              ? 'bg-white/25'
                              : 'bg-[#232A4D]/18'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
