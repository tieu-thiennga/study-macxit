import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import {
  Home,
  BookCheck,
  Trophy,
  BookOpen,
  BarChart3,
  Sun,
  Moon,
  User,
  Sparkles,
} from 'lucide-react';
import questionsData from './data/questions.json';
import updatedExamsData from './data/updatedExams.json';
import {
  ActiveTab,
  ChapterNumber,
  ExamRecord,
  LocalAccount,
  Question,
  StudyState,
} from './types';
import {
  createEmptyState,
  getActiveUser,
  getSavedTheme,
  loadLocalState,
  mergeStudyStates,
  pullCloudState,
  pushCloudState,
  saveLocalState,
  saveTheme,
  todayISO,
  updateStreak,
} from './lib/storage';
import { isSupabaseConfigured } from './lib/supabase';
import { HomeView } from './components/HomeView';
import { PracticeView } from './components/PracticeView';
import { ExamView } from './components/ExamView';
import { TheoryView } from './components/TheoryView';
import { StatsView } from './components/StatsView';
import { WelcomeModal } from './components/WelcomeModal';
import { AuthModal } from './components/AuthModal';
import { TheoryDrawer } from './components/TheoryDrawer';

const ALL_QUESTIONS = questionsData as Question[];
const UPDATED_EXAM_QUESTIONS = updatedExamsData as Question[];
const QUESTION_LOOKUP = new Map<string, Question>(
  [...ALL_QUESTIONS, ...UPDATED_EXAM_QUESTIONS].map((q) => [q.id, q])
);

const NAV_ITEMS: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Trang chủ', icon: Home },
  { id: 'practice', label: 'Luyện tập', icon: BookCheck },
  { id: 'exam', label: 'Thi thử', icon: Trophy },
  { id: 'theory', label: 'Lý thuyết', icon: BookOpen },
  { id: 'stats', label: 'Thành tích', icon: BarChart3 },
];

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => getSavedTheme());
  const [user, setUser] = useState<LocalAccount | null>(() => getActiveUser());
  const [state, setState] = useState<StudyState>(() => loadLocalState(getActiveUser()?.id ?? null));
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [welcomeOpen, setWelcomeOpen] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);
  const [theorySection, setTheorySection] = useState<string | null>(null);
  const [autoStartExam, setAutoStartExam] = useState<number | null>(null);

  const pushTimerRef = useRef<number | null>(null);

  // Sync theme attribute on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  // Pull newer cloud state on initial load if signed in with Supabase
  useEffect(() => {
    if (!user?.isCloud || !isSupabaseConfigured) return;
    let cancelled = false;
    pullCloudState(user.id).then((cloud) => {
      if (cancelled || !cloud) return;
      setState((prev) => {
        const merged = mergeStudyStates(prev, cloud);
        saveLocalState(user.id, merged);
        return merged;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.isCloud]);

  // Persist every state change locally & debounce cloud sync
  const persistState = useCallback(
    (updater: (prev: StudyState) => StudyState) => {
      setState((prev) => {
        const next = { ...updater(prev), updatedAt: new Date().toISOString() };
        saveLocalState(user?.id ?? null, next);
        if (user?.isCloud && isSupabaseConfigured) {
          if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
          pushTimerRef.current = window.setTimeout(() => {
            pushCloudState(user.id, user.name, next);
          }, 1200);
        }
        return next;
      });
    },
    [user]
  );

  const handleSelectAnswer = useCallback(
    (q: Question, selectedIndex: number) => {
      const isCorrect = selectedIndex === q.answerIndex;
      const today = todayISO();
      persistState((prev) => {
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
          lastVisited: {
            ...prev.lastVisited,
            questionId: q.id,
          },
        };
      });
    },
    [persistState]
  );

  const handleToggleBookmark = useCallback(
    (qid: string) => {
      persistState((prev) => {
        const has = prev.bookmarks.includes(qid);
        return {
          ...prev,
          bookmarks: has ? prev.bookmarks.filter((id) => id !== qid) : [...prev.bookmarks, qid],
        };
      });
    },
    [persistState]
  );

  const handleUpdateFilter = useCallback(
    (patch: Partial<StudyState['lastVisited']>) => {
      persistState((prev) => ({
        ...prev,
        lastVisited: { ...prev.lastVisited, ...patch },
      }));
    },
    [persistState]
  );

  const handleFinishExam = useCallback(
    (rec: ExamRecord, detailAnswers: Record<string, number>) => {
      const today = todayISO();
      persistState((prev) => {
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
    [persistState]
  );

  const handleAuthChange = (nextUser: LocalAccount | null, nextState?: StudyState) => {
    setUser(nextUser);
    if (nextState) {
      setState(nextState);
    } else {
      setState(loadLocalState(nextUser?.id ?? null));
    }
  };

  const handleImportState = (imported: StudyState) => {
    persistState((prev) => mergeStudyStates(prev, imported));
  };

  const handleManualSync = async () => {
    if (!user?.isCloud || !isSupabaseConfigured) return false;
    return pushCloudState(user.id, user.name, state);
  };

  const handleResetAll = () => {
    const empty = createEmptyState();
    empty.seenWelcome = true;
    saveLocalState(user?.id ?? null, empty);
    setState(empty);
    if (user?.isCloud && isSupabaseConfigured) {
      pushCloudState(user.id, user.name, empty);
    }
  };

  const handleResetChapter = (ch: ChapterNumber) => {
    const chIds = new Set(ALL_QUESTIONS.filter((q) => q.chapter === ch).map((q) => q.id));
    persistState((prev) => {
      const nextAns = { ...prev.answers };
      for (const id of chIds) delete nextAns[id];
      return {
        ...prev,
        answers: nextAns,
        bookmarks: prev.bookmarks.filter((id) => !chIds.has(id)),
      };
    });
  };

  const answeredCount = useMemo(
    () => ALL_QUESTIONS.filter((q) => state.answers[q.id]).length,
    [state.answers]
  );
  const correctCount = useMemo(
    () => ALL_QUESTIONS.filter((q) => state.answers[q.id]?.isCorrect).length,
    [state.answers]
  );

  const openChapter = (ch: ChapterNumber) => {
    const firstUnanswered = ALL_QUESTIONS.find((q) => q.chapter === ch && !state.answers[q.id]);
    handleUpdateFilter({
      chapter: ch,
      section: 'all',
      difficulty: 'all',
      mode: 'practice',
      questionId: firstUnanswered?.id || ALL_QUESTIONS.find((q) => q.chapter === ch)?.id || 'c5-1',
    });
    setActiveTab('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <MotionConfig reducedMotion="user">
      {/* Animated Liquid Glass Aurora Backdrop */}
      <div className="liquid-backdrop" aria-hidden="true">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Top Floating Glass Navbar */}
        <header className="sticky top-0 z-40 px-3 sm:px-6 pt-3">
          <div className="max-w-7xl mx-auto glass-nav rounded-full px-3 sm:px-5 py-2 flex items-center justify-between gap-2">
            {/* Brand */}
            <button
              onClick={() => setActiveTab('home')}
              className="flex items-center gap-2.5 cursor-pointer shrink-0"
            >
              <div className="w-9 h-9 rounded-full clay-sphere-peach flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-[#9a4722]" />
              </div>
              <div className="text-left leading-tight">
                <div className="text-sm font-extrabold text-primary tracking-tight">CNXHKH Pastel</div>
                <div className="text-[10px] text-muted hidden sm:block">521 câu • Chương 5–6–7</div>
              </div>
            </button>

            {/* Desktop Center Nav Pills (lg+ so tablets never wrap/clip) */}
            <nav className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-white/6 border border-white/10">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    onClick={() => {
                      setActiveTab(id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                      active
                        ? 'glass-btn-primary'
                        : 'text-secondary hover:text-primary hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {label}
                  </button>
                );
              })}
            </nav>

            {/* Right Controls */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                aria-label="Đổi giao diện Sáng/Tối"
                className="w-9 h-9 rounded-full glass-pill flex items-center justify-center text-secondary hover:text-primary cursor-pointer"
                title={theme === 'dark' ? 'Chuyển sang nền Sáng' : 'Chuyển sang nền Tối'}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-ch-6" />}
              </button>

              <button
                onClick={() => setAuthOpen(true)}
                className="glass-pill rounded-full px-3 py-1.5 flex items-center gap-2 text-xs font-semibold text-primary cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-sky-400" />
                <span className="max-w-[90px] truncate">{user ? user.name : 'Đăng nhập'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 pt-5 pb-24 lg:pb-8">
          {activeTab === 'home' && (
            <HomeView
              questions={ALL_QUESTIONS}
              state={state}
              userName={user?.name ?? null}
              onOpenChapter={openChapter}
              onResume={() => {
                setActiveTab('practice');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onGoExam={() => {
                setActiveTab('exam');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onGoWrong={() => {
                handleUpdateFilter({ mode: 'review_wrong', chapter: 'all', section: 'all', difficulty: 'all' });
                setActiveTab('practice');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onGoBookmarks={() => {
                handleUpdateFilter({ mode: 'bookmarks', chapter: 'all', section: 'all', difficulty: 'all' });
                setActiveTab('practice');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onGoTheory={() => {
                setActiveTab('theory');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {activeTab === 'practice' && (
            <PracticeView
              questions={ALL_QUESTIONS}
              state={state}
              onSelectAnswer={handleSelectAnswer}
              onToggleBookmark={handleToggleBookmark}
              onUpdateFilter={handleUpdateFilter}
              onOpenTheory={(code) => setTheorySection(code)}
            />
          )}

          {activeTab === 'exam' && (
            <ExamView
              questions={ALL_QUESTIONS}
              updatedQuestions={UPDATED_EXAM_QUESTIONS}
              autoStartCount={autoStartExam}
              onClearAutoStart={() => setAutoStartExam(null)}
              onFinishExam={handleFinishExam}
              onOpenTheory={(code) => setTheorySection(code)}
            />
          )}

          {activeTab === 'theory' && (
            <TheoryView
              onPracticeSection={(ch, sec) => {
                const first = ALL_QUESTIONS.find((q) => q.chapter === ch && q.section === sec);
                handleUpdateFilter({
                  chapter: ch,
                  section: sec,
                  difficulty: 'all',
                  mode: 'practice',
                  questionId: first?.id ?? null,
                });
                setActiveTab('practice');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {activeTab === 'stats' && (
            <StatsView
              questions={ALL_QUESTIONS}
              state={state}
              onResetAll={handleResetAll}
              onResetChapter={handleResetChapter}
            />
          )}
        </main>

        {/* Footer */}
        <footer className="hidden lg:block text-center text-xs text-muted pb-6 px-4">
          Dữ liệu bám sát giáo trình “Nhập môn Chủ nghĩa Xã hội Khoa học” (Chương 5 – 6 – 7, tr. 46–81) • Tổng cộng 521 câu hỏi trắc nghiệm
        </footer>

        {/* Mobile / Tablet Floating Bottom Tab Bar */}
        <nav className="lg:hidden fixed bottom-2.5 left-2.5 right-2.5 z-40 glass-nav-mobile rounded-full px-1.5 py-1.5 flex items-center justify-around">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            const shortLabel = id === 'home' ? 'Trang chủ' : id === 'practice' ? 'Luyện tập' : id === 'exam' ? 'Thi thử' : id === 'theory' ? 'Lý thuyết' : 'Thành tích';
            return (
              <button
                key={id}
                onClick={() => {
                  setActiveTab(id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 rounded-full transition cursor-pointer whitespace-nowrap ${
                  active ? 'chip-info border' : 'text-secondary border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[9.5px] sm:text-[10.5px] font-bold leading-none whitespace-nowrap">{shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Modals & Drawer */}
        <WelcomeModal
          open={welcomeOpen}
          onClose={() => {
            setWelcomeOpen(false);
            if (!state.seenWelcome) persistState((prev) => ({ ...prev, seenWelcome: true }));
          }}
          user={user}
          answeredCount={answeredCount}
          correctCount={correctCount}
          totalCount={ALL_QUESTIONS.length}
          onStartPractice={() => setActiveTab('practice')}
          onStartExam={() => {
            setAutoStartExam(50);
            setActiveTab('exam');
          }}
          onOpenAuth={() => setAuthOpen(true)}
        />

        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          user={user}
          state={state}
          onAuthChange={handleAuthChange}
          onImportState={handleImportState}
          onManualSync={handleManualSync}
        />

        <TheoryDrawer sectionCode={theorySection} onClose={() => setTheorySection(null)} />
      </div>
    </MotionConfig>
  );
}
