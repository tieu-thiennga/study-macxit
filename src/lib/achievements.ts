import { Question, SUBJECTS, StudyState, SubjectId } from '../types';

export interface AchievementBadge {
  id: string;
  title: string;
  desc: string;
  icon: string;
  color: string;
  unlocked: boolean;
  progress: string;
}

export function computeAchievements(
  questions: Question[],
  state: StudyState,
  subject: SubjectId = 'cnxh'
): AchievementBadge[] {
  const totalQ = questions.length;
  const totalAnswered = questions.filter((q) => state.answers[q.id]).length;
  const totalCorrect = questions.filter((q) => state.answers[q.id]?.isCorrect).length;
  const bestScore = state.examHistory.reduce((mx, e) => Math.max(mx, e.score10), 0);
  const hardQs = questions.filter((q) => q.difficulty === 'Khó' || q.difficulty === 'Vận dụng cao');
  const hardCorrect = hardQs.filter((q) => state.answers[q.id]?.isCorrect).length;
  const hardTarget = Math.min(subject === 'pldc' ? 10 : 50, Math.max(1, hardQs.length));

  const chStats = (ch: number) => {
    const qs = questions.filter((q) => q.chapter === ch);
    const done = qs.filter((q) => state.answers[q.id]).length;
    return { total: qs.length, done };
  };

  if (subject === 'pldc') {
    const c12 = {
      total: chStats(1).total + chStats(2).total,
      done: chStats(1).done + chStats(2).done,
    };
    const c34 = {
      total: chStats(3).total + chStats(4).total,
      done: chStats(3).done + chStats(4).done,
    };
    const c58 = {
      total: [5, 6, 7, 8].reduce((s, c) => s + chStats(c).total, 0),
      done: [5, 6, 7, 8].reduce((s, c) => s + chStats(c).done, 0),
    };
    const dm1Qs = questions.filter((q) => q.deck === 'dm1');
    const dm1Done = dm1Qs.filter((q) => state.answers[q.id]).length;

    return [
      {
        id: 'law-first',
        title: 'Khởi đầu công lý',
        desc: 'Trả lời câu hỏi PLĐC đầu tiên',
        icon: '⚖️',
        color: 'from-indigo-400 to-blue-500',
        unlocked: totalAnswered >= 1,
        progress: `${Math.min(totalAnswered, 1)}/1`,
      },
      {
        id: 'law-100',
        title: 'Cán mốc 100 câu',
        desc: 'Hoàn thành ít nhất 100 câu Pháp luật đại cương',
        icon: '💯',
        color: 'from-violet-400 to-indigo-500',
        unlocked: totalAnswered >= 100,
        progress: `${Math.min(totalAnswered, 100)}/100`,
      },
      {
        id: 'law-c12',
        title: 'Chắc kiến thức Nhà nước',
        desc: 'Hoàn thành Chương 1 & Chương 2',
        icon: '🏛️',
        color: 'from-blue-400 to-indigo-600',
        unlocked: c12.done >= c12.total && c12.total > 0,
        progress: `${c12.done}/${c12.total}`,
      },
      {
        id: 'law-c34',
        title: 'Thông thạo Pháp luật chung',
        desc: 'Hoàn thành Chương 3 & Chương 4',
        icon: '📜',
        color: 'from-teal-400 to-emerald-600',
        unlocked: c34.done >= c34.total && c34.total > 0,
        progress: `${c34.done}/${c34.total}`,
      },
      {
        id: 'law-c58',
        title: 'Hiểu sâu các ngành luật',
        desc: 'Hoàn thành Chương 5 đến Chương 8',
        icon: '📚',
        color: 'from-cyan-400 to-blue-600',
        unlocked: c58.done >= c58.total && c58.total > 0,
        progress: `${c58.done}/${c58.total}`,
      },
      {
        id: 'law-dm1',
        title: 'Chinh phục Đề mẫu 1',
        desc: 'Hoàn thành trọn 50 câu Đề thi mẫu 1',
        icon: '📝',
        color: 'from-indigo-400 to-teal-500',
        unlocked: dm1Done >= dm1Qs.length && dm1Qs.length > 0,
        progress: `${dm1Done}/${dm1Qs.length}`,
      },
      {
        id: 'law-streak',
        title: 'Kiên trì 7 ngày',
        desc: 'Duy trì chuỗi học liên tiếp 7 ngày',
        icon: '🔥',
        color: 'from-amber-400 to-orange-500',
        unlocked: state.streak.count >= 7,
        progress: `${Math.min(state.streak.count, 7)}/7`,
      },
      {
        id: 'law-exam9',
        title: 'Thủ khoa 9+',
        desc: 'Đạt từ 9,0 điểm trở lên ở một đề thi thử',
        icon: '🏆',
        color: 'from-yellow-400 to-amber-500',
        unlocked: bestScore >= 9,
        progress: bestScore > 0 ? `${bestScore.toFixed(1)}/10` : 'Chưa thi',
      },
      {
        id: 'law-all',
        title: `Hoàn tất ${totalQ}/${totalQ}`,
        desc: 'Đúng trên 80% toàn bộ ngân hàng PLĐC',
        icon: '👑',
        color: 'from-indigo-500 via-sky-500 to-teal-500',
        unlocked: totalAnswered >= totalQ && totalQ > 0 && totalCorrect / totalQ >= 0.8,
        progress: `${totalAnswered}/${totalQ}`,
      },
    ];
  }

  const c5 = chStats(5);
  const c6 = chStats(6);
  const c7 = chStats(7);
  const _ = SUBJECTS[subject];
  void _;

  return [
    {
      id: 'first-step',
      title: 'Khởi đầu vững chắc',
      desc: 'Trả lời câu hỏi đầu tiên',
      icon: '🚀',
      color: 'from-orange-300 to-rose-400',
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
      color: 'from-orange-400 to-amber-500',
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
      desc: `Trả lời đúng ${hardTarget} câu Khó / Vận dụng cao`,
      icon: '🧠',
      color: 'from-rose-400 to-pink-600',
      unlocked: hardCorrect >= hardTarget,
      progress: `${Math.min(hardCorrect, hardTarget)}/${hardTarget} (${hardQs.length} câu)`,
    },
    {
      id: 'completionist',
      title: `Hoàn tất ${totalQ}/${totalQ}`,
      desc: 'Trả lời đúng trên 80% toàn bộ ngân hàng câu hỏi',
      icon: '👑',
      color: 'from-rose-400 via-purple-500 to-indigo-500',
      unlocked: totalAnswered >= totalQ && totalQ > 0 && totalCorrect / totalQ >= 0.8,
      progress: `${totalAnswered}/${totalQ}`,
    },
  ];
}
