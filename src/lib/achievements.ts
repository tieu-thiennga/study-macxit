import { Question, StudyState } from '../types';

export interface AchievementBadge {
  id: string;
  title: string;
  desc: string;
  icon: string;
  color: string;
  unlocked: boolean;
  progress: string;
}

export function computeAchievements(questions: Question[], state: StudyState): AchievementBadge[] {
  const answeredIds = Object.keys(state.answers);
  const totalAnswered = answeredIds.length;
  const totalCorrect = Object.values(state.answers).filter((a) => a.isCorrect).length;

  const chStats = (ch: 5 | 6 | 7) => {
    const qs = questions.filter((q) => q.chapter === ch);
    const done = qs.filter((q) => state.answers[q.id]).length;
    const correct = qs.filter((q) => state.answers[q.id]?.isCorrect).length;
    return { total: qs.length, done, correct };
  };

  const c5 = chStats(5);
  const c6 = chStats(6);
  const c7 = chStats(7);
  const hardCorrect = questions.filter(
    (q) => (q.difficulty === 'Khó' || q.difficulty === 'Vận dụng cao') && state.answers[q.id]?.isCorrect
  ).length;
  const hardTotal = questions.filter((q) => q.difficulty === 'Khó' || q.difficulty === 'Vận dụng cao').length;
  const bestScore = state.examHistory.reduce((mx, e) => Math.max(mx, e.score10), 0);

  return [
    {
      id: 'first-step',
      title: 'Khởi đầu vững chắc',
      desc: 'Trả lời câu hỏi đầu tiên',
      icon: '🚀',
      color: 'from-sky-400 to-blue-500',
      unlocked: totalAnswered >= 1,
      progress: `${Math.min(totalAnswered, 1)}/1`,
    },
    {
      id: 'century',
      title: 'Chinh phục 100 câu',
      desc: 'Hoàn thành ít nhất 100 câu trắc nghiệm',
      icon: '💯',
      color: 'from-violet-400 to-indigo-500',
      unlocked: totalAnswered >= 100,
      progress: `${Math.min(totalAnswered, 100)}/100`,
    },
    {
      id: 'ch5-master',
      title: 'Bậc thầy Chương 5',
      desc: 'Hoàn thành toàn bộ câu hỏi Chương 5',
      icon: '🏛️',
      color: 'from-cyan-400 to-sky-600',
      unlocked: c5.done >= c5.total && c5.total > 0,
      progress: `${c5.done}/${c5.total}`,
    },
    {
      id: 'ch6-master',
      title: 'Bậc thầy Chương 6',
      desc: 'Hoàn thành toàn bộ câu hỏi Chương 6',
      icon: '🌏',
      color: 'from-purple-400 to-fuchsia-600',
      unlocked: c6.done >= c6.total && c6.total > 0,
      progress: `${c6.done}/${c6.total}`,
    },
    {
      id: 'ch7-master',
      title: 'Bậc thầy Chương 7',
      desc: 'Hoàn thành toàn bộ câu hỏi Chương 7',
      icon: '🏡',
      color: 'from-emerald-400 to-teal-600',
      unlocked: c7.done >= c7.total && c7.total > 0,
      progress: `${c7.done}/${c7.total}`,
    },
    {
      id: 'streak-7',
      title: 'Kiên trì 7 ngày',
      desc: 'Duy trì chuỗi học liên tiếp 7 ngày',
      icon: '🔥',
      color: 'from-amber-400 to-orange-500',
      unlocked: state.streak.count >= 7,
      progress: `${Math.min(state.streak.count, 7)}/7`,
    },
    {
      id: 'exam-9',
      title: 'Thủ khoa 9+',
      desc: 'Đạt từ 9,0 điểm trở lên trong một bài thi thử',
      icon: '🏆',
      color: 'from-yellow-400 to-amber-500',
      unlocked: bestScore >= 9,
      progress: bestScore > 0 ? `${bestScore.toFixed(1)}/10` : 'Chưa thi',
    },
    {
      id: 'hard-hunter',
      title: 'Thợ săn câu khó',
      desc: 'Trả lời đúng 50 câu Khó / Vận dụng cao',
      icon: '🧠',
      color: 'from-rose-400 to-pink-600',
      unlocked: hardCorrect >= 50,
      progress: `${Math.min(hardCorrect, 50)}/50 (${hardTotal} câu)`,
    },
    {
      id: 'completionist',
      title: 'Hoàn tất 521/521',
      desc: 'Trả lời đúng trên 80% toàn bộ ngân hàng câu hỏi',
      icon: '👑',
      color: 'from-indigo-400 via-purple-500 to-pink-500',
      unlocked: totalAnswered >= questions.length && totalCorrect / questions.length >= 0.8,
      progress: `${totalAnswered}/${questions.length}`,
    },
  ];
}
