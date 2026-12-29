import React, { useState } from 'react';
import { Award, Flame, Target, Trash2, Clock, CheckCircle2 } from 'lucide-react';
import { ChapterNumber, DIFFICULTIES, Question, SUBJECTS, StudyState, SubjectId } from '../types';
import { computeAchievements } from '../lib/achievements';
import { ProgressRing } from './GlassUI';

export function StatsView({
  subject,
  questions,
  state,
  onResetAll,
  onResetChapter,
}: {
  subject: SubjectId;
  questions: Question[];
  state: StudyState;
  onResetAll: () => void;
  onResetChapter: (ch: ChapterNumber) => void;
}) {
  const [confirmAll, setConfirmAll] = useState(false);
  const meta = SUBJECTS[subject];

  const total = questions.length;
  const answered = questions.filter((q) => state.answers[q.id]).length;
  const correct = questions.filter((q) => state.answers[q.id]?.isCorrect).length;
  const accuracy = answered > 0 ? (correct / answered) * 100 : 0;
  const badges = computeAchievements(questions, state, subject);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  // Last 7 days activity
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const label = `${d.getDate()}/${d.getMonth() + 1}`;
    return { key, label, count: state.dailyAnswered[key] || 0 };
  });
  const maxDay = Math.max(5, ...last7.map((x) => x.count));

  return (
    <div className="space-y-5 pb-10">
      {/* Top KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="glass-card glass-specular p-4 flex items-center gap-3.5">
          <ProgressRing
            percent={total > 0 ? (answered / total) * 100 : 0}
            size={62}
            stroke={6}
            color="#38bdf8"
            label={`${Math.round((answered / total) * 100)}%`}
          />
          <div>
            <div className="text-xl font-extrabold text-primary">{answered}/{total}</div>
            <div className="text-xs text-muted">Câu đã hoàn thành</div>
          </div>
        </div>
        <div className="glass-card glass-specular p-4 flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/35 flex items-center justify-center">
            <Target className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <div className="text-xl font-extrabold text-primary">{Math.round(accuracy)}%</div>
            <div className="text-xs text-muted">{correct} đúng / {answered - correct} sai</div>
          </div>
        </div>
        <div className="glass-card glass-specular p-4 flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/35 flex items-center justify-center">
            <Flame className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <div className="text-xl font-extrabold text-primary">{state.streak.count} ngày</div>
            <div className="text-xs text-muted">Chuỗi học liên tiếp</div>
          </div>
        </div>
        <div className="glass-card glass-specular p-4 flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/20 border border-violet-400/35 flex items-center justify-center">
            <Award className="w-6 h-6 text-violet-400" />
          </div>
          <div>
            <div className="text-xl font-extrabold text-primary">{unlockedCount}/{badges.length}</div>
            <div className="text-xs text-muted">Huy hiệu đạt được</div>
          </div>
        </div>
      </div>

      {/* Chapter & Difficulty Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-5">
          <h3 className="text-base font-extrabold text-primary mb-4">Tiến độ theo Chương</h3>
          <div className="space-y-4">
            {meta.chapters.map((ch) => {
              const info = meta.chapterInfo[ch];
              const chQs = questions.filter((q) => q.chapter === ch);
              const done = chQs.filter((q) => state.answers[q.id]).length;
              const ok = chQs.filter((q) => state.answers[q.id]?.isCorrect).length;
              const pct = chQs.length > 0 ? (done / chQs.length) * 100 : 0;
              return (
                <div key={ch}>
                  <div className="flex items-center justify-between text-xs sm:text-sm mb-1.5">
                    <span className="font-bold text-primary">{info.short}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-secondary">
                        {done}/{chQs.length} • Đúng {ok}
                      </span>
                      <button
                        onClick={() => onResetChapter(ch)}
                        className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                      >
                        Đặt lại
                      </button>
                    </div>
                  </div>
                  <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, background: info.accent }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="glass-card p-5">
          <h3 className="text-base font-extrabold text-primary mb-4">Độ chính xác theo Mức độ khó</h3>
          <div className="space-y-3.5">
            {DIFFICULTIES.map((d) => {
              const dQs = questions.filter((q) => q.difficulty === d);
              const done = dQs.filter((q) => state.answers[q.id]).length;
              const ok = dQs.filter((q) => state.answers[q.id]?.isCorrect).length;
              const pct = done > 0 ? Math.round((ok / done) * 100) : 0;
              const color =
                d === 'Dễ' ? '#4ea398' : d === 'Trung bình' ? '#8f6cc9' : d === 'Khó' ? '#dc8367' : '#d06c88';
              return (
                <div key={d}>
                  <div className="flex items-center justify-between text-xs sm:text-sm mb-1">
                    <span className="font-bold text-primary">{d}</span>
                    <span className="text-secondary">
                      {done}/{dQs.length} câu • Đúng {pct}%
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, background: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 7-day activity chart */}
      <div className="glass-card p-5">
        <h3 className="text-base font-extrabold text-primary mb-4">Hoạt động 7 ngày gần nhất</h3>
        <div className="grid grid-cols-7 gap-2 items-end h-32 pt-4">
          {last7.map((d) => {
            const h = Math.max(8, Math.round((d.count / maxDay) * 100));
            const barGrad =
              subject === 'pldc'
                ? 'from-[#4d67d6] via-[#5b63c8] to-[#2f8f83]'
                : 'from-[#dc8367] via-[#c87492] to-[#9574ca]';
            return (
              <div key={d.key} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="text-[11px] font-bold text-sky-400">{d.count}</span>
                <div
                  className={`w-full max-w-[38px] rounded-t-2xl bg-gradient-to-t ${barGrad} border border-white/40 transition-all shadow-sm`}
                  style={{ height: `${h}%`, opacity: d.count > 0 ? 1 : 0.22 }}
                />
                <span className="text-[10px] text-muted">{d.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Achievement Badges */}
      <div className="glass-card p-5">
        <h3 className="text-base font-extrabold text-primary mb-4">Huy hiệu thành tích</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {badges.map((b) => (
            <div
              key={b.id}
              className={`glass-pill rounded-2xl p-4 flex items-center gap-3.5 transition ${
                b.unlocked ? 'border-white/35' : 'opacity-55 grayscale-[0.4]'
              }`}
            >
              <div
                className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${b.color} flex items-center justify-center text-2xl shrink-0 border border-white/30 shadow-md`}
              >
                {b.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h4 className="text-sm font-bold text-primary truncate">{b.title}</h4>
                  {b.unlocked && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                </div>
                <p className="text-[11px] text-secondary leading-snug mt-0.5">{b.desc}</p>
                <div className="text-[10px] font-semibold text-sky-400 mt-1">{b.progress}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Exam History */}
      <div className="glass-card p-5">
        <h3 className="text-base font-extrabold text-primary mb-3 flex items-center gap-2">
          <Clock className="w-4 h-4 text-sky-400" />
          Lịch sử thi thử ({state.examHistory.length})
        </h3>
        {state.examHistory.length === 0 ? (
          <p className="text-sm text-muted">Bạn chưa hoàn thành bài thi thử nào. Hãy vào mục “Thi thử” để kiểm tra sức mình!</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="text-muted border-b border-white/12">
                  <th className="py-2 pr-3">Thời gian</th>
                  <th className="py-2 pr-3">Phạm vi</th>
                  <th className="py-2 pr-3">Số câu đúng</th>
                  <th className="py-2">Điểm</th>
                </tr>
              </thead>
              <tbody>
                {state.examHistory.map((ex) => (
                  <tr key={ex.id} className="border-b border-white/8 text-secondary">
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      {new Date(ex.createdAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="py-2.5 pr-3 text-primary font-medium">{ex.scope}</td>
                    <td className="py-2.5 pr-3">{ex.correct}/{ex.total}</td>
                    <td className="py-2.5 font-extrabold text-emerald-400">{ex.score10.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reset All Danger Zone */}
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-primary">Đặt lại toàn bộ tiến độ học</h4>
          <p className="text-xs text-muted">Xóa toàn bộ đáp án đã chọn, lịch sử thi thử và đánh dấu câu hỏi.</p>
        </div>
        {!confirmAll ? (
          <button
            onClick={() => setConfirmAll(true)}
            className="glass-pill rounded-full px-4 py-2 text-xs font-bold text-rose-400 flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Đặt lại tất cả
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onResetAll();
                setConfirmAll(false);
              }}
              className="rounded-full px-4 py-2 text-xs font-bold bg-rose-500 text-white cursor-pointer"
            >
              Xác nhận xóa
            </button>
            <button
              onClick={() => setConfirmAll(false)}
              className="glass-pill rounded-full px-3 py-2 text-xs font-semibold text-secondary cursor-pointer"
            >
              Hủy
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
