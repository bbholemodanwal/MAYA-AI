import { useCallback, useEffect, useState } from 'react';
import type { IntegrationPermissionState, MemoryItem, TaskItem } from '../types/chat';

const STORAGE_KEY_MEMORIES = 'maya_ai_memories_v1';
const STORAGE_KEY_TASKS = 'maya_ai_tasks_v1';
const STORAGE_KEY_INTEGRATIONS = 'maya_ai_integrations_v1';

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

const DEFAULT_TASKS: TaskItem[] = [
  {
    id: 'starter-1',
    title: 'Review today’s priorities with MAYA',
    dueDate: getTodayIso(),
    dueTime: '10:00',
    completed: false,
    priority: 'medium',
    category: 'Planning',
    reminderEnabled: false,
    createdAt: Date.now() - 3600_000,
  },
  {
    id: 'starter-2',
    title: 'Test voice mic & auto-speak mode',
    dueDate: getTodayIso(),
    dueTime: '13:00',
    completed: false,
    priority: 'low',
    category: 'Setup',
    reminderEnabled: false,
    createdAt: Date.now() - 1800_000,
  },
];

const DEFAULT_INTEGRATIONS: IntegrationPermissionState = {
  whatsappDrafts: false,
  notifications: false,
  clipboard: true,
  localMemory: true,
};

function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useWorkspaceStore() {
  const [memories, setMemories] = useState<MemoryItem[]>(() =>
    loadJson<MemoryItem[]>(STORAGE_KEY_MEMORIES, [])
  );
  const [tasks, setTasks] = useState<TaskItem[]>(() =>
    loadJson<TaskItem[]>(STORAGE_KEY_TASKS, DEFAULT_TASKS)
  );
  const [integrations, setIntegrations] = useState<IntegrationPermissionState>(() => ({
    ...DEFAULT_INTEGRATIONS,
    ...loadJson<Partial<IntegrationPermissionState>>(STORAGE_KEY_INTEGRATIONS, {}),
  }));
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const [activeReminderToast, setActiveReminderToast] = useState<TaskItem | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_MEMORIES, JSON.stringify(memories));
    } catch {
      // ignore quota error
    }
  }, [memories]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(tasks));
    } catch {
      // ignore quota error
    }
  }, [tasks]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_INTEGRATIONS, JSON.stringify(integrations));
    } catch {
      // ignore quota error
    }
  }, [integrations]);

  // Foreground reminder checker (checks every 20s while app is open)
  useEffect(() => {
    const checkDue = () => {
      const now = new Date();
      const todayStr = now.toISOString().slice(0, 10);
      const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      setTasks((prev) => {
        let changed = false;
        const next = prev.map((task) => {
          if (
            task.reminderEnabled &&
            !task.completed &&
            !task.notified &&
            task.dueDate === todayStr &&
            task.dueTime <= currentHHMM
          ) {
            changed = true;
            setActiveReminderToast(task);
            if (
              integrations.notifications &&
              typeof window !== 'undefined' &&
              'Notification' in window &&
              Notification.permission === 'granted'
            ) {
              try {
                new Notification('MAYA AI Reminder', {
                  body: task.title,
                  icon: '/pwa-192x192.png',
                });
              } catch {
                // fallback to in-app toast already set
              }
            }
            return { ...task, notified: true };
          }
          return task;
        });
        return changed ? next : prev;
      });
    };

    const id = window.setInterval(checkDue, 20_000);
    return () => window.clearInterval(id);
  }, [integrations.notifications]);

  // Smart Memory CRUD (strict user approval required)
  const addMemory = useCallback(
    (
      text: string,
      category: MemoryItem['category'] = 'fact',
      approved: boolean = false
    ) => {
      const trimmed = text.trim().slice(0, 240);
      if (!trimmed) return;
      setMemories((prev) => {
        if (prev.some((m) => m.text.toLowerCase() === trimmed.toLowerCase())) return prev;
        return [
          {
            id: generateId(),
            text: trimmed,
            category,
            approved,
            createdAt: Date.now(),
          },
          ...prev,
        ];
      });
    },
    []
  );

  const approveMemory = useCallback((id: string) => {
    setMemories((prev) => prev.map((m) => (m.id === id ? { ...m, approved: true } : m)));
  }, []);

  const toggleMemoryApproval = useCallback((id: string) => {
    setMemories((prev) => prev.map((m) => (m.id === id ? { ...m, approved: !m.approved } : m)));
  }, []);

  const deleteMemory = useCallback((id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const clearAllMemories = useCallback(() => {
    setMemories([]);
  }, []);

  // Tasks & Reminders CRUD
  const addTask = useCallback(
    (taskInput: {
      title: string;
      dueDate?: string;
      dueTime?: string;
      priority?: TaskItem['priority'];
      category?: string;
      reminderEnabled?: boolean;
    }) => {
      const title = taskInput.title.trim().slice(0, 120);
      if (!title) return;
      const newTask: TaskItem = {
        id: generateId(),
        title,
        dueDate: taskInput.dueDate || getTodayIso(),
        dueTime: taskInput.dueTime || '18:00',
        completed: false,
        priority: taskInput.priority || 'medium',
        category: taskInput.category || 'Personal',
        reminderEnabled: Boolean(taskInput.reminderEnabled),
        notified: false,
        createdAt: Date.now(),
      };
      setTasks((prev) => [newTask, ...prev]);
    },
    []
  );

  const toggleTask = useCallback((id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  }, []);

  const toggleTaskReminder = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, reminderEnabled: !t.reminderEnabled, notified: false } : t
      )
    );
  }, []);

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return 'unsupported' as const;
    }
    try {
      const result = await Notification.requestPermission();
      setNotificationPermission(result);
      if (result === 'granted') {
        setIntegrations((prev) => ({ ...prev, notifications: true }));
      }
      return result;
    } catch {
      return Notification.permission;
    }
  }, []);

  const setIntegrationEnabled = useCallback(
    (key: keyof IntegrationPermissionState, value: boolean) => {
      setIntegrations((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const approvedMemories = memories.filter((m) => m.approved);
  const pendingMemories = memories.filter((m) => !m.approved);

  return {
    memories,
    approvedMemories,
    pendingMemories,
    addMemory,
    approveMemory,
    toggleMemoryApproval,
    deleteMemory,
    clearAllMemories,
    tasks,
    addTask,
    toggleTask,
    toggleTaskReminder,
    deleteTask,
    integrations,
    setIntegrationEnabled,
    notificationPermission,
    requestNotificationPermission,
    activeReminderToast,
    dismissReminderToast: () => setActiveReminderToast(null),
  };
}
