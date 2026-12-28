export type Difficulty = 'Dễ' | 'Trung bình' | 'Khó' | 'Vận dụng cao';

export type ChapterNumber = 5 | 6 | 7;

export interface Question {
  id: string;
  chapter: ChapterNumber;
  number: number;
  section: string;
  difficulty: Difficulty;
  question: string;
  options: [string, string, string, string];
  answerIndex: number; // 0..3
  explanation: string;
  textbookRef: string;
}

export interface QuestionAttempt {
  selectedIndex: number;
  isCorrect: boolean;
  attempts: number;
  lastAnsweredAt: string;
}

export interface ExamRecord {
  id: string;
  createdAt: string;
  scope: string; // e.g., "Tổng hợp (50 câu)"
  total: number;
  correct: number;
  score10: number;
  durationSec: number;
}

export interface StudyState {
  answers: Record<string, QuestionAttempt>; // keyed by question id
  bookmarks: string[]; // array of question ids
  lastVisited: {
    questionId: string | null;
    chapter: ChapterNumber | 'all';
    section: string | 'all';
    difficulty: Difficulty | 'all';
    mode: 'practice' | 'review_wrong' | 'bookmarks';
  };
  streak: {
    count: number;
    lastStudyDate: string | null; // YYYY-MM-DD
  };
  dailyAnswered: Record<string, number>; // YYYY-MM-DD -> count
  examHistory: ExamRecord[];
  seenWelcome: boolean;
  updatedAt: string;
}

export interface LocalAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  isCloud?: boolean;
}

export type ActiveTab = 'home' | 'practice' | 'exam' | 'theory' | 'stats';

export interface TheorySection {
  code: string;
  chapter: ChapterNumber;
  title: string;
  pages: string;
  summary: string;
  keyPoints: {
    heading: string;
    bullets: string[];
  }[];
  quotes?: {
    text: string;
    author: string;
  }[];
}

export const CHAPTER_INFO: Record<
  ChapterNumber,
  {
    num: ChapterNumber;
    short: string;
    title: string;
    pages: string;
    accent: string;
    gradient: string;
    sections: { code: string; label: string }[];
  }
> = {
  5: {
    num: 5,
    short: 'Chương 5',
    title: 'Cơ cấu xã hội - giai cấp và liên minh giai cấp, tầng lớp',
    pages: 'tr. 46 – 56',
    accent: '#38bdf8',
    gradient: 'from-sky-400/30 via-blue-500/20 to-indigo-500/25',
    sections: [
      { code: '5.1', label: '5.1. Cơ cấu xã hội - giai cấp trong TKQĐ' },
      { code: '5.2', label: '5.2. Liên minh giai cấp, tầng lớp' },
      { code: '5.3', label: '5.3. Thực tiễn Việt Nam' },
    ],
  },
  6: {
    num: 6,
    short: 'Chương 6',
    title: 'Vấn đề dân tộc và tôn giáo trong thời kỳ quá độ',
    pages: 'tr. 57 – 69',
    accent: '#a78bfa',
    gradient: 'from-violet-400/30 via-purple-500/20 to-fuchsia-500/25',
    sections: [
      { code: '6.1', label: '6.1. Vấn đề dân tộc' },
      { code: '6.2', label: '6.2. Vấn đề tôn giáo' },
      { code: '6.3', label: '6.3. Quan hệ dân tộc & tôn giáo ở VN' },
    ],
  },
  7: {
    num: 7,
    short: 'Chương 7',
    title: 'Vấn đề gia đình trong thời kỳ quá độ lên CNXH',
    pages: 'tr. 70 – 81',
    accent: '#34d399',
    gradient: 'from-emerald-400/30 via-teal-500/20 to-cyan-500/25',
    sections: [
      { code: '7.1', label: '7.1. Khái niệm, vị trí & chức năng' },
      { code: '7.2', label: '7.2. Cơ sở xây dựng gia đình mới' },
      { code: '7.3', label: '7.3. Gia đình Việt Nam hiện nay' },
    ],
  },
};

export const DIFFICULTIES: Difficulty[] = ['Dễ', 'Trung bình', 'Khó', 'Vận dụng cao'];

export const LETTERS = ['A', 'B', 'C', 'D'] as const;
