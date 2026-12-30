import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Question, SubjectId } from '../types';
import { CNXH_DATA, PLDC_DATA } from '../lib/questionLoader';
import { ModalShell } from './GlassUI';
import { SwanMascot } from './SwanMascot';

const ALL_ITEMS: { subject: SubjectId; subjectShort: string; q: Question }[] = [
  ...CNXH_DATA.questions.map((q) => ({ subject: 'cnxh' as SubjectId, subjectShort: 'CNXHKH', q })),
  ...PLDC_DATA.questions.map((q) => ({ subject: 'pldc' as SubjectId, subjectShort: 'PLĐC', q })),
];

export function SearchModal({
  open,
  onClose,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (subject: SubjectId, question: Question) => void;
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [open]);

  const results = useMemo(() => {
    const kw = query.trim().toLowerCase();
    if (!kw) return ALL_ITEMS.slice(0, 8);
    return ALL_ITEMS.filter(({ q, subjectShort }) => {
      const hay = `${subjectShort} ${q.question} ${q.options.join(' ')} ${q.explanation} ${q.deckLabel || ''}`.toLowerCase();
      return hay.includes(kw);
    }).slice(0, 24);
  }, [query]);

  return (
    <ModalShell open={open} onClose={onClose} maxWidth="max-w-xl" showClose={false}>
      <div className="space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[var(--rule)] pb-3">
          <Search className="w-5 h-5 text-[var(--coral)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm câu hỏi trong CNXHKH & PLĐC..."
            className="flex-1 bg-transparent text-[16px] text-primary outline-none placeholder:text-muted min-h-[40px]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng tìm kiếm"
            className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-secondary hover:bg-black/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {results.length === 0 ? (
          <div className="py-10 flex flex-col items-center text-center">
            <SwanMascot mood="empty" size={64} />
            <p className="text-[16px] text-secondary mt-3">Không tìm thấy câu hỏi phù hợp.</p>
          </div>
        ) : (
          <div className="max-h-[55vh] overflow-y-auto space-y-1.5 pr-1">
            {results.map(({ subject, subjectShort, q }) => (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  onPick(subject, q);
                  onClose();
                }}
                className="w-full text-left p-3.5 rounded-[14px] hover:bg-[var(--coral-soft)] border border-transparent hover:border-[var(--coral)]/30 transition cursor-pointer"
              >
                <div className="flex items-center gap-2 text-xs text-muted mb-1">
                  <span className="font-semibold text-[var(--coral)]">{subjectShort}</span>
                  <span>·</span>
                  <span>Chương {q.chapter}</span>
                  {q.deckLabel && (
                    <>
                      <span>·</span>
                      <span className="truncate">{q.deckLabel}</span>
                    </>
                  )}
                </div>
                <p className="text-[15px] text-primary font-medium leading-snug line-clamp-2">
                  {q.question}
                </p>
              </button>
            ))}
          </div>
        )}

        <div className="hidden sm:flex items-center justify-between text-xs text-muted pt-2 border-t border-[var(--rule)]">
          <span>Gõ từ khóa bất kỳ để tra nhanh</span>
          <span>Esc để đóng</span>
        </div>
      </div>
    </ModalShell>
  );
}
