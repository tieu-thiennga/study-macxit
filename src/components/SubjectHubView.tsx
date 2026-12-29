import React from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Scale,
  ArrowRight,
  BookOpen,
  Flame,
  Target,
  CheckCircle2,
  Trophy,
  Layers,
  Send,
  Keyboard,
} from 'lucide-react';
import { Question, SUBJECTS, StudyState, SubjectId } from '../types';
import { ProgressRing } from './GlassUI';

function getTimeGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) return 'Chào buổi sáng';
  if (h >= 11 && h < 14) return 'Chào buổi trưa';
  if (h >= 14 && h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

export function SubjectHubView({
  cnxhQuestions,
  cnxhUpdatedCount,
  pldcQuestions,
  states,
  userName,
  onSelectSubject,
  onQuickExam,
}: {
  cnxhQuestions: Question[];
  cnxhUpdatedCount: number;
  pldcQuestions: Question[];
  states: Record<SubjectId, StudyState>;
  userName: string | null;
  onSelectSubject: (subject: SubjectId, tab?: 'home' | 'practice' | 'exam' | 'theory') => void;
  onQuickExam: (subject: SubjectId) => void;
}) {
  const cnxhDone = cnxhQuestions.filter((q) => states.cnxh.answers[q.id]).length;
  const cnxhCorrect = cnxhQuestions.filter((q) => states.cnxh.answers[q.id]?.isCorrect).length;
  const cnxhAcc = cnxhDone > 0 ? Math.round((cnxhCorrect / cnxhDone) * 100) : 0;
  const cnxhPct = cnxhQuestions.length > 0 ? (cnxhDone / cnxhQuestions.length) * 100 : 0;

  const pldcDone = pldcQuestions.filter((q) => states.pldc.answers[q.id]).length;
  const pldcCorrect = pldcQuestions.filter((q) => states.pldc.answers[q.id]?.isCorrect).length;
  const pldcAcc = pldcDone > 0 ? Math.round((pldcCorrect / pldcDone) * 100) : 0;
  const pldcPct = pldcQuestions.length > 0 ? (pldcDone / pldcQuestions.length) * 100 : 0;

  const totalQuestions = cnxhQuestions.length + pldcQuestions.length + cnxhUpdatedCount;
  const totalDone = cnxhDone + pldcDone;
  const totalCorrect = cnxhCorrect + pldcCorrect;
  const totalAcc = totalDone > 0 ? Math.round((totalCorrect / totalDone) * 100) : 0;
  const maxStreak = Math.max(states.cnxh.streak.count, states.pldc.streak.count);
  const totalExams = states.cnxh.examHistory.length + states.pldc.examHistory.length;

  const pldcDecksCount = {
    dm1: pldcQuestions.filter((q) => q.deck === 'dm1').length,
    dm2: pldcQuestions.filter((q) => q.deck === 'dm2').length,
    s40: pldcQuestions.filter((q) => q.deck === 's40').length,
    bank: pldcQuestions.filter((q) => q.deck === 'bank').length,
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Modern Bento Studio Header */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42 }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
      >
        {/* Main Hero Bento Tile */}
        <div className="lg:col-span-8 glass-card glass-specular p-6 sm:p-8 overflow-hidden relative flex flex-col justify-between">
          <div className="hidden sm:block absolute -right-8 -top-8 w-36 h-36 clay-sphere-peach opacity-45 pointer-events-none" />
          <div className="hidden sm:block absolute right-24 -bottom-10 w-28 h-28 clay-sphere-indigo opacity-45 pointer-events-none" />

          <div className="relative z-10 space-y-4">
            <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full chip-info border text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Version 2.0 • Bento Studio • 2 môn học</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-primary leading-[1.15] tracking-tight">
              {getTimeGreeting()}, chào mừng đến với{' '}
              <span className="bg-gradient-to-r from-[#d4765b] via-[#a363b8] to-[#4d67d6] bg-clip-text text-transparent">
                góc học tập của Tiểu Thiên Nga
              </span>
            </h1>

            <p className="text-sm sm:text-[15px] text-secondary max-w-2xl leading-relaxed">
              {userName ? `Rất vui gặp lại ${userName}! ` : ''}
              Chọn môn học bên dưới để vào không gian ôn tập riêng với tiến độ lưu tách biệt. Hỗ trợ chế độ <strong>chọn đáp án → Submit</strong>, phím <strong>↑ / ↓</strong> &amp; <strong>Enter</strong> mượt mà trên cả máy tính lẫn điện thoại.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2 pt-5 mt-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full surface-pearl border divider-soft text-[11px] font-semibold text-secondary">
              <Layers className="w-3.5 h-3.5 text-[#c86d91]" />
              {totalQuestions} câu tổng hợp
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full surface-pearl border divider-soft text-[11px] font-semibold text-secondary">
              <Send className="w-3.5 h-3.5 text-[#4d67d6]" />
              Submit mới hiện đáp án
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full surface-pearl border divider-soft text-[11px] font-semibold text-secondary">
              <Keyboard className="w-3.5 h-3.5 text-[#2f8f83]" />
              ↑ / ↓ • Enter • B
            </span>
          </div>
        </div>

        {/* Right Compact Bento KPI Stack */}
        <div className="lg:col-span-4 grid grid-cols-2 gap-3.5">
          <div className="glass-card glass-specular p-4 flex flex-col justify-between">
            <div className="w-9 h-9 rounded-2xl chip-ok border flex items-center justify-center">
              <CheckCircle2 className="w-4.5 h-4.5" />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-extrabold text-primary leading-none">{totalDone}</div>
              <div className="text-[11px] text-muted mt-1">Câu đã luyện</div>
            </div>
          </div>

          <div className="glass-card glass-specular p-4 flex flex-col justify-between">
            <div className="w-9 h-9 rounded-2xl chip-info border flex items-center justify-center">
              <Target className="w-4.5 h-4.5" />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-extrabold text-primary leading-none">{totalAcc}%</div>
              <div className="text-[11px] text-muted mt-1">Tỷ lệ đúng chung</div>
            </div>
          </div>

          <div className="glass-card glass-specular p-4 flex flex-col justify-between">
            <div className="w-9 h-9 rounded-2xl chip-warn border flex items-center justify-center">
              <Flame className="w-4.5 h-4.5" />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-extrabold text-primary leading-none">{maxStreak}</div>
              <div className="text-[11px] text-muted mt-1">Chuỗi ngày cao nhất</div>
            </div>
          </div>

          <div className="glass-card glass-specular p-4 flex flex-col justify-between">
            <div className="w-9 h-9 rounded-2xl surface-lilac border divider-soft flex items-center justify-center">
              <Trophy className="w-4.5 h-4.5 text-[#7f5fb8]" />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-extrabold text-primary leading-none">{totalExams}</div>
              <div className="text-[11px] text-muted mt-1">Lượt thi thử</div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Dual Subject Bento Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-lg sm:text-xl font-extrabold text-primary tracking-tight">
            Chọn môn học để bắt đầu
          </h2>
          <span className="text-xs font-semibold text-muted">2 môn • Lưu tiến độ độc lập</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Card 1: CNXHKH */}
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, duration: 0.42 }}
            onClick={() => onSelectSubject('cnxh', 'home')}
            className="group glass-card glass-specular subject-hub-cnxh p-6 sm:p-7 overflow-hidden cursor-pointer hover:scale-[1.012] transition-all flex flex-col justify-between"
          >
            <div className="absolute -right-8 -bottom-10 w-32 h-32 clay-sphere-peach opacity-45 pointer-events-none transition-transform duration-500 group-hover:scale-110" />
            <div className="absolute right-20 -top-10 w-20 h-20 clay-sphere-lilac opacity-40 pointer-events-none" />

            <div className="relative z-10">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-13 h-13 rounded-2xl clay-sphere-peach flex items-center justify-center shrink-0">
                    <Sparkles className="w-6 h-6 text-[#9a4722]" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full chip-warn border">
                        Môn 01 • CNXHKH
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full surface-pearl border divider-soft text-ch-5">
                        +{cnxhUpdatedCount} update
                      </span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-primary mt-1.5 leading-tight">
                      {SUBJECTS.cnxh.name}
                    </h3>
                  </div>
                </div>

                <ProgressRing
                  percent={cnxhPct}
                  size={68}
                  stroke={6}
                  color="#c86d91"
                  label={`${Math.round(cnxhPct)}%`}
                />
              </div>

              <p className="text-xs sm:text-sm text-secondary mt-4 leading-relaxed max-w-lg">
                {SUBJECTS.cnxh.description}
              </p>

              {/* Micro stats */}
              <div className="grid grid-cols-3 gap-2.5 mt-4">
                <div className="rounded-2xl hub-micro-tile px-3 py-2.5 shadow-xs">
                  <div className="text-sm sm:text-base font-extrabold text-primary">{cnxhQuestions.length}</div>
                  <div className="text-[10px] font-medium text-muted">Câu giáo trình</div>
                </div>
                <div className="rounded-2xl hub-micro-tile px-3 py-2.5 shadow-xs">
                  <div className="text-sm sm:text-base font-extrabold text-ch-5">{cnxhUpdatedCount}</div>
                  <div className="text-[10px] font-medium text-muted">Đề bổ sung</div>
                </div>
                <div className="rounded-2xl hub-micro-tile px-3 py-2.5 shadow-xs">
                  <div className="text-sm sm:text-base font-extrabold text-ch-7">{cnxhDone} ({cnxhAcc}%)</div>
                  <div className="text-[10px] font-medium text-muted">Đã làm / Đúng</div>
                </div>
              </div>
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-2.5 mt-5 pt-4 border-t divider-soft">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectSubject('cnxh', 'home');
                }}
                className="rounded-2xl px-5 py-2.5 text-xs sm:text-sm font-bold text-white flex items-center gap-1.5 cursor-pointer shadow-md transition hover:-translate-y-0.5"
                style={{
                  background: 'linear-gradient(135deg, #dc7d62 0%, #c86d91 54%, #8d6ec9 100%)',
                }}
              >
                Vào học CNXHKH
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickExam('cnxh');
                }}
                className="glass-pill rounded-2xl px-3.5 py-2.5 text-xs font-bold text-primary flex items-center gap-1.5 cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5 text-ch-5" />
                Đề thi update
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectSubject('cnxh', 'theory');
                }}
                className="glass-pill rounded-2xl px-3.5 py-2.5 text-xs font-bold text-ch-6 flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Lý thuyết
              </button>
            </div>
          </motion.article>

          {/* Card 2: Pháp luật Đại cương */}
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: 0.42 }}
            onClick={() => onSelectSubject('pldc', 'home')}
            className="group glass-card glass-specular subject-hub-pldc p-6 sm:p-7 overflow-hidden cursor-pointer hover:scale-[1.012] transition-all flex flex-col justify-between"
          >
            <div className="absolute -right-8 -bottom-10 w-32 h-32 clay-sphere-indigo opacity-45 pointer-events-none transition-transform duration-500 group-hover:scale-110" />
            <div className="absolute right-20 -top-10 w-20 h-20 clay-sphere-mint opacity-45 pointer-events-none" />

            <div className="relative z-10">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-13 h-13 rounded-2xl clay-sphere-indigo flex items-center justify-center shrink-0">
                    <Scale className="w-6 h-6 text-[#2f45a8]" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full chip-info border">
                        Môn 02 • PLĐC
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full chip-ok border">
                        Mới thêm!
                      </span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-primary mt-1.5 leading-tight">
                      {SUBJECTS.pldc.name}
                    </h3>
                  </div>
                </div>

                <ProgressRing
                  percent={pldcPct}
                  size={68}
                  stroke={6}
                  color="#4d67d6"
                  label={`${Math.round(pldcPct)}%`}
                />
              </div>

              <p className="text-xs sm:text-sm text-secondary mt-4 leading-relaxed max-w-lg">
                {SUBJECTS.pldc.description}
              </p>

              {/* Micro stats */}
              <div className="grid grid-cols-3 gap-2.5 mt-4">
                <div className="rounded-2xl hub-micro-tile px-3 py-2.5 shadow-xs">
                  <div className="text-sm sm:text-base font-extrabold text-primary">{pldcQuestions.length}</div>
                  <div className="text-[10px] font-medium text-muted">Tổng câu hỏi</div>
                </div>
                <div className="rounded-2xl hub-micro-tile px-3 py-2.5 shadow-xs">
                  <div className="text-sm sm:text-base font-extrabold text-ch-1">
                    {pldcDecksCount.dm1}+{pldcDecksCount.dm2}+{pldcDecksCount.s40}
                  </div>
                  <div className="text-[10px] font-medium text-muted">3 bộ đề mẫu</div>
                </div>
                <div className="rounded-2xl hub-micro-tile px-3 py-2.5 shadow-xs">
                  <div className="text-sm sm:text-base font-extrabold text-ch-3">{pldcDone} ({pldcAcc}%)</div>
                  <div className="text-[10px] font-medium text-muted">Đã làm / Đúng</div>
                </div>
              </div>
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-2.5 mt-5 pt-4 border-t divider-soft">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectSubject('pldc', 'home');
                }}
                className="rounded-2xl px-5 py-2.5 text-xs sm:text-sm font-bold text-white flex items-center gap-1.5 cursor-pointer shadow-md transition hover:-translate-y-0.5"
                style={{
                  background: 'linear-gradient(135deg, #4d67d6 0%, #5b63c8 52%, #2f8f83 100%)',
                }}
              >
                Vào học PLĐC
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickExam('pldc');
                }}
                className="glass-pill rounded-2xl px-3.5 py-2.5 text-xs font-bold text-primary flex items-center gap-1.5 cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5 text-ch-1" />
                Bộ đề thi mẫu
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectSubject('pldc', 'theory');
                }}
                className="glass-pill rounded-2xl px-3.5 py-2.5 text-xs font-bold text-ch-3 flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Lý thuyết 8 chương
              </button>
            </div>
          </motion.article>
        </div>
      </section>
    </div>
  );
}
