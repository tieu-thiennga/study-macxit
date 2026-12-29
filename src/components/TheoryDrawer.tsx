import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, BookOpen, Quote } from 'lucide-react';
import { THEORY_SECTIONS } from '../data/theory';
import { LAW_THEORY_SECTIONS } from '../data/lawTheory';
import { SubjectId, getChapterMeta } from '../types';

const ALL_THEORY = [...THEORY_SECTIONS, ...LAW_THEORY_SECTIONS];

export function TheoryDrawer({
  sectionCode,
  subject,
  onClose,
}: {
  sectionCode: string | null;
  subject: SubjectId;
  onClose: () => void;
}) {
  const sec = sectionCode ? ALL_THEORY.find((s) => s.code === sectionCode) : null;
  const resolvedSubject: SubjectId = sectionCode?.startsWith('L') ? 'pldc' : subject;
  const ch = sec ? getChapterMeta(resolvedSubject, sec.chapter) : null;

  return (
    <AnimatePresence>
      {sec && ch && (
        <motion.div
          className="fixed inset-0 z-50 flex justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-[#1f1b33]/40 backdrop-blur-sm" onClick={onClose} />
          <motion.aside
            className="relative z-10 w-full max-w-lg h-full glass-card-strong rounded-none sm:rounded-l-[28px] border-r-0 p-6 overflow-y-auto"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border border-white/20 bg-white/10 text-ch-${sec.chapter}`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {ch.short} • {sec.pages}
                </span>
                <h3 className="text-xl font-extrabold text-primary mt-2.5 leading-snug">
                  {sec.title}
                </h3>
              </div>
              <button
                onClick={onClose}
                aria-label="Đóng lý thuyết"
                className="w-9 h-9 rounded-full glass-pill flex items-center justify-center text-secondary hover:text-primary shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-secondary leading-relaxed mb-5 bg-white/5 border border-white/10 rounded-2xl p-3.5">
              {sec.summary}
            </p>

            <div className="space-y-4">
              {sec.keyPoints.map((kp, i) => (
                <div key={i} className="glass-pill rounded-2xl p-4">
                  <h4 className={`text-sm font-bold mb-2 text-ch-${sec.chapter}`}>
                    {kp.heading}
                  </h4>
                  <ul className="space-y-1.5 text-sm text-secondary leading-relaxed list-disc pl-4">
                    {kp.bullets.map((b, bi) => (
                      <li key={bi}>{b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {sec.quotes && sec.quotes.length > 0 && (
              <div className="mt-5 space-y-3">
                {sec.quotes.map((qt, qi) => (
                  <div
                    key={qi}
                    className="rounded-2xl border chip-info p-4 text-sm"
                  >
                    <Quote className="w-4 h-4 text-sky-400 mb-1.5" />
                    <p className="italic text-primary leading-relaxed">“{qt.text}”</p>
                    <p className="text-xs font-semibold text-sky-400 mt-1.5">— {qt.author}</p>
                  </div>
                ))}
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
