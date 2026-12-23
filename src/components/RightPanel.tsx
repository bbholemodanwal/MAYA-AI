import { useMemo, useState } from 'react';
import {
  Check,
  Circle,
  Hash,
  Linkedin,
  Mail,
  MessageCircle,
  NotebookText,
  Plus,
  Share2,
  X,
} from 'lucide-react';
import type { AppSection, IntegrationPermissionState, MemoryItem, TaskItem } from '../types/chat';

interface RightPanelProps {
  tasks: TaskItem[];
  memories: MemoryItem[];
  integrations: IntegrationPermissionState;
  notificationPermission: NotificationPermission | 'unsupported';
  onToggleTask: (id: string) => void;
  onNavigate: (section: AppSection) => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

const INTEGRATION_TILES = [
  { id: 'slack', name: 'Slack', bg: 'from-violet-600/90 to-fuchsia-600/80', icon: Hash, available: false },
  { id: 'whatsapp', name: 'WhatsApp', bg: 'from-emerald-500 to-green-600', icon: MessageCircle, available: true },
  { id: 'gmail', name: 'Gmail', bg: 'from-red-500 to-orange-500', icon: Mail, available: false },
  { id: 'notion', name: 'Notion', bg: 'from-slate-200 to-slate-400 text-slate-900', icon: NotebookText, available: false },
  { id: 'share', name: 'Share', bg: 'from-sky-400 to-blue-600', icon: Share2, available: true },
  { id: 'linkedin', name: 'LinkedIn', bg: 'from-blue-600 to-indigo-700', icon: Linkedin, available: false },
];

export function RightPanel({
  tasks,
  memories,
  integrations,
  notificationPermission,
  onToggleTask,
  onNavigate,
  isMobileOpen,
  onCloseMobile,
}: RightPanelProps) {
  const [timeframe, setTimeframe] = useState<'today' | 'week'>('week');

  const todayIso = new Date().toISOString().slice(0, 10);

  const visibleTasks = useMemo(() => {
    const todayTasks = tasks.filter((t) => t.dueDate === todayIso);
    const list = todayTasks.length > 0 ? todayTasks : tasks;
    return list.slice(0, 4);
  }, [tasks, todayIso]);

  const metrics = useMemo(() => {
    const scope =
      timeframe === 'today'
        ? tasks.filter((t) => t.dueDate === todayIso)
        : tasks;
    const total = scope.length;
    const completed = scope.filter((t) => t.completed).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    const activeReminders = tasks.filter((t) => !t.completed && t.reminderEnabled).length;
    const savedMemories = memories.filter((m) => m.approved).length;
    return { total, completed, percent, activeReminders, savedMemories };
  }, [memories, tasks, timeframe, todayIso]);

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (metrics.percent / 100) * circumference;

  const formatTaskTime = (hhmm: string) => {
    const [hStr, mStr] = (hhmm || '09:00').split(':');
    const h = Number(hStr);
    const m = Number(mStr);
    if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
    const suffix = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
  };

  const panelContent = (
    <div className="maya-scroll flex h-full flex-col gap-4 overflow-y-auto bg-[#050c1a]/95 p-4 text-slate-100">
      {isMobileOpen && (
        <div className="flex items-center justify-between lg:hidden">
          <h2 className="font-display text-base font-semibold text-white">Workspace Overview</h2>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close panel"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* 1. Integrations Grid Card matching screenshot */}
      <section className="maya-card rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-white">Integrations</h2>
          <button
            type="button"
            onClick={() => {
              onNavigate('integrations');
              onCloseMobile();
            }}
            className="text-xs font-medium text-sky-400 hover:text-sky-300"
          >
            View all
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2.5">
          {INTEGRATION_TILES.map((tile) => {
            const Icon = tile.icon;
            const connected =
              tile.id === 'whatsapp'
                ? integrations.whatsappDrafts
                : tile.id === 'share'
                  ? true
                  : false;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => {
                  onNavigate('integrations');
                  onCloseMobile();
                }}
                className="group flex flex-col items-center gap-1.5 rounded-xl p-1 text-center transition-colors hover:bg-white/[0.04]"
                title={
                  connected
                    ? `${tile.name} (Available)`
                    : `${tile.name} (Permission / OAuth required)`
                }
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${tile.bg} shadow-sm transition-transform duration-150 group-hover:scale-105 ${
                    tile.id === 'notion' ? 'text-slate-900' : 'text-white'
                  } ${!tile.available && !connected ? 'opacity-70' : ''}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className="max-w-full truncate text-[10px] font-medium text-slate-300">
                  {tile.name}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              onNavigate('integrations');
              onCloseMobile();
            }}
            className="group flex flex-col items-center gap-1.5 rounded-xl p-1 text-center transition-colors hover:bg-white/[0.04]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-400/25 bg-[#0b1830] text-sky-300 transition-colors group-hover:border-sky-400/50 group-hover:text-white">
              <Plus className="h-5 w-5" />
            </div>
            <span className="text-[10px] font-medium text-slate-300">Add New</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('dashboard');
              onCloseMobile();
            }}
            className="group flex flex-col items-center gap-1.5 rounded-xl p-1 text-center transition-colors hover:bg-white/[0.04]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/30 bg-blue-600/25 text-sky-200 transition-colors group-hover:bg-blue-600/40">
              <span className="text-[10px] font-bold tabular-nums">
                {notificationPermission === 'granted' ? 'ON' : 'AI'}
              </span>
            </div>
            <span className="text-[10px] font-medium text-slate-300">Control</span>
          </button>
        </div>
      </section>

      {/* 2. Today's Tasks Card matching screenshot */}
      <section className="maya-card rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-white">Today’s Tasks</h2>
          <button
            type="button"
            onClick={() => {
              onNavigate('tasks');
              onCloseMobile();
            }}
            className="text-xs font-medium text-sky-400 hover:text-sky-300"
          >
            View all
          </button>
        </div>

        {visibleTasks.length === 0 ? (
          <div className="py-4 text-center">
            <p className="text-xs text-slate-400">No tasks added yet.</p>
            <button
              type="button"
              onClick={() => {
                onNavigate('tasks');
                onCloseMobile();
              }}
              className="mt-2 inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-blue-600/25 px-3 text-xs font-medium text-sky-200 hover:bg-blue-600/40"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Task</span>
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-blue-400/10">
            {visibleTasks.map((task) => (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  className="flex min-h-[42px] w-full items-center justify-between gap-2 py-2 text-left transition-colors hover:text-white"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {task.completed ? (
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-blue-500 text-white">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-slate-500" />
                    )}
                    <span
                      className={`truncate text-xs ${
                        task.completed ? 'text-slate-500 line-through' : 'text-slate-200'
                      }`}
                    >
                      {task.title}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-[10px] tabular-nums text-slate-400">
                    {formatTaskTime(task.dueTime)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 3. Productivity Circular Progress Ring Card matching screenshot (real live metrics!) */}
      <section className="maya-card rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-white">Productivity</h2>
          <div className="flex rounded-lg border border-blue-400/15 bg-[#061022] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setTimeframe('today')}
              className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                timeframe === 'today' ? 'bg-blue-600/35 text-sky-100' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setTimeframe('week')}
              className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                timeframe === 'week' ? 'bg-blue-600/35 text-sky-100' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <svg viewBox="0 0 96 96" className="h-full w-full -rotate-90">
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="rgba(59, 130, 246, 0.16)"
                strokeWidth="8"
              />
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="url(#mayaProgressGrad)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-500"
              />
              <defs>
                <linearGradient id="mayaProgressGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#2563eb" />
                </linearGradient>
              </defs>
            </svg>
            <span className="absolute font-display text-lg font-bold tabular-nums text-white">
              {metrics.percent}%
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-2 text-xs">
            <div>
              <p className="text-[11px] text-slate-400">Tasks Completed</p>
              <p className="font-mono text-sm font-semibold tabular-nums text-white">
                {metrics.completed} / {metrics.total}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Active Reminders</p>
              <p className="font-mono text-sm font-semibold tabular-nums text-sky-300">
                {metrics.activeReminders}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Approved Memories</p>
              <p className="font-mono text-sm font-semibold tabular-nums text-slate-200">
                {metrics.savedMemories}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[290px] shrink-0 border-l border-blue-400/12 xl:block">
        {panelContent}
      </aside>

      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex justify-end xl:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-[88vw] max-w-[330px] flex-col overflow-hidden rounded-l-3xl border-l border-blue-400/20 shadow-2xl">
            {panelContent}
          </aside>
        </div>
      )}
    </>
  );
}
