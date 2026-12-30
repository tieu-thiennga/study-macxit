import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  BookCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileText,
  Home,
  Moon,
  Pause,
  Play,
  ShieldAlert,
  Sun,
  User,
} from 'lucide-react';
import {
  ActiveTab,
  ChapterNumber,
  ExamRecord,
  LocalAccount,
  Question,
  StudyState,
  SubjectId,
} from './types';
import {
  ALL_DATA_ERRORS,
  CNXH_DATA,
  PLDC_DATA,
  SUBJECT_DATA_MAP,
} from './lib/questionLoader';
import {
  createEmptyState,
  getActiveUser,
  getSavedReduceMotion,
  getSavedTheme,
  loadLocalState,
  mergeStudyStates,
  pullCloudState,
  pushCloudState,
  saveLocalState,
  saveReduceMotion,
  saveTheme,
  todayISO,
  updateStreak,
} from './lib/storage';
import { isSupabaseConfigured } from './lib/supabase';
import { SubjectHubView } from './components/SubjectHubView';
import { PracticeView } from './components/PracticeView';
import { ExamView } from './components/ExamView';
import { TheoryView } from './components/TheoryView';
import { StatsView } from './components/StatsView';
import { AuthModal } from './components/AuthModal';
import { TheoryDrawer } from './components/TheoryDrawer';
import { ModalShell } from './components/GlassUI';
import { SwanMascot } from './components/SwanMascot';

const QUESTION_LOOKUP = new Map<string, Question>(
  [...CNXH_DATA.questions, ...PLDC_DATA.questions].map((q) => [q.id, q])
);

const MOBILE_BOTTOM_NAV: {
  id: 'hub' | 'practice' | 'exam' | 'theory';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'hub', label: 'Trang chủ', icon: Home },
  { id: 'practice', label: 'Luyện tập', icon: BookCheck },
  { id: 'exam', label: 'Thi thử', icon: FileText },
  { id: 'theory', label: 'Lý thuyết', icon: BookOpen },
];

const SIDEBAR_ITEMS: {
  id: 'hub' | 'practice' | 'exam' | 'theory' | 'stats';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'hub', label: 'Trang chủ', icon: Home },
  { id: 'practice', label: 'Luyện tập', icon: BookCheck },
  { id: 'exam', label: 'Thi thử', icon: FileText },
  { id: 'theory', label: 'Lý thuyết', icon: BookOpen },
  { id: 'stats', label: 'Thành tích', icon: BarChart3 },
];

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => getSavedTheme());
  const [reduceMotion, setReduceMotion] = useState<boolean>(() => getSavedReduceMotion());
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [user, setUser] = useState<LocalAccount | null>(() => getActiveUser());
  const [subject, setSubject] = useState<SubjectId>('cnxh');
  const [states, setStates] = useState<Record<SubjectId, StudyState>>(() => {
    const uid = getActiveUser()?.id ?? null;
    return {
      cnxh: loadLocalState(uid, 'cnxh'),
      pldc: loadLocalState(uid, 'pldc'),
    };
  });
  const [activeTab, setActiveTab] = useState<ActiveTab>('hub');
  const [isTakingExam, setIsTakingExam] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [theorySection, setTheorySection] = useState<string | null>(null);
  const [autoStartExam, setAutoStartExam] = useState<number | null>(null);
  const [leaveWarnOpen, setLeaveWarnOpen] = useState(false);

  const pushTimerRef = useRef<number | null>(null);
  const allowLeaveRef = useRef(false);
  const guardPushedRef = useRef(false);

  const currentData = SUBJECT_DATA_MAP[subject];
  const currentState = states[subject];

  // Sync theme, reduce-motion & meta theme-color
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#171311' : '#EDE3DB');
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-reduce-motion', reduceMotion ? 'true' : 'false');
    saveReduceMotion(reduceMotion);
  }, [reduceMotion]);

  // Pull cloud states for both subjects if signed in with Supabase
  useEffect(() => {
    if (!user?.isCloud || !isSupabaseConfigured) return;
    let cancelled = false;
    Promise.all([pullCloudState(user.id, 'cnxh'), pullCloudState(user.id, 'pldc')]).then(
      ([cnxhCloud, pldcCloud]) => {
        if (cancelled) return;
        setStates((prev) => {
          const nextCnxh = cnxhCloud ? mergeStudyStates(prev.cnxh, cnxhCloud) : prev.cnxh;
          const nextPldc = pldcCloud ? mergeStudyStates(prev.pldc, pldcCloud) : prev.pldc;
          if (cnxhCloud) saveLocalState(user.id, nextCnxh, 'cnxh');
          if (pldcCloud) saveLocalState(user.id, nextPldc, 'pldc');
          return { cnxh: nextCnxh, pldc: nextPldc };
        });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.isCloud]);

  // Accidental reload / back-swipe guard
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (allowLeaveRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  useEffect(() => {
    if (!guardPushedRef.current) {
      window.history.pushState({ studyGuard: true }, '', window.location.href);
      guardPushedRef.current = true;
    }
    const onPopState = () => {
      if (allowLeaveRef.current) return;
      window.history.pushState({ studyGuard: true }, '', window.location.href);
      setLeaveWarnOpen(true);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const persistState = useCallback(
    (targetSubject: SubjectId, updater: (prev: StudyState) => StudyState) => {
      setStates((prevAll) => {
        const next = { ...updater(prevAll[targetSubject]), updatedAt: new Date().toISOString() };
        saveLocalState(user?.id ?? null, next, targetSubject);
        if (user?.isCloud && isSupabaseConfigured) {
          if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
          pushTimerRef.current = window.setTimeout(() => {
            pushCloudState(user.id, user.name, next, targetSubject);
          }, 1200);
        }
        return { ...prevAll, [targetSubject]: next };
      });
    },
    [user]
  );

  const handleSelectAnswer = useCallback(
    (q: Question, selectedIndex: number) => {
      const isCorrect = selectedIndex === q.answerIndex;
      const today = todayISO();
      persistState(subject, (prev) => {
        const prevAtt = prev.answers[q.id];
        return {
          ...prev,
          answers: {
            ...prev.answers,
            [q.id]: {
              selectedIndex,
              isCorrect,
              attempts: (prevAtt?.attempts || 0) + 1,
              lastAnsweredAt: new Date().toISOString(),
            },
          },
          streak: updateStreak(prev.streak),
          dailyAnswered: {
            ...prev.dailyAnswered,
            [today]: (prev.dailyAnswered[today] || 0) + (prevAtt ? 0 : 1),
          },
          lastVisited: { ...prev.lastVisited, questionId: q.id },
        };
      });
    },
    [persistState, subject]
  );

  const handleToggleBookmark = useCallback(
    (qid: string) => {
      persistState(subject, (prev) => {
        const has = prev.bookmarks.includes(qid);
        return {
          ...prev,
          bookmarks: has ? prev.bookmarks.filter((id) => id !== qid) : [...prev.bookmarks, qid],
        };
      });
    },
    [persistState, subject]
  );

  const handleUpdateFilter = useCallback(
    (patch: Partial<StudyState['lastVisited']>) => {
      persistState(subject, (prev) => ({
        ...prev,
        lastVisited: { ...prev.lastVisited, ...patch },
      }));
    },
    [persistState, subject]
  );

  const handleFinishExam = useCallback(
    (rec: ExamRecord, detailAnswers: Record<string, number>) => {
      const today = todayISO();
      persistState(subject, (prev) => {
        const nextAnswers = { ...prev.answers };
        let newCount = 0;
        for (const [qid, sel] of Object.entries(detailAnswers)) {
          const q = QUESTION_LOOKUP.get(qid);
          if (!q) continue;
          const prevAtt = nextAnswers[qid];
          if (!prevAtt) newCount += 1;
          nextAnswers[qid] = {
            selectedIndex: sel,
            isCorrect: sel === q.answerIndex,
            attempts: (prevAtt?.attempts || 0) + 1,
            lastAnsweredAt: new Date().toISOString(),
          };
        }
        return {
          ...prev,
          answers: nextAnswers,
          streak: updateStreak(prev.streak),
          dailyAnswered: {
            ...prev.dailyAnswered,
            [today]: (prev.dailyAnswered[today] || 0) + newCount,
          },
          examHistory: [rec, ...prev.examHistory].slice(0, 50),
        };
      });
    },
    [persistState, subject]
  );

  const handleAuthChange = (nextUser: LocalAccount | null, nextState?: StudyState) => {
    setUser(nextUser);
    const uid = nextUser?.id ?? null;
    setStates({
      cnxh: subject === 'cnxh' && nextState ? nextState : loadLocalState(uid, 'cnxh'),
      pldc: subject === 'pldc' && nextState ? nextState : loadLocalState(uid, 'pldc'),
    });
  };

  const handleImportState = (imported: StudyState) => {
    persistState(subject, (prev) => mergeStudyStates(prev, imported));
  };

  const handleResetAll = () => {
    const empty = createEmptyState(subject);
    empty.seenWelcome = true;
    saveLocalState(user?.id ?? null, empty, subject);
    setStates((prev) => ({ ...prev, [subject]: empty }));
    if (user?.isCloud && isSupabaseConfigured) {
      pushCloudState(user.id, user.name, empty, subject);
    }
  };

  const handleResetChapter = (ch: ChapterNumber) => {
    const chIds = new Set(currentData.questions.filter((q) => q.chapter === ch).map((q) => q.id));
    persistState(subject, (prev) => {
      const nextAns = { ...prev.answers };
      for (const id of chIds) delete nextAns[id];
      return {
        ...prev,
        answers: nextAns,
        bookmarks: prev.bookmarks.filter((id) => !chIds.has(id)),
      };
    });
  };

  const goTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (tab !== 'exam') setIsTakingExam(false);
    window.scrollTo({ top: 0 });
  };

  const openSubject = (nextSubject: SubjectId, tab: ActiveTab = 'practice') => {
    setSubject(nextSubject);
    goTab(tab);
  };

  const handleContinueLast = () => {
    const pldcDone = Object.keys(states.pldc.answers).length;
    const target: SubjectId =
      states.pldc.updatedAt > states.cnxh.updatedAt && pldcDone > 0 ? 'pldc' : 'cnxh';
    setSubject(target);
    goTab('practice');
  };

  // Hide mobile bottom navigation bar while actively practicing or taking an exam!
  const hideMobileBottomNav = activeTab === 'practice' || (activeTab === 'exam' && isTakingExam);

  return (
    <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>
      <div className="studio-canvas min-h-screen flex">
        {/* ================= DESKTOP FLOATING COLLAPSIBLE SIDEBAR (matching video!) ================= */}
        <aside
          aria-label="Thanh điều hướng"
          className={`hidden md:flex flex-col justify-between sticky top-4 h-[calc(100vh-32px)] ml-4 my-4 p-3 studio-sidebar shrink-0 transition-[width] duration-300 ease-out z-30 ${
            sidebarOpen ? 'w-[228px]' : 'w-[76px]'
          }`}
        >
          {/* Collapse circle button on right edge */}
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label={sidebarOpen ? 'Thu gọn thanh bên' : 'Mở rộng thanh bên'}
            className="absolute -right-3 top-6 w-7 h-7 rounded-full bg-[var(--bg-paper-solid)] text-primary border border-[var(--rule-strong)] flex items-center justify-center shadow-sm cursor-pointer hover:scale-105 transition"
          >
            {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>

          <div className="space-y-5 min-w-0">
            {/* Brand */}
            <button
              type="button"
              onClick={() => goTab('hub')}
              className={`flex items-center gap-2.5 w-full px-1.5 py-1 cursor-pointer ${
                sidebarOpen ? '' : 'justify-center'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-[#FFF9F4] flex items-center justify-center shrink-0">
                <SwanMascot mood="logo" size={28} />
              </div>
              {sidebarOpen && (
                <div className="text-left leading-tight min-w-0">
                  <div className="font-display text-[17px] font-semibold text-[var(--sidebar-ink)] truncate">
                    Tiểu Thiên Nga
                  </div>
                  <div className="text-[11px] text-[var(--sidebar-muted)] truncate">
                    Góc học tập
                  </div>
                </div>
              )}
            </button>

            {/* Subject switcher pill inside sidebar */}
            {sidebarOpen && (
              <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-black/15">
                {(['cnxh', 'pldc'] as SubjectId[]).map((sid) => (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => setSubject(sid)}
                    className={`min-h-[36px] rounded-full text-xs font-semibold cursor-pointer transition ${
                      subject === sid
                        ? 'bg-[#FFF9F4] text-[#1F1916]'
                        : 'text-[var(--sidebar-muted)] hover:text-white'
                    }`}
                  >
                    {SUBJECT_DATA_MAP[sid].shortName}
                  </button>
                ))}
              </div>
            )}

            {/* Nav links */}
            <nav className="space-y-1">
              {SIDEBAR_ITEMS.map(({ id, label, icon: Icon }) => {
                const active = activeTab === id || (id === 'hub' && activeTab === 'home');
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => goTab(id)}
                    title={sidebarOpen ? undefined : label}
                    className={`w-full min-h-[46px] px-3 rounded-[14px] flex items-center gap-3 text-[15px] font-medium cursor-pointer transition ${
                      sidebarOpen ? '' : 'justify-center px-0'
                    } ${
                      active
                        ? 'bg-[var(--sidebar-active-bg)] text-[var(--sidebar-active-ink)] font-semibold'
                        : 'text-[var(--sidebar-ink)]/90 hover:bg-[var(--sidebar-hover-bg)]'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    {sidebarOpen && <span className="truncate">{label}</span>}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom controls */}
          <div className="space-y-1.5 pt-3 border-t border-[var(--sidebar-border)]">
            <button
              type="button"
              onClick={() => setReduceMotion((r) => !r)}
              title={reduceMotion ? 'Bật chuyển động' : 'Tắt chuyển động'}
              className={`w-full min-h-[44px] px-3 rounded-[12px] flex items-center gap-3 text-sm text-[var(--sidebar-ink)]/85 hover:bg-[var(--sidebar-hover-bg)] cursor-pointer transition ${
                sidebarOpen ? '' : 'justify-center px-0'
              }`}
            >
              {reduceMotion ? <Play className="w-4 h-4 shrink-0" /> : <Pause className="w-4 h-4 shrink-0" />}
              {sidebarOpen && <span className="truncate">{reduceMotion ? 'Đã tắt chuyển động' : 'Tắt chuyển động'}</span>}
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title={theme === 'dark' ? 'Chuyển nền sáng' : 'Chuyển nền tối'}
              className={`w-full min-h-[44px] px-3 rounded-[12px] flex items-center gap-3 text-sm text-[var(--sidebar-ink)]/85 hover:bg-[var(--sidebar-hover-bg)] cursor-pointer transition ${
                sidebarOpen ? '' : 'justify-center px-0'
              }`}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 shrink-0 text-[var(--beak)]" /> : <Moon className="w-4 h-4 shrink-0" />}
              {sidebarOpen && <span className="truncate">{theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}</span>}
            </button>

            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              title={user ? user.name : 'Đăng nhập'}
              className={`w-full min-h-[48px] px-3 rounded-[14px] bg-black/15 hover:bg-black/25 flex items-center gap-2.5 text-sm font-medium text-[var(--sidebar-ink)] cursor-pointer transition ${
                sidebarOpen ? '' : 'justify-center px-0'
              }`}
            >
              <User className="w-4 h-4 shrink-0" />
              {sidebarOpen && <span className="truncate">{user ? user.name : 'Đăng nhập'}</span>}
            </button>
          </div>
        </aside>

        {/* ================= MAIN CONTENT AREA ================= */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Mobile Slim Top Header */}
          <header className="md:hidden sticky top-0 z-30 bg-[var(--bg-canvas)] border-b border-[var(--rule)] px-3 h-14 flex items-center justify-between gap-1.5">
            {hideMobileBottomNav ? (
              <button
                type="button"
                onClick={() => goTab('hub')}
                className="min-h-[48px] pr-2 inline-flex items-center gap-1.5 text-[16px] font-medium text-primary cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>{currentData.shortName}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => goTab('hub')}
                className="min-h-[48px] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <SwanMascot mood="logo" size={26} />
                <span className="font-display text-[16px] font-semibold text-primary whitespace-nowrap">
                  Tiểu Thiên Nga
                </span>
              </button>
            )}

            <div className="flex items-center gap-0.5 shrink-0">
              {!hideMobileBottomNav && (
                <button
                  type="button"
                  onClick={() => goTab('stats')}
                  aria-label="Xem thành tích"
                  className="w-10 h-11 rounded-full flex items-center justify-center text-secondary cursor-pointer"
                >
                  <BarChart3 className="w-[18px] h-[18px]" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setReduceMotion((r) => !r)}
                aria-label={reduceMotion ? 'Bật chuyển động' : 'Tắt chuyển động'}
                className={`w-10 h-11 rounded-full flex items-center justify-center cursor-pointer ${
                  reduceMotion ? 'text-[var(--accent)] bg-[var(--accent-soft)]' : 'text-secondary'
                }`}
              >
                {reduceMotion ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                aria-label="Đổi giao diện sáng tối"
                className="w-10 h-11 rounded-full flex items-center justify-center text-secondary cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-[18px] h-[18px] text-[var(--beak)]" /> : <Moon className="w-[18px] h-[18px]" />}
              </button>
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                aria-label="Tài khoản"
                className="w-10 h-11 rounded-full flex items-center justify-center text-primary cursor-pointer"
              >
                <User className="w-[18px] h-[18px]" />
              </button>
            </div>
          </header>

          {/* Data format / duplicate ID alert banner (only shown if JSON has an error!) */}
          {ALL_DATA_ERRORS.length > 0 && (
            <div
              role="alert"
              className="mx-4 mt-4 p-4 rounded-[14px] bg-[var(--err-bg)] border border-[var(--err)] text-[var(--err-text)] text-sm space-y-1"
            >
              <div className="font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Phát hiện {ALL_DATA_ERRORS.length} lỗi trong file đề JSON (xem HUONG_DAN.md)
              </div>
              <ul className="list-disc pl-5 text-xs space-y-0.5">
                {ALL_DATA_ERRORS.slice(0, 5).map((e, i) => (
                  <li key={i}>
                    <strong>{e.file}:</strong> {e.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Main scrollable view */}
          <main
            className={`flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 ${
              hideMobileBottomNav ? '' : 'pb-24 md:pb-8'
            }`}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeTab}-${subject}`}
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.18 }}
              >
                {(activeTab === 'hub' || activeTab === 'home') && (
                  <SubjectHubView
                    cnxhData={CNXH_DATA}
                    pldcData={PLDC_DATA}
                    states={states}
                    reduceMotion={reduceMotion}
                    userName={user?.name ?? null}
                    onContinueLast={handleContinueLast}
                    onSelectSubject={(sub, tab) => openSubject(sub, tab)}
                  />
                )}

                {activeTab === 'practice' && (
                  <PracticeView
                    subjectData={currentData}
                    state={currentState}
                    reduceMotion={reduceMotion}
                    onSelectAnswer={handleSelectAnswer}
                    onToggleBookmark={handleToggleBookmark}
                    onUpdateFilter={handleUpdateFilter}
                    onOpenTheory={(code) => setTheorySection(code)}
                  />
                )}

                {activeTab === 'exam' && (
                  <ExamView
                    subjectData={currentData}
                    reduceMotion={reduceMotion}
                    autoStartCount={autoStartExam}
                    onClearAutoStart={() => setAutoStartExam(null)}
                    onFinishExam={handleFinishExam}
                    onOpenTheory={(code) => setTheorySection(code)}
                    onActiveChange={setIsTakingExam}
                  />
                )}

                {activeTab === 'theory' && (
                  <TheoryView
                    subjectData={currentData}
                    onPracticeSection={(ch, sec) => {
                      const first = currentData.questions.find(
                        (q) => q.chapter === ch && (subject === 'pldc' ? true : q.section === sec)
                      );
                      handleUpdateFilter({
                        chapter: ch,
                        section: subject === 'pldc' ? 'all' : sec,
                        deck: 'all',
                        difficulty: 'all',
                        mode: 'practice',
                        questionId: first?.id ?? null,
                      });
                      goTab('practice');
                    }}
                  />
                )}

                {activeTab === 'stats' && (
                  <StatsView
                    subjectData={currentData}
                    state={currentState}
                    reduceMotion={reduceMotion}
                    onResetAll={handleResetAll}
                    onResetChapter={handleResetChapter}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* ================= MOBILE BOTTOM NAV (4 tabs strictly, HIDDEN while practicing/testing!) ================= */}
        {!hideMobileBottomNav && (
          <nav
            aria-label="Điều hướng chính"
            className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-paper-solid)] border-t border-[var(--rule-strong)] px-2 pt-1.5 pb-safe grid grid-cols-4 gap-1"
            style={{ boxShadow: '0 -6px 20px rgba(84, 58, 44, 0.08)' }}
          >
            {MOBILE_BOTTOM_NAV.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id || (id === 'hub' && activeTab === 'home');
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => goTab(id)}
                  className={`min-h-[48px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                      : 'text-muted'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="text-[12px] leading-none whitespace-nowrap">{label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Auth Modal */}
        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          user={user}
          subject={subject}
          state={currentState}
          onAuthChange={handleAuthChange}
          onImportState={handleImportState}
        />

        {/* Accidental Back-Swipe Warning Card */}
        <ModalShell
          open={leaveWarnOpen}
          onClose={() => setLeaveWarnOpen(false)}
          maxWidth="max-w-sm"
        >
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-full bg-[var(--beak-soft)] border border-[var(--beak-border)] flex items-center justify-center mb-3">
              <ShieldAlert className="w-6 h-6 text-[var(--beak-text)]" />
            </div>
            <h3 className="font-display text-2xl font-semibold text-primary">
              Bạn muốn rời khỏi trang học?
            </h3>
            <p className="text-[16px] text-secondary mt-2 leading-relaxed">
              Nếu vừa vuốt nhầm quay lại, chọn <strong>Ở lại học tiếp</strong>. Các câu đã kiểm tra vẫn được lưu tự động.
            </p>
            <div className="grid grid-cols-1 gap-2.5 w-full mt-5">
              <button
                type="button"
                onClick={() => setLeaveWarnOpen(false)}
                className="btn-terracotta w-full text-[16px] cursor-pointer"
              >
                Ở lại học tiếp
              </button>
              {activeTab !== 'hub' ? (
                <button
                  type="button"
                  onClick={() => {
                    setLeaveWarnOpen(false);
                    goTab('hub');
                  }}
                  className="btn-cream w-full text-[16px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Về trang chủ
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    allowLeaveRef.current = true;
                    setLeaveWarnOpen(false);
                    window.history.go(-2);
                  }}
                  className="btn-cream w-full text-[16px] text-[var(--err)] cursor-pointer"
                >
                  Vẫn rời trang
                </button>
              )}
            </div>
          </div>
        </ModalShell>

        <TheoryDrawer
          sectionCode={theorySection}
          subject={subject}
          onClose={() => setTheorySection(null)}
        />
      </div>
    </MotionConfig>
  );
}
