import {
  Bell,
  Brain,
  CheckCircle2,
  Cpu,
  Globe,
  Image as ImageIcon,
  Lock,
  Mic,
  ShieldAlert,
  Volume2,
} from 'lucide-react';
import { AGENT_OPTIONS } from '../data/i18n';
import type {
  AgentMode,
  AppSection,
  MemoryItem,
  ReasoningDepth,
  TaskItem,
  UserSettings,
} from '../types/chat';
import type { MicPermissionState } from '../utils/voiceState';

interface DashboardViewProps {
  settings: UserSettings;
  aiServerReady: boolean | null;
  speechSupported: boolean;
  ttsSupported: boolean;
  micPermission: MicPermissionState;
  notificationPermission: NotificationPermission | 'unsupported';
  conversationCount: number;
  tasks: TaskItem[];
  memories: MemoryItem[];
  onTestMic: () => void;
  onRequestNotifications: () => void;
  onToggleAutoSpeak: () => void;
  onToggleSmartSearch: () => void;
  onAgentChange: (agent: AgentMode) => void;
  onReasoningChange: (depth: ReasoningDepth) => void;
  onNavigate: (section: AppSection) => void;
  onOpenVoice: () => void;
}

type StatusTier = 'active' | 'available' | 'unavailable';

interface ControlItem {
  id: string;
  title: string;
  detail: string;
  tier: StatusTier;
  actionLabel?: string;
  onAction?: () => void;
}

export function DashboardView({
  settings,
  aiServerReady,
  speechSupported,
  ttsSupported,
  micPermission,
  notificationPermission,
  conversationCount,
  tasks,
  memories,
  onTestMic,
  onRequestNotifications,
  onToggleAutoSpeak,
  onToggleSmartSearch,
  onAgentChange,
  onReasoningChange,
  onNavigate,
  onOpenVoice,
}: DashboardViewProps) {
  const approvedMemories = memories.filter((m) => m.approved).length;
  const completedTasks = tasks.filter((t) => t.completed).length;

  const controls: ControlItem[] = [
    {
      id: 'ai-chat',
      title: 'Gemini AI Conversation & Reasoning',
      detail: aiServerReady === false
        ? 'GEMINI_API_KEY is missing in server configuration.'
        : 'Server-side chat streaming with fast, balanced, and deep reasoning modes.',
      tier: aiServerReady === false ? 'unavailable' : 'active',
    },
    {
      id: 'languages',
      title: 'Hindi, English & Hinglish Mode',
      detail: `Active language mode: ${settings.language.toUpperCase()}. Auto-detects Devanagari, Hinglish, and English.`,
      tier: 'active',
      actionLabel: 'Settings',
      onAction: () => onNavigate('settings'),
    },
    {
      id: 'web-search',
      title: 'Live Web Search Grounding',
      detail: settings.smartSearch
        ? 'Enabled for chat turns. Returns verified clickable source links.'
        : 'Available on demand with Google Search grounding citations.',
      tier: aiServerReady === false ? 'unavailable' : settings.smartSearch ? 'active' : 'available',
      actionLabel: settings.smartSearch ? 'Turn Off' : 'Enable',
      onAction: onToggleSmartSearch,
    },
    {
      id: 'vision',
      title: 'Image Understanding',
      detail: 'Upload photos or screenshots in Chat for multimodal AI analysis.',
      tier: aiServerReady === false ? 'unavailable' : 'active',
      actionLabel: 'Open Chat',
      onAction: () => onNavigate('chat'),
    },
    {
      id: 'auto-speak',
      title: 'Automatic Spoken Replies',
      detail: ttsSupported
        ? settings.autoSpeak
          ? 'MAYA speaks replies aloud automatically after generation.'
          : 'Paused. Turn on to hear replies without clicking the speaker icon.'
        : 'Speech synthesis is not supported in this browser.',
      tier: !ttsSupported ? 'unavailable' : settings.autoSpeak ? 'active' : 'available',
      actionLabel: ttsSupported ? (settings.autoSpeak ? 'Mute' : 'Turn On') : undefined,
      onAction: ttsSupported ? onToggleAutoSpeak : undefined,
    },
    {
      id: 'mic-voice',
      title: 'Hands-Free Voice Input',
      detail: !speechSupported
        ? 'Browser speech recognition is unavailable. Use Google Chrome on Android or desktop.'
        : micPermission === 'granted'
          ? 'Microphone permission granted. Ready for foreground hands-free conversation.'
          : micPermission === 'denied'
            ? 'Microphone permission is blocked. Open browser/Android site settings and retry.'
            : 'Microphone permission not granted yet. Tap Test Mic to allow access.',
      tier: !speechSupported
        ? 'unavailable'
        : micPermission === 'granted'
          ? 'active'
          : 'available',
      actionLabel: !speechSupported
        ? undefined
        : micPermission === 'granted'
          ? 'Open Voice'
          : 'Test Mic',
      onAction: !speechSupported
        ? undefined
        : micPermission === 'granted'
          ? onOpenVoice
          : onTestMic,
    },
    {
      id: 'memory',
      title: 'Smart Memory (Approval Required)',
      detail: `${approvedMemories} approved memories saved locally. Pending suggestions require your approval.`,
      tier: 'active',
      actionLabel: 'Manage',
      onAction: () => onNavigate('notes'),
    },
    {
      id: 'notifications',
      title: 'Task Reminder Notifications',
      detail:
        notificationPermission === 'unsupported'
          ? 'Browser Notifications are unavailable. In-app reminder banners remain active while open.'
          : notificationPermission === 'granted'
            ? 'Notifications granted for reminders while MAYA AI is open.'
            : 'Requires explicit browser notification permission.',
      tier:
        notificationPermission === 'unsupported'
          ? 'available'
          : notificationPermission === 'granted'
            ? 'active'
            : 'available',
      actionLabel: notificationPermission === 'granted' || notificationPermission === 'unsupported'
        ? 'Tasks'
        : 'Allow Alerts',
      onAction:
        notificationPermission === 'granted' || notificationPermission === 'unsupported'
          ? () => onNavigate('tasks')
          : onRequestNotifications,
    },
    {
      id: 'native-android',
      title: '24/7 Background Wake-Word & Always-On Mic',
      detail:
        'Unavailable in web browsers for privacy and OS limits. Requires a native Android foreground service.',
      tier: 'unavailable',
    },
    {
      id: 'android-device',
      title: 'Direct SMS, Calls, Contacts & System Alarms',
      detail:
        'Unavailable in web apps without a native Android companion app and explicit runtime permissions.',
      tier: 'unavailable',
    },
    {
      id: 'oauth-apps',
      title: 'Direct Gmail, Slack, Notion & Social Posting',
      detail:
        'Requires external OAuth account sign-in and backend tokens. Not connected right now.',
      tier: 'unavailable',
      actionLabel: 'View Status',
      onAction: () => onNavigate('integrations'),
    },
  ];

  const grouped: Record<StatusTier, ControlItem[]> = {
    active: controls.filter((c) => c.tier === 'active'),
    available: controls.filter((c) => c.tier === 'available'),
    unavailable: controls.filter((c) => c.tier === 'unavailable'),
  };

  const renderSection = (
    title: string,
    subtitle: string,
    items: ControlItem[],
    tier: StatusTier
  ) => {
    if (items.length === 0) return null;
    const toneClass =
      tier === 'active'
        ? 'text-emerald-300'
        : tier === 'available'
          ? 'text-sky-300'
          : 'text-amber-300';
    const Icon =
      tier === 'active' ? CheckCircle2 : tier === 'available' ? Bell : ShieldAlert;

    return (
      <section className="space-y-3">
        <div>
          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <Icon className={`h-4 w-4 ${toneClass}`} />
            <span>{title}</span>
            <span className="font-mono text-xs font-normal tabular-nums text-slate-400">
              {items.length}
            </span>
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="maya-card flex flex-col justify-between gap-3 rounded-2xl p-4"
            >
              <div>
                <p className="text-sm font-semibold text-white">{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.detail}</p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className={`text-[11px] font-medium ${toneClass}`}>
                  {tier === 'active'
                    ? 'Active'
                    : tier === 'available'
                      ? 'Available'
                      : 'Unavailable here'}
                </span>
                {item.actionLabel && item.onAction && (
                  <button
                    type="button"
                    onClick={item.onAction}
                    className="rounded-lg border border-blue-400/25 bg-blue-600/20 px-3 py-1.5 text-xs font-medium text-sky-100 transition-colors hover:bg-blue-600/35"
                  >
                    {item.actionLabel}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
          AI Control Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Real-time capability status across your browser, server, and Android permissions.
        </p>
      </div>

      {/* Real live numeric summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Active Features', value: grouped.active.length, icon: Cpu },
          { label: 'Saved Chats', value: conversationCount, icon: Globe },
          { label: 'Tasks Done', value: `${completedTasks}/${tasks.length}`, icon: ImageIcon },
          { label: 'Approved Memories', value: approvedMemories, icon: Brain },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="maya-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs">{stat.label}</span>
                <Icon className="h-4 w-4 text-sky-400" />
              </div>
              <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-white">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Quick AI Agent & Reasoning Control */}
      <section className="maya-card space-y-4 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Active AI Agent & Reasoning
            </h2>
            <p className="text-xs text-slate-400">
              Choose how MAYA thinks and specializes your replies.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-xl border border-blue-400/18 bg-[#061022] p-1">
            {(['fast', 'balanced', 'deep'] as ReasoningDepth[]).map((depth) => (
              <button
                key={depth}
                type="button"
                onClick={() => onReasoningChange(depth)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  settings.reasoningDepth === depth
                    ? 'bg-blue-600/35 text-sky-100 ring-1 ring-sky-400/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {depth}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {AGENT_OPTIONS.map((agent) => {
            const active = settings.agent === agent.id;
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => onAgentChange(agent.id)}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? 'border-sky-400/50 bg-blue-600/28 text-white'
                    : 'border-blue-400/14 bg-[#061022] text-slate-300 hover:border-blue-400/35'
                }`}
              >
                <p className="text-xs font-semibold">{agent.shortName}</p>
                <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-400">
                  {agent.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-blue-400/12 pt-3 text-xs text-slate-400">
          <Mic className="h-3.5 w-3.5 text-sky-400" />
          <span>Mic: {micPermission}</span>
          <span aria-hidden="true">·</span>
          <Volume2 className="h-3.5 w-3.5 text-sky-400" />
          <span>Auto-speak: {settings.autoSpeak ? 'On' : 'Off'}</span>
          <span aria-hidden="true">·</span>
          <Lock className="h-3.5 w-3.5 text-sky-400" />
          <span>Privacy: Local-first storage</span>
        </div>
      </section>

      {renderSection(
        'Active Capabilities',
        'Ready and running right now in this MAYA AI workspace.',
        grouped.active,
        'active'
      )}

      {renderSection(
        'Available (Needs Toggle or Permission)',
        'Supported by your browser once explicitly enabled.',
        grouped.available,
        'available'
      )}

      {renderSection(
        'Unavailable in Browser',
        'Honest limits — these features need native Android APIs or external OAuth.',
        grouped.unavailable,
        'unavailable'
      )}
    </div>
  );
}
