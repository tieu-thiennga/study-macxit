export type Difficulty = 'Dễ' | 'Trung bình' | 'Khó' | 'Vận dụng cao';

export type SubjectId = 'cnxh' | 'pldc';

export type ChapterNumber = number;

export type LawDeck = 'dm1' | 'dm2' | 's40' | 'bank';

export type QuestionSource = 'pdf' | 'docx' | 'olympic' | 'tonghop50' | 'ch5_bk';

export interface Question {
  id: string;
  chapter: ChapterNumber;
  number: number;
  section: string;
  difficulty: Difficulty;
  question: string;
  options: string[];
  answerIndex: number; // 0..options.length-1
  explanation: string;
  textbookRef: string;
  source?: QuestionSource;
  deck?: LawDeck;
  deckId?: string;
  deckLabel?: string;
}

export const SOURCE_META: Record<QuestionSource, { label: string; short: string; chipCls: string }> = {
  pdf: { label: 'Đề thi PDF', short: 'Đề thi PDF', chipCls: 'chip-warn' },
  docx: { label: 'Văn kiện Đại hội XIV', short: 'Văn kiện', chipCls: 'chip-ok' },
  olympic: { label: 'Olympic Bộ GD&ĐT', short: 'Olympic', chipCls: 'chip-info' },
  tonghop50: { label: 'Đề tổng hợp 50 câu', short: 'Tổng hợp 50', chipCls: 'chip-warn' },
  ch5_bk: { label: 'Đề Ch.5 ĐHBK', short: 'Ch.5 ĐHBK', chipCls: 'chip-ok' },
};

export interface QuestionAttempt {
  selectedIndex: number;
  isCorrect: boolean;
  attempts: number;
  lastAnsweredAt: string;
}

export interface ExamRecord {
  id: string;
  createdAt: string;
  scope: string;
  total: number;
  correct: number;
  score10: number;
  durationSec: number;
}

export interface StudyState {
  answers: Record<string, QuestionAttempt>; // keyed by question id
  bookmarks: string[];
  lastVisited: {
    questionId: string | null;
    chapter: ChapterNumber | 'all';
    section: string | 'all';
    difficulty: Difficulty | 'all';
    mode: 'practice' | 'review_wrong' | 'bookmarks';
    deck?: LawDeck | 'all';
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

export type ActiveTab = 'hub' | 'home' | 'practice' | 'exam' | 'theory' | 'lecture' | 'notebook' | 'stats';

export type LectureBlock =
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'callout'; label: string; text: string }
  | { type: 'table'; headers: string[]; rows: string[][] };

export interface LectureSection {
  code: string;
  title: string;
  blocks: LectureBlock[];
}

export interface LectureChapter {
  chapter: number;
  title: string;
  pages: string;
  overview: string;
  sections: LectureSection[];
  reviewQuestions?: string[];
}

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

export interface ChapterMeta {
  num: ChapterNumber;
  short: string;
  title: string;
  pages: string;
  accent: string;
  gradient: string;
  sections: { code: string; label: string }[];
}

export interface SubjectMeta {
  id: SubjectId;
  shortName: string;
  name: string;
  subtitle: string;
  badge: string;
  description: string;
  sourceLabel: string;
  chapters: ChapterNumber[];
  chapterInfo: Record<number, ChapterMeta>;
  defaultQuestionId: string;
  extraTag: string;
}

export const CNXH_CHAPTER_INFO: Record<number, ChapterMeta> = {
  5: {
    num: 5,
    short: 'Chương 5',
    title: 'Cơ cấu xã hội - giai cấp và liên minh giai cấp, tầng lớp',
    pages: 'tr. 46 – 56',
    accent: '#dc8367',
    gradient: 'ch-card-5',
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
    accent: '#8f6cc9',
    gradient: 'ch-card-6',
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
    accent: '#4ea398',
    gradient: 'ch-card-7',
    sections: [
      { code: '7.1', label: '7.1. Khái niệm, vị trí & chức năng' },
      { code: '7.2', label: '7.2. Cơ sở xây dựng gia đình mới' },
      { code: '7.3', label: '7.3. Gia đình Việt Nam hiện nay' },
    ],
  },
};

export const PLDC_CHAPTER_INFO: Record<number, ChapterMeta> = {
  1: {
    num: 1,
    short: 'Chương 1',
    title: 'Khái niệm cơ bản về Nhà nước',
    pages: 'Nguồn gốc • Hình thức',
    accent: '#5570d8',
    gradient: 'ch-card-1',
    sections: [{ code: 'L1', label: 'Nguồn gốc, bản chất, chức năng & hình thức NN' }],
  },
  2: {
    num: 2,
    short: 'Chương 2',
    title: 'Bộ máy Nhà nước CHXHCN Việt Nam',
    pages: 'QH • CP • Tòa án • VKS',
    accent: '#6b63d6',
    gradient: 'ch-card-2',
    sections: [{ code: 'L2', label: 'Cơ cấu tổ chức trung ương, địa phương & Hiến pháp' }],
  },
  3: {
    num: 3,
    short: 'Chương 3',
    title: 'Pháp luật, QPPL, QHPL & VPPL',
    pages: 'Trọng tâm thi cử',
    accent: '#2f8f83',
    gradient: 'ch-card-3',
    sections: [{ code: 'L3', label: 'Thuộc tính PL, QPPL, QHPL, VPPL & trách nhiệm PL' }],
  },
  4: {
    num: 4,
    short: 'Chương 4',
    title: 'Hình thức Pháp luật & VBQPPL',
    pages: 'Thẩm quyền ban hành',
    accent: '#4b86c9',
    gradient: 'ch-card-4',
    sections: [{ code: 'L4', label: 'Tập quán pháp, tiền lệ pháp & hệ thống VBQPPL' }],
  },
  5: {
    num: 5,
    short: 'Chương 5',
    title: 'Hệ thống Pháp luật Việt Nam',
    pages: 'Cấu trúc & ngành luật',
    accent: '#6476cf',
    gradient: 'ch-card-1',
    sections: [{ code: 'L5', label: 'QPPL → Chế định → Ngành luật & tiêu chí phân định' }],
  },
  6: {
    num: 6,
    short: 'Chương 6',
    title: 'Luật Dân sự & Tố tụng Dân sự',
    pages: 'Sở hữu • Thừa kế • HĐ',
    accent: '#349386',
    gradient: 'ch-card-3',
    sections: [{ code: 'L6', label: 'Quan hệ tài sản, nhân thân, thừa kế & bồi thường' }],
  },
  7: {
    num: 7,
    short: 'Chương 7',
    title: 'Luật Hình sự & Tố tụng Hình sự',
    pages: 'Tội phạm • Hình phạt',
    accent: '#7a63cc',
    gradient: 'ch-card-2',
    sections: [{ code: 'L7', label: 'Cấu thành tội phạm, hình phạt & tố tụng hình sự' }],
  },
  8: {
    num: 8,
    short: 'Chương 8',
    title: 'Luật Hành chính & TTHC',
    pages: 'Xử phạt • Khiếu nại',
    accent: '#4583b8',
    gradient: 'ch-card-4',
    sections: [{ code: 'L8', label: 'Xử phạt VPHC, biện pháp khắc phục & khiếu kiện' }],
  },
};

export const CHAPTER_INFO = CNXH_CHAPTER_INFO;

export const SUBJECTS: Record<SubjectId, SubjectMeta> = {
  cnxh: {
    id: 'cnxh',
    shortName: 'CNXHKH',
    name: 'Chủ nghĩa Xã hội Khoa học',
    subtitle: 'Chương 5 – 6 – 7 • Giáo trình tr. 46–81',
    badge: 'Peach Studio',
    description: 'Ôn trọn bộ 521 câu giáo trình (Ch.5–7) kèm 385 câu bổ sung: PDF, Văn kiện XIV, Olympic Bộ GD&ĐT (215), Đề tổng hợp (50) & Ch.5 ĐHBK (52).',
    sourceLabel: 'Giáo trình “Nhập môn Chủ nghĩa Xã hội Khoa học” + Đề PDF/Văn kiện + Olympic Bộ GD&ĐT + Đề ĐHBK',
    chapters: [5, 6, 7],
    chapterInfo: CNXH_CHAPTER_INFO,
    defaultQuestionId: 'c5-1',
    extraTag: '+385 đề bổ sung',
  },
  pldc: {
    id: 'pldc',
    shortName: 'PLĐC',
    name: 'Pháp luật Đại cương',
    subtitle: '8 Chương • Nhà nước & Các ngành luật',
    badge: 'Indigo Mint',
    description: 'Tổng hợp từ bộ tài liệu VnDoc & ngân hàng câu hỏi PLĐC: Đề thi mẫu 1, Đề thi mẫu 2, Bộ 40 câu & 115 câu chọn lọc.',
    sourceLabel: 'Đề cương & Bộ đề Pháp luật Đại cương (VnDoc • Đề mẫu 1 & 2 • Bộ 40 câu • Ngân hàng chọn lọc)',
    chapters: [1, 2, 3, 4, 5, 6, 7, 8],
    chapterInfo: PLDC_CHAPTER_INFO,
    defaultQuestionId: 'law-dm1-1',
    extraTag: '3 bộ đề mẫu',
  },
};

export const SUBJECT_LIST: SubjectId[] = ['cnxh', 'pldc'];

export const LAW_DECK_LABELS: Record<LawDeck, { short: string; title: string; badge: string; desc: string }> = {
  dm1: {
    short: 'Đề mẫu 1',
    title: 'Đề thi mẫu số 1',
    badge: '50 câu • VnDoc',
    desc: 'Chuẩn cấu trúc đề thi trắc nghiệm PLĐC, giữ nguyên thứ tự phương án theo bảng đáp án gốc (tr. 16).',
  },
  dm2: {
    short: 'Đề mẫu 2',
    title: 'Đề thi mẫu số 2',
    badge: '50 câu • VnDoc',
    desc: 'Bộ đề rèn luyện nâng cao bao quát 8 chương, giữ nguyên phương án theo bảng đáp án gốc (tr. 25).',
  },
  s40: {
    short: 'Bộ 40 câu',
    title: 'Bộ 40 câu tổng hợp',
    badge: '40 câu • Tổng hợp',
    desc: 'Chọn lọc từ tài liệu SinhVienThamDinh, có câu tình huống & đính chính ghi chú theo BLLĐ.',
  },
  bank: {
    short: 'Ngân hàng',
    title: 'Ngân hàng chọn lọc',
    badge: '115 câu • 8 chương',
    desc: 'Các câu trắc nghiệm đã xác minh đáp án chuẩn bao phủ đầy đủ từ Chương 1 đến Chương 8.',
  },
};

export function getChapterMeta(subject: SubjectId, ch: number): ChapterMeta {
  return (
    SUBJECTS[subject].chapterInfo[ch] || {
      num: ch,
      short: `Chương ${ch}`,
      title: `Chương ${ch}`,
      pages: '',
      accent: '#8f6cc9',
      gradient: 'ch-card-6',
      sections: [],
    }
  );
}

export const DIFFICULTIES: Difficulty[] = ['Dễ', 'Trung bình', 'Khó', 'Vận dụng cao'];

export const LETTERS = ['A', 'B', 'C', 'D'] as const;
