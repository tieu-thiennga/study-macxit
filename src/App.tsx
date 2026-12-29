import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import {
  Home,
  LayoutGrid,
  BookCheck,
  Trophy,
  BookOpen,
  BarChart3,
  Sun,
  Moon,
  User,
  Sparkles,
  Scale,
} from 'lucide-react';
import questionsData from './data/questions.json';
import updatedExamsData from './data/updatedExams.json';
import cnxhExtraDecksData from './data/cnxhExtraDecks.json';
import lawQuestionsData from './data/lawQuestions.json';
import {
  ActiveTab,
  ChapterNumber,
  ExamRecord,
  LocalAccount,
  Question,
  SUBJECTS,
  StudyState,
  SubjectId,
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
import { SubjectHubView } from './components/SubjectHubView';
import { HomeView } from './components/HomeView';
import { PracticeView } from './components/PracticeView';
import { ExamView } from './components/ExamView';
import { TheoryView } from './components/TheoryView';
import { StatsView } from './components/StatsView';
import { WelcomeModal } from './components/WelcomeModal';
import { AuthModal } from './components/AuthModal';
import { TheoryDrawer } from './components/TheoryDrawer';

const CNXH_QUESTIONS = questionsData as Question[];
const UPDATED_EXAM_QUESTIONS = updatedExamsData as Question[];
const CNXH_EXTRA_QUESTIONS = cnxhExtraDecksData as Question[];
const ALL_CNXH_UPDATE_DECKS = [...UPDATED_EXAM_QUESTIONS, ...CNXH_EXTRA_QUESTIONS];
const PLDC_QUESTIONS = lawQuestionsData as Question[];

const QUESTION_LOOKUP = new Map<string, Question>(
  [...CNXH_QUESTIONS, ...ALL_CNXH_UPDATE_DECKS, ...PLDC_QUESTIONS].map((q) => [q.id, q])
);

const SUBJECT_NAV_ITEMS: { id: Exclude<ActiveTab, 'hub'>; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Tổng quan', icon: Home },
  { id: 'practice', label: 'Luyện tập', icon: BookCheck },
  { id: 'exam', label: 'Thi thử', icon: Trophy },
  { id: 'theory', label: 'Lý thuyết', icon: BookOpen },
  { id: 'stats', label: 'Thành tích', icon: BarChart3 },
];

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => getSavedTheme());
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
  const [welcomeOpen, setWelcomeOpen] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);
  const [theorySection, setTheorySection] = useState<string | null>(null);
  const [autoStartExam, setAutoStartExam] = useState<number | null>(null);

  const pushTimerRef = useRef<number | null>(null);

  const currentQuestions = subject === 'pldc' ? PLDC_QUESTIONS : CNXH_QUESTIONS;
  const currentState = states[subject];

  // Sync theme & subject palette on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-subject', activeTab === 'hub' ? 'hub' : subject);
  }, [activeTab, subject]);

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
          lastVisited: {
            ...prev.lastVisited,
            questionId: q.id,
          },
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

  const handleManualSync = async () => {
    if (!user?.isCloud || !isSupabaseConfigured) return false;
    const [ok1, ok2] = await Promise.all([
      pushCloudState(user.id, user.name, states.cnxh, 'cnxh'),
      pushCloudState(user.id, user.name, states.pldc, 'pldc'),
    ]);
    return ok1 && ok2;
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
    const chIds = new Set(currentQuestions.filter((q) => q.chapter === ch).map((q) => q.id));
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

  const totalAnsweredAll = useMemo(
    () =>
      CNXH_QUESTIONS.filter((q) => states.cnxh.answers[q.id]).length +
      PLDC_QUESTIONS.filter((q) => states.pldc.answers[q.id]).length,
    [states]
  );
  const totalCorrectAll = useMemo(
    () =>
      CNXH_QUESTIONS.filter((q) => states.cnxh.answers[q.id]?.isCorrect).length +
      PLDC_QUESTIONS.filter((q) => states.pldc.answers[q.id]?.isCorrect).length,
    [states]
  );

  const openSubject = (nextSubject: SubjectId, tab: ActiveTab = 'home') => {
    setSubject(nextSubject);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openChapter = (ch: ChapterNumber) => {
    const firstUnanswered = currentQuestions.find((q) => q.chapter === ch && !currentState.answers[q.id]);
    handleUpdateFilter({
      chapter: ch,
      section: 'all',
      deck: 'all',
      difficulty: 'all',
      mode: 'practice',
      questionId:
        firstUnanswered?.id ||
        currentQuestions.find((q) => q.chapter === ch)?.id ||
        SUBJECTS[subject].defaultQuestionId,
    });
    setActiveTab('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isHub = activeTab === 'hub';

  return (
    <MotionConfig reducedMotion="user">
      {/* Studio Bento Aurora Backdrop */}
      <div className="liquid-backdrop" aria-hidden="true">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
        <div className="studio-grid-overlay" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Top Floating Bento Navbar */}
        <header className="sticky top-0 z-40 px-3 sm:px-6 pt-3">
          <div className="max-w-7xl mx-auto glass-nav rounded-full px-3 sm:px-4 py-2 flex items-center justify-between gap-2">
            {/* Brand + Back to Hub */}
            <button
              onClick={() => {
                setActiveTab('hub');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-2.5 cursor-pointer shrink-0"
              title="Về trang chủ 2 môn học"
            >
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
                  isHub
                    ? 'clay-sphere-lilac'
                    : subject === 'pldc'
                    ? 'clay-sphere-indigo'
                    : 'clay-sphere-peach'
                }`}
              >
                {!isHub && subject === 'pldc' ? (
                  <Scale className="w-4 h-4 text-[#2f45a8]" />
                ) : (
                  <Sparkles className="w-4 h-4 text-[#7c3d59]" />
                )}
              </div>
              <div className="text-left leading-tight">
                <div className="text-sm font-extrabold text-primary tracking-tight">
                  {isHub ? 'Study Studio 2.0' : SUBJECTS[subject].shortName}
                </div>
                <div className="text-[10px] text-muted hidden sm:block">
                  {isHub ? 'CNXHKH • PLĐC' : 'Tiểu Thiên Nga'}
                </div>
              </div>
            </button>

            {/* Center Nav: On Hub -> compact Subject Switcher; Inside Subject -> 5 Tab Nav */}
            {isHub ? (
              <div className="hidden md:flex items-center gap-1 p-1 rounded-full bg-white/6 border border-white/10">
                <button
                  onClick={() => openSubject('cnxh', 'home')}
                  className="px-3.5 py-1.5 rounded-full text-xs font-bold text-ch-5 hover:bg-white/60 transition cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" /> CNXHKH ({CNXH_QUESTIONS.length})
                </button>
                <button
                  onClick={() => openSubject('pldc', 'home')}
                  className="px-3.5 py-1.5 rounded-full text-xs font-bold text-ch-1 hover:bg-white/60 transition cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5"
                >
                  <Scale className="w-3.5 h-3.5" /> Pháp luật ĐC ({PLDC_QUESTIONS.length})
                </button>
              </div>
            ) : (
              <nav className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-white/6 border border-white/10">
                <button
                  onClick={() => {
                    setActiveTab('hub');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold text-secondary hover:text-primary hover:bg-white/10 transition cursor-pointer whitespace-nowrap inline-flex items-center gap-1"
                  title="Chọn môn học khác"
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Môn học
                </button>
                <span className="w-px h-4 bg-white/20 mx-0.5" aria-hidden="true" />
                {SUBJECT_NAV_ITEMS.map(({ id, label, icon: Icon }) => {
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
            )}

            {/* Right Controls: Quick subject switch pill (when inside subject) + Theme + Auth */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {!isHub && (
                <div className="hidden sm:flex items-center p-0.5 rounded-full glass-pill text-[11px] font-bold">
                  <button
                    onClick={() => openSubject('cnxh', activeTab)}
                    className={`px-2.5 py-1 rounded-full cursor-pointer transition whitespace-nowrap ${
                      subject === 'cnxh' ? 'chip-warn border' : 'text-muted hover:text-primary border border-transparent'
                    }`}
                  >
                    CNXH
                  </button>
                  <button
                    onClick={() => openSubject('pldc', activeTab)}
                    className={`px-2.5 py-1 rounded-full cursor-pointer transition whitespace-nowrap ${
                      subject === 'pldc' ? 'chip-info border' : 'text-muted hover:text-primary border border-transparent'
                    }`}
                  >
                    PLĐC
                  </button>
                </div>
              )}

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
                <span className="max-w-[88px] truncate">{user ? user.name : 'Đăng nhập'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 pt-5 pb-24 lg:pb-8">
          {activeTab === 'hub' && (
            <SubjectHubView
              cnxhQuestions={CNXH_QUESTIONS}
              cnxhUpdatedCount={ALL_CNXH_UPDATE_DECKS.length}
              pldcQuestions={PLDC_QUESTIONS}
              states={states}
              userName={user?.name ?? null}
              onSelectSubject={(sub, tab) => openSubject(sub, tab || 'home')}
              onQuickExam={(sub) => openSubject(sub, 'exam')}
            />
          )}

          {activeTab === 'home' && (
            <HomeView
              subject={subject}
              questions={currentQuestions}
              state={currentState}
              userName={user?.name ?? null}
              onBackHub={() => {
                setActiveTab('hub');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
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
                handleUpdateFilter({ mode: 'review_wrong', chapter: 'all', section: 'all', deck: 'all', difficulty: 'all' });
                setActiveTab('practice');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onGoBookmarks={() => {
                handleUpdateFilter({ mode: 'bookmarks', chapter: 'all', section: 'all', deck: 'all', difficulty: 'all' });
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
              subject={subject}
              questions={currentQuestions}
              state={currentState}
              onSelectAnswer={handleSelectAnswer}
              onToggleBookmark={handleToggleBookmark}
              onUpdateFilter={handleUpdateFilter}
              onOpenTheory={(code) => setTheorySection(code)}
            />
          )}

          {activeTab === 'exam' && (
            <ExamView
              subject={subject}
              questions={currentQuestions}
              updatedQuestions={subject === 'cnxh' ? ALL_CNXH_UPDATE_DECKS : []}
              autoStartCount={autoStartExam}
              onClearAutoStart={() => setAutoStartExam(null)}
              onFinishExam={handleFinishExam}
              onOpenTheory={(code) => setTheorySection(code)}
            />
          )}

          {activeTab === 'theory' && (
            <TheoryView
              subject={subject}
              onPracticeSection={(ch, sec) => {
                const first = currentQuestions.find(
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
                setActiveTab('practice');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {activeTab === 'stats' && (
            <StatsView
              subject={subject}
              questions={currentQuestions}
              state={currentState}
              onResetAll={handleResetAll}
              onResetChapter={handleResetChapter}
            />
          )}
        </main>

        {/* Footer */}
        <footer className="hidden lg:block text-center text-xs text-muted pb-6 px-4">
          {isHub
            ? `Góc học tập của Tiểu Thiên Nga (Version 2.0) • CNXHKH: ${CNXH_QUESTIONS.length} + ${ALL_CNXH_UPDATE_DECKS.length} đề bổ sung • Pháp luật Đại cương: ${PLDC_QUESTIONS.length} câu`
            : `${SUBJECTS[subject].sourceLabel} • Tổng cộng ${currentQuestions.length} câu hỏi`}
        </footer>

        {/* Mobile / Tablet Floating Bottom Tab Bar */}
        <nav className="lg:hidden fixed bottom-2.5 left-2.5 right-2.5 z-40 glass-nav-mobile rounded-full px-1.5 py-1.5 flex items-center justify-around">
          {isHub ? (
            <>
              <button
                onClick={() => setActiveTab('hub')}
                className="flex-1 flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 rounded-full chip-info border cursor-pointer"
              >
                <LayoutGrid className="w-4 h-4 shrink-0" />
                <span className="text-[10px] font-bold leading-none whitespace-nowrap">Môn học</span>
              </button>
              <button
                onClick={() => openSubject('cnxh', 'home')}
                className="flex-1 flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 rounded-full text-secondary border border-transparent cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0 text-ch-5" />
                <span className="text-[10px] font-bold leading-none whitespace-nowrap">CNXHKH</span>
              </button>
              <button
                onClick={() => openSubject('pldc', 'home')}
                className="flex-1 flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 rounded-full text-secondary border border-transparent cursor-pointer"
              >
                <Scale className="w-4 h-4 shrink-0 text-ch-1" />
                <span className="text-[10px] font-bold leading-none whitespace-nowrap">Pháp luật ĐC</span>
              </button>
            </>
          ) : (
            SUBJECT_NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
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
                  <span className="text-[9.5px] sm:text-[10.5px] font-bold leading-none whitespace-nowrap">
                    {label}
                  </span>
                </button>
              );
            })
          )}
        </nav>

        {/* Modals & Drawer */}
        <WelcomeModal
          open={welcomeOpen}
          onClose={() => {
            setWelcomeOpen(false);
            if (!states.cnxh.seenWelcome) persistState('cnxh', (prev) => ({ ...prev, seenWelcome: true }));
          }}
          user={user}
          cnxhTotal={CNXH_QUESTIONS.length + ALL_CNXH_UPDATE_DECKS.length}
          pldcTotal={PLDC_QUESTIONS.length}
          totalAnswered={totalAnsweredAll}
          totalCorrect={totalCorrectAll}
          onEnterSubject={(sub) => openSubject(sub, 'home')}
          onOpenAuth={() => setAuthOpen(true)}
        />

        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          user={user}
          subject={subject}
          state={currentState}
          onAuthChange={handleAuthChange}
          onImportState={handleImportState}
          onManualSync={handleManualSync}
        />

        <TheoryDrawer
          sectionCode={theorySection}
          subject={subject}
          onClose={() => setTheorySection(null)}
        />
      </div>
    </MotionConfig>
  );
}
