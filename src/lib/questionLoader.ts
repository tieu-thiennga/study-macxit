import { LectureChapter, Question, SubjectId, TheorySection } from '../types';

export interface DataValidationError {
  file: string;
  questionId?: string;
  message: string;
}

export interface DiscoveredDeck {
  id: string;
  label: string;
  file: string;
  count: number;
  isTextbook: boolean;
  chapters: number[];
  questions: Question[];
}

export interface LoadedSubjectData {
  id: SubjectId;
  shortName: string;
  name: string;
  subtitle: string;
  chapterTitles: Record<number, string>;
  questions: Question[];
  textbookQuestions: Question[];
  extraQuestions: Question[];
  chapters: number[];
  decks: DiscoveredDeck[];
  theory: TheorySection[];
  lectures: LectureChapter[];
  errors: DataValidationError[];
}

interface RawMeta {
  id?: string;
  shortName?: string;
  name?: string;
  subtitle?: string;
  chapters?: Record<string, string>;
}

const CNXH_MODULES = import.meta.glob('../data/cnxhkh/*.json', { eager: true, import: 'default' }) as Record<
  string,
  unknown
>;
const PLDC_MODULES = import.meta.glob('../data/pldc/*.json', { eager: true, import: 'default' }) as Record<
  string,
  unknown
>;

function prettifyDeckName(fileName: string): string {
  return fileName
    .replace(/\.json$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function validateAndLoadSubject(
  subjectId: SubjectId,
  modules: Record<string, unknown>,
  seenIds: Map<string, string>
): LoadedSubjectData {
  const errors: DataValidationError[] = [];
  let meta: RawMeta = {};
  let theory: TheorySection[] = [];
  let lectures: LectureChapter[] = [];
  const decks: DiscoveredDeck[] = [];
  const allQuestions: Question[] = [];

  const entries = Object.entries(modules).sort(([a], [b]) => a.localeCompare(b, 'vi'));

  for (const [path, raw] of entries) {
    const file = path.split('/').pop() || path;

    if (file === 'meta.json') {
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        meta = raw as RawMeta;
      } else {
        errors.push({ file, message: 'meta.json phải là một object JSON hợp lệ.' });
      }
      continue;
    }

    if (file === 'ly_thuyet.json') {
      if (Array.isArray(raw)) {
        theory = raw as TheorySection[];
      } else {
        errors.push({ file, message: 'ly_thuyet.json phải là một mảng JSON chứa các mục lý thuyết.' });
      }
      continue;
    }

    if (file === 'bai_giang.json') {
      if (Array.isArray(raw)) {
        lectures = (raw as LectureChapter[]).sort((a, b) => a.chapter - b.chapter);
      } else {
        errors.push({ file, message: 'bai_giang.json phải là một mảng JSON chứa các chương bài giảng.' });
      }
      continue;
    }

    // Question deck JSON file
    if (!Array.isArray(raw)) {
      errors.push({
        file,
        message: `File đề "${file}" không đúng định dạng: nội dung gốc phải là mảng JSON [...]`,
      });
      continue;
    }

    const deckQuestions: Question[] = [];
    const deckId = file.replace(/\.json$/i, '');
    let inferredLabel = '';

    raw.forEach((item, idx) => {
      const pos = `vị trí #${idx + 1}`;
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        errors.push({ file, message: `Câu ở ${pos} không phải object JSON.` });
        return;
      }
      const q = item as Record<string, unknown>;

      if (typeof q.id !== 'string' || !q.id.trim()) {
        errors.push({ file, message: `Câu ở ${pos} thiếu trường "id" hợp lệ (chuỗi không rỗng).` });
        return;
      }
      const qid = q.id.trim();

      const dupFile = seenIds.get(qid);
      if (dupFile) {
        errors.push({
          file,
          questionId: qid,
          message: `Trùng id "${qid}" (đã tồn tại trong file ${dupFile}).`,
        });
        return;
      }

      if (typeof q.chapter !== 'number' || !Number.isInteger(q.chapter) || q.chapter < 1) {
        errors.push({ file, questionId: qid, message: `Câu "${qid}": trường "chapter" phải là số nguyên >= 1.` });
        return;
      }

      if (typeof q.question !== 'string' || !q.question.trim()) {
        errors.push({ file, questionId: qid, message: `Câu "${qid}": thiếu nội dung "question".` });
        return;
      }

      if (
        !Array.isArray(q.options) ||
        q.options.length < 2 ||
        q.options.some((o) => typeof o !== 'string' || !o.trim())
      ) {
        errors.push({
          file,
          questionId: qid,
          message: `Câu "${qid}": "options" phải là mảng tối thiểu 2 đáp án chuỗi không rỗng.`,
        });
        return;
      }

      if (
        typeof q.answerIndex !== 'number' ||
        !Number.isInteger(q.answerIndex) ||
        q.answerIndex < 0 ||
        q.answerIndex >= q.options.length
      ) {
        errors.push({
          file,
          questionId: qid,
          message: `Câu "${qid}": "answerIndex" phải là số nguyên từ 0 đến ${q.options.length - 1}.`,
        });
        return;
      }

      seenIds.set(qid, file);

      const deckLabel =
        typeof q.deckLabel === 'string' && q.deckLabel.trim()
          ? q.deckLabel.trim()
          : prettifyDeckName(file);
      if (!inferredLabel) inferredLabel = deckLabel;

      const normalized: Question = {
        id: qid,
        chapter: q.chapter,
        number: typeof q.number === 'number' ? q.number : idx + 1,
        section: typeof q.section === 'string' && q.section.trim() ? q.section.trim() : String(q.chapter),
        difficulty:
          q.difficulty === 'Dễ' ||
          q.difficulty === 'Trung bình' ||
          q.difficulty === 'Khó' ||
          q.difficulty === 'Vận dụng cao'
            ? q.difficulty
            : 'Trung bình',
        question: q.question.trim(),
        options: (q.options as string[]).map((o) => o.trim()),
        answerIndex: q.answerIndex,
        explanation: typeof q.explanation === 'string' ? q.explanation.trim() : '',
        textbookRef: typeof q.textbookRef === 'string' ? q.textbookRef.trim() : '',
        deckId: typeof q.deckId === 'string' && q.deckId.trim() ? q.deckId.trim() : deckId,
        deckLabel,
      };
      if (q.source === 'pdf' || q.source === 'docx' || q.source === 'olympic' || q.source === 'tonghop50' || q.source === 'ch5_bk') {
        normalized.source = q.source;
      }
      if (q.deck === 'dm1' || q.deck === 'dm2' || q.deck === 's40' || q.deck === 'bank') {
        normalized.deck = q.deck;
      }

      deckQuestions.push(normalized);
      allQuestions.push(normalized);
    });

    if (deckQuestions.length > 0) {
      const chs = Array.from(new Set(deckQuestions.map((x) => x.chapter))).sort((a, b) => a - b);
      const isTextbook = subjectId === 'cnxh' ? !deckQuestions[0].source : false;
      decks.push({
        id: deckId,
        label: inferredLabel || prettifyDeckName(file),
        file,
        count: deckQuestions.length,
        isTextbook,
        chapters: chs,
        questions: deckQuestions,
      });
    }
  }

  // Order decks naturally: textbook chapters first (CNXHKH), sample exams first (PLĐC)
  const PLDC_ORDER: Record<string, number> = {
    de_mau_1: 1,
    de_mau_2: 2,
    bo_40_cau: 3,
    bo_200_pldc: 4,
    bo_700_pldc: 5,
    ngan_hang_chon_loc: 6,
  };
  decks.sort((a, b) => {
    if (subjectId === 'pldc') {
      const oa = PLDC_ORDER[a.id] ?? 99;
      const ob = PLDC_ORDER[b.id] ?? 99;
      if (oa !== ob) return oa - ob;
    } else if (a.isTextbook !== b.isTextbook) {
      return a.isTextbook ? -1 : 1;
    }
    return a.file.localeCompare(b.file, 'vi');
  });

  const textbookQuestions = decks.filter((d) => d.isTextbook).flatMap((d) => d.questions);
  const extraQuestions = decks.filter((d) => !d.isTextbook).flatMap((d) => d.questions);
  const orderedQuestions =
    subjectId === 'cnxh' ? [...textbookQuestions, ...extraQuestions] : decks.flatMap((d) => d.questions);

  const chapterTitles: Record<number, string> = {};
  if (meta.chapters) {
    for (const [k, v] of Object.entries(meta.chapters)) {
      const num = Number(k);
      if (Number.isInteger(num) && typeof v === 'string') {
        chapterTitles[num] = v;
      }
    }
  }

  const chapters = Array.from(new Set(orderedQuestions.map((q) => q.chapter))).sort((a, b) => a - b);

  return {
    id: subjectId,
    shortName: meta.shortName || (subjectId === 'cnxh' ? 'CNXHKH' : 'PLĐC'),
    name:
      meta.name ||
      (subjectId === 'cnxh' ? 'Chủ nghĩa Xã hội Khoa học' : 'Pháp luật Đại cương'),
    subtitle: meta.subtitle || '',
    chapterTitles,
    questions: orderedQuestions,
    textbookQuestions: subjectId === 'cnxh' ? textbookQuestions : orderedQuestions,
    extraQuestions: subjectId === 'cnxh' ? extraQuestions : [],
    chapters,
    decks,
    theory,
    lectures,
    errors,
  };
}

const globalSeenIds = new Map<string, string>();

export const CNXH_DATA = validateAndLoadSubject('cnxh', CNXH_MODULES, globalSeenIds);
export const PLDC_DATA = validateAndLoadSubject('pldc', PLDC_MODULES, globalSeenIds);

export const ALL_DATA_ERRORS: DataValidationError[] = [
  ...CNXH_DATA.errors,
  ...PLDC_DATA.errors,
];

if (ALL_DATA_ERRORS.length > 0) {
  console.error('[Kiểm tra dữ liệu đề thi] Phát hiện lỗi định dạng hoặc trùng id:', ALL_DATA_ERRORS);
}

export const SUBJECT_DATA_MAP: Record<SubjectId, LoadedSubjectData> = {
  cnxh: CNXH_DATA,
  pldc: PLDC_DATA,
};
