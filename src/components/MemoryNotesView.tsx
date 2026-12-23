import { useMemo, useState, type FormEvent } from 'react';
import { Check, Plus, Search, ShieldCheck, Trash2 } from 'lucide-react';
import type { MemoryItem } from '../types/chat';

interface MemoryNotesViewProps {
  memories: MemoryItem[];
  onAddMemory: (text: string, category: MemoryItem['category'], approved: boolean) => void;
  onApproveMemory: (id: string) => void;
  onToggleApproval: (id: string) => void;
  onDeleteMemory: (id: string) => void;
  onClearAll: () => void;
}

export function MemoryNotesView({
  memories,
  onAddMemory,
  onApproveMemory,
  onToggleApproval,
  onDeleteMemory,
  onClearAll,
}: MemoryNotesViewProps) {
  const [text, setText] = useState('');
  const [category, setCategory] = useState<MemoryItem['category']>('note');
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return memories;
    return memories.filter(
      (m) => m.text.toLowerCase().includes(q) || m.category.toLowerCase().includes(q)
    );
  }, [memories, query]);

  const pending = filtered.filter((m) => !m.approved);
  const approved = filtered.filter((m) => m.approved);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAddMemory(text, category, true);
    setText('');
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
          Notes & Smart Memory
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Nothing is remembered automatically without your explicit approval. Delete or pause any
          memory anytime.
        </p>
      </div>

      {/* Manual add memory/note */}
      <form onSubmit={handleSubmit} className="maya-card space-y-3 rounded-2xl p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Save a personal note, goal, or preference for MAYA..."
            aria-label="New memory or note"
            className="min-h-[42px] flex-1 rounded-xl border border-blue-400/16 bg-[#061022] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as MemoryItem['category'])}
            aria-label="Memory category"
            className="min-h-[42px] rounded-xl border border-blue-400/16 bg-[#061022] px-3 text-xs text-slate-200 focus:border-sky-400/50 focus:outline-none"
          >
            <option value="note">Note</option>
            <option value="preference">Preference</option>
            <option value="fact">Fact</option>
            <option value="goal">Goal</option>
          </select>
          <button
            type="submit"
            disabled={!text.trim()}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>Save</span>
          </button>
        </div>
      </form>

      {/* Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="relative flex-1 sm:max-w-xs">
          <span className="sr-only">Search notes and memories</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search memories..."
            className="min-h-[38px] w-full rounded-xl border border-blue-400/14 bg-[#061022] pr-3 pl-9 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
          />
        </label>

        {memories.length > 0 && !confirmClear && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="text-xs font-medium text-red-300 hover:text-red-200"
          >
            Clear all memories
          </button>
        )}
        {confirmClear && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-slate-200"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onClearAll();
                setConfirmClear(false);
              }}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white"
            >
              Delete All
            </button>
          </div>
        )}
      </div>

      {/* Pending user approval */}
      {pending.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-xs font-semibold text-amber-300">
            Waiting for your approval ({pending.length})
          </h2>
          {pending.map((item) => (
            <div
              key={item.id}
              className="maya-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border-amber-400/30 p-4"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm text-white">{item.text}</p>
                <p className="mt-0.5 text-xs capitalize text-slate-400">{item.category}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onApproveMemory(item.id)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Approve</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteMemory(item.id)}
                  aria-label="Reject memory"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-500/15 hover:text-red-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Approved memories */}
      <section className="space-y-2.5">
        <h2 className="flex items-center gap-2 text-xs font-semibold text-sky-300">
          <ShieldCheck className="h-4 w-4" />
          <span>Approved Memories ({approved.length})</span>
        </h2>

        {approved.length === 0 ? (
          <div className="maya-card rounded-2xl p-8 text-center">
            <p className="text-sm text-slate-300">No approved memories yet.</p>
            <p className="mt-1 text-xs text-slate-500">
              Add a note above, or say “Remember that I prefer concise Hinglish replies” in Chat.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {approved.map((item) => (
              <div
                key={item.id}
                className="maya-card flex items-center justify-between gap-3 rounded-2xl px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-white">{item.text}</p>
                  <p className="mt-0.5 text-xs capitalize text-slate-400">
                    {item.category} · Active in AI context
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleApproval(item.id)}
                    className="rounded-lg border border-blue-400/20 bg-[#061022] px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white"
                  >
                    Pause
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMemory(item.id)}
                    aria-label={`Delete memory ${item.text}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-500/15 hover:text-red-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
