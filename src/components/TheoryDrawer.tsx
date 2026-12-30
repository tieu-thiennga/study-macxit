import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, BookOpen, Quote } from 'lucide-react';
import { SubjectId } from '../types';
import { CNXH_DATA, PLDC_DATA } from '../lib/questionLoader';

const ALL_THEORY = [...CNXH_DATA.theory, ...PLDC_DATA.theory];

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
  void subject;

  return (
    <AnimatePresence>
      {sec && (
        <motion.div
          className="fixed inset-0 z-50 flex justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-[#1F1916]/45" onClick={onClose} />
          <motion.aside
            className="relative z-10 w-full max-w-lg h-full bg-[var(--bg-paper-solid)] border-l border-[var(--rule)] p-5 sm:p-6 overflow-y-auto pb-safe"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                  <BookOpen className="w-3.5 h-3.5" />
                  Chương {sec.chapter} · {sec.pages}
                </span>
                <h3 className="font-display text-2xl font-semibold text-primary mt-2.5 leading-snug">
                  {sec.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng lý thuyết"
                className="min-w-[48px] min-h-[48px] rounded-full bg-[var(--bg-subtle)] border border-[var(--rule)] flex items-center justify-center text-secondary shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-[16px] text-secondary leading-relaxed mb-5 bg-[var(--bg-subtle)] border border-[var(--rule)] rounded-[14px] p-4">
              {sec.summary}
            </p>

            <div className="space-y-3.5">
              {sec.keyPoints.map((kp, i) => (
                <div
                  key={i}
                  className="rounded-[14px] bg-[var(--bg-subtle)] border border-[var(--rule)] p-4"
                >
                  <h4 className="text-[16px] font-semibold text-[var(--accent)] mb-2">
                    {kp.heading}
                  </h4>
                  <ul className="space-y-1.5 text-[15px] text-primary leading-relaxed list-disc pl-4">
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
                    className="rounded-[14px] border border-[var(--beak-border)] bg-[var(--beak-soft)] p-4 text-[15px]"
                  >
                    <Quote className="w-4 h-4 text-[var(--beak-text)] mb-1" />
                    <p className="italic text-primary leading-relaxed">“{qt.text}”</p>
                    <p className="text-xs font-semibold text-[var(--beak-text)] mt-1">— {qt.author}</p>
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
