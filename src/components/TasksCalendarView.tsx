import { useMemo, useState, type FormEvent } from 'react';
import { Bell, BellOff, Calendar as CalendarIcon, Check, Circle, Plus, Trash2 } from 'lucide-react';
import type { TaskItem } from '../types/chat';

interface TasksCalendarViewProps {
  mode: 'tasks' | 'calendar';
  tasks: TaskItem[];
  notificationPermission: NotificationPermission | 'unsupported';
  onAddTask: (input: {
    title: string;
    dueDate: string;
    dueTime: string;
    priority: TaskItem['priority'];
    category: string;
    reminderEnabled: boolean;
  }) => void;
  onToggleTask: (id: string) => void;
  onToggleReminder: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onRequestNotifications: () => void;
}

export function TasksCalendarView({
  mode,
  tasks,
  notificationPermission,
  onAddTask,
  onToggleTask,
  onToggleReminder,
  onDeleteTask,
  onRequestNotifications,
}: TasksCalendarViewProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(todayIso);
  const [dueTime, setDueTime] = useState('18:00');
  const [priority, setPriority] = useState<TaskItem['priority']>('medium');
  const [category, setCategory] = useState('Personal');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed' | 'reminders'>('all');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddTask({ title, dueDate, dueTime, priority, category, reminderEnabled });
    setTitle('');
    setReminderEnabled(false);
  };

  const filteredTasks = useMemo(() => {
    const sorted = [...tasks].sort((a, b) => {
      const aKey = `${a.dueDate} ${a.dueTime}`;
      const bKey = `${b.dueDate} ${b.dueTime}`;
      return aKey.localeCompare(bKey);
    });
    if (filter === 'pending') return sorted.filter((t) => !t.completed);
    if (filter === 'completed') return sorted.filter((t) => t.completed);
    if (filter === 'reminders') return sorted.filter((t) => t.reminderEnabled);
    return sorted;
  }, [filter, tasks]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, TaskItem[]>();
    for (const task of filteredTasks) {
      const list = map.get(task.dueDate) ?? [];
      list.push(task);
      map.set(task.dueDate, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filteredTasks]);

  const formatDateHeading = (iso: string) => {
    if (iso === todayIso) return `Today · ${iso}`;
    try {
      const dt = new Date(`${iso}T00:00:00`);
      return dt.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return iso;
    }
  };

  const renderTaskRow = (task: TaskItem) => (
    <div
      key={task.id}
      className="maya-card flex items-center justify-between gap-3 rounded-2xl px-4 py-3"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={() => onToggleTask(task.id)}
          aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
          className="shrink-0"
        >
          {task.completed ? (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-500 text-white">
              <Check className="h-3 w-3 stroke-[3]" />
            </span>
          ) : (
            <Circle className="h-5 w-5 text-slate-500 hover:text-sky-300" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <p
            className={`truncate text-sm font-medium ${
              task.completed ? 'text-slate-500 line-through' : 'text-white'
            }`}
          >
            {task.title}
          </p>
          <p className="mt-0.5 text-xs tabular-nums text-slate-400">
            {task.dueDate} · {task.dueTime} · {task.category} ·{' '}
            <span
              className={
                task.priority === 'high'
                  ? 'text-amber-300'
                  : task.priority === 'low'
                    ? 'text-slate-400'
                    : 'text-sky-300'
              }
            >
              {task.priority}
            </span>
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => onToggleReminder(task.id)}
          aria-label={task.reminderEnabled ? 'Disable reminder' : 'Enable reminder'}
          className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
            task.reminderEnabled
              ? 'bg-blue-600/25 text-sky-300'
              : 'text-slate-500 hover:bg-white/[0.05] hover:text-slate-200'
          }`}
        >
          {task.reminderEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => onDeleteTask(task.id)}
          aria-label={`Delete task ${task.title}`}
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-red-500/15 hover:text-red-300"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
            {mode === 'calendar' ? 'Calendar & Schedule' : 'Tasks & Reminders'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Synced live with your Today’s Tasks list and Productivity ring.
          </p>
        </div>

        {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
          <button
            type="button"
            onClick={onRequestNotifications}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-blue-400/35 bg-blue-600/20 px-3.5 text-xs font-medium text-sky-100 hover:bg-blue-600/35"
          >
            <Bell className="h-3.5 w-3.5" />
            <span>Enable Reminder Alerts</span>
          </button>
        )}
      </div>

      {/* Add new task form */}
      <form onSubmit={handleSubmit} className="maya-card space-y-3 rounded-2xl p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a task or reminder..."
            aria-label="Task title"
            className="min-h-[42px] flex-1 rounded-xl border border-blue-400/16 bg-[#061022] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!title.trim()}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>Add</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-label="Due date"
            className="min-h-[38px] rounded-xl border border-blue-400/14 bg-[#061022] px-2.5 text-xs text-slate-200 focus:border-sky-400/50 focus:outline-none"
          />
          <input
            type="time"
            value={dueTime}
            onChange={(e) => setDueTime(e.target.value)}
            aria-label="Due time"
            className="min-h-[38px] rounded-xl border border-blue-400/14 bg-[#061022] px-2.5 text-xs text-slate-200 focus:border-sky-400/50 focus:outline-none"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskItem['priority'])}
            aria-label="Priority"
            className="min-h-[38px] rounded-xl border border-blue-400/14 bg-[#061022] px-2.5 text-xs text-slate-200 focus:border-sky-400/50 focus:outline-none"
          >
            <option value="low">Low priority</option>
            <option value="medium">Medium priority</option>
            <option value="high">High priority</option>
          </select>
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            aria-label="Category"
            className="min-h-[38px] rounded-xl border border-blue-400/14 bg-[#061022] px-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none"
          />
          <button
            type="button"
            aria-pressed={reminderEnabled}
            onClick={() => setReminderEnabled((p) => !p)}
            className={`col-span-2 flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors sm:col-span-1 ${
              reminderEnabled
                ? 'border-sky-400/45 bg-blue-600/30 text-sky-100'
                : 'border-blue-400/14 bg-[#061022] text-slate-400 hover:text-white'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            <span>{reminderEnabled ? 'Alert On' : 'Remind'}</span>
          </button>
        </div>
      </form>

      {/* Filter tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-blue-400/14 bg-[#061022] p-1 sm:w-fit">
        {([
          { id: 'all', label: 'All' },
          { id: 'pending', label: 'Pending' },
          { id: 'completed', label: 'Completed' },
          { id: 'reminders', label: 'Reminders' },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[34px] rounded-lg px-3 text-xs font-medium transition-colors ${
              filter === tab.id
                ? 'bg-blue-600/35 text-sky-100 ring-1 ring-sky-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Task / Calendar Agenda List */}
      {filteredTasks.length === 0 ? (
        <div className="maya-card rounded-2xl p-8 text-center">
          <CalendarIcon className="mx-auto h-7 w-7 text-slate-500" />
          <p className="mt-2 text-sm text-slate-300">No tasks match this view.</p>
          <p className="mt-1 text-xs text-slate-500">
            Add a task above, or click “Add tasks” on any MAYA planning reply in Chat.
          </p>
        </div>
      ) : mode === 'calendar' ? (
        <div className="space-y-5">
          {groupedByDate.map(([date, list]) => (
            <section key={date} className="space-y-2.5">
              <h2 className="text-xs font-semibold text-sky-300">{formatDateHeading(date)}</h2>
              <div className="space-y-2">{list.map(renderTaskRow)}</div>
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">{filteredTasks.map(renderTaskRow)}</div>
      )}

      <p className="text-xs text-slate-500">
        Reminders trigger automatically while MAYA AI is open (and via browser notifications when
        allowed). Closed-app native Android alarms are not available in web apps.
      </p>
    </div>
  );
}
