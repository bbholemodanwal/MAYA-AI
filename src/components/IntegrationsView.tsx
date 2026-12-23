import {
  Bell,
  CheckCircle2,
  Clipboard,
  ExternalLink,
  HardDrive,
  Hash,
  Linkedin,
  Lock,
  Mail,
  MessageCircle,
  Mic,
  NotebookText,
  Share2,
  Smartphone,
} from 'lucide-react';
import type { IntegrationPermissionState } from '../types/chat';
import type { MicPermissionState } from '../utils/voiceState';

interface IntegrationsViewProps {
  integrations: IntegrationPermissionState;
  micPermission: MicPermissionState;
  notificationPermission: NotificationPermission | 'unsupported';
  onSetIntegration: (key: keyof IntegrationPermissionState, value: boolean) => void;
  onRequestMic: () => void;
  onRequestNotifications: () => void;
}

export function IntegrationsView({
  integrations,
  micPermission,
  notificationPermission,
  onSetIntegration,
  onRequestMic,
  onRequestNotifications,
}: IntegrationsViewProps) {
  const openWhatsAppDraft = () => {
    const link = document.createElement('a');
    link.href = 'https://wa.me/?text=Hello%20from%20MAYA%20AI';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  const supportedCards = [
    {
      id: 'mic',
      name: 'Android / Browser Microphone',
      description: 'Foreground voice input & hands-free conversation while this screen is open.',
      icon: Mic,
      status:
        micPermission === 'granted'
          ? 'Permitted'
          : micPermission === 'denied'
            ? 'Blocked'
            : micPermission === 'unsupported'
              ? 'Unsupported'
              : 'Needs Permission',
      actionLabel: micPermission === 'granted' ? 'Re-check Mic' : 'Request Permission',
      onAction: onRequestMic,
      active: micPermission === 'granted',
    },
    {
      id: 'notifications',
      name: 'Reminder Notifications',
      description: 'Send local task reminder alerts while MAYA AI is open.',
      icon: Bell,
      status:
        notificationPermission === 'granted'
          ? 'Permitted'
          : notificationPermission === 'unsupported'
            ? 'In-App Only'
            : notificationPermission === 'denied'
              ? 'Blocked'
              : 'Needs Permission',
      actionLabel:
        notificationPermission === 'granted'
          ? integrations.notifications
            ? 'Disable'
            : 'Enable'
          : notificationPermission === 'unsupported'
            ? undefined
            : 'Allow Alerts',
      onAction:
        notificationPermission === 'granted'
          ? () => onSetIntegration('notifications', !integrations.notifications)
          : notificationPermission === 'unsupported'
            ? undefined
            : onRequestNotifications,
      active: notificationPermission === 'granted' && integrations.notifications,
    },
    {
      id: 'whatsapp',
      name: 'WhatsApp Compose Link',
      description:
        'Opens WhatsApp with a draft message only when you tap. Cannot read private messages.',
      icon: MessageCircle,
      status: integrations.whatsappDrafts ? 'Enabled' : 'Permission Off',
      actionLabel: integrations.whatsappDrafts ? 'Test Draft' : 'Enable',
      onAction: () => {
        if (!integrations.whatsappDrafts) {
          onSetIntegration('whatsappDrafts', true);
        } else {
          openWhatsAppDraft();
        }
      },
      active: integrations.whatsappDrafts,
    },
    {
      id: 'clipboard',
      name: 'Clipboard Copy',
      description: 'Copy AI responses and code snippets when you press the copy button.',
      icon: Clipboard,
      status: integrations.clipboard ? 'Enabled' : 'Disabled',
      actionLabel: integrations.clipboard ? 'Disable' : 'Enable',
      onAction: () => onSetIntegration('clipboard', !integrations.clipboard),
      active: integrations.clipboard,
    },
    {
      id: 'storage',
      name: 'Local Device Storage',
      description: 'Saves chats, approved memories, and tasks privately in this browser.',
      icon: HardDrive,
      status: 'Active Locally',
      active: true,
    },
    {
      id: 'share',
      name: 'System Share Sheet',
      description: 'Share text via Android/browser native share menu when supported.',
      icon: Share2,
      status: typeof navigator !== 'undefined' && 'share' in navigator ? 'Supported' : 'Fallback Copy',
      active: typeof navigator !== 'undefined' && 'share' in navigator,
    },
  ];

  const unavailableCards = [
    {
      id: 'gmail',
      name: 'Gmail',
      reason: 'Requires Google OAuth sign-in and explicit inbox permissions.',
      icon: Mail,
    },
    {
      id: 'slack',
      name: 'Slack',
      reason: 'Requires Slack workspace OAuth authorization.',
      icon: Hash,
    },
    {
      id: 'notion',
      name: 'Notion',
      reason: 'Requires Notion API OAuth connection.',
      icon: NotebookText,
    },
    {
      id: 'linkedin',
      name: 'LinkedIn / Social Apps',
      reason: 'Requires official third-party OAuth tokens. Not connected.',
      icon: Linkedin,
    },
    {
      id: 'android-native',
      name: 'SMS, Phone Calls, Contacts & Alarms',
      reason: 'Requires a native Android app with explicit OS runtime permissions.',
      icon: Smartphone,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
          Integrations & Android Permissions
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Every permission requires your explicit approval. Unsupported external or native Android
          connections are clearly marked unavailable.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
          <CheckCircle2 className="h-4 w-4 text-emerald-300" />
          <span>Supported in Browser & Android Web App</span>
        </h2>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {supportedCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.id} className="maya-card flex flex-col justify-between gap-3 rounded-2xl p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-400/20 bg-blue-600/20 text-sky-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">{card.name}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{card.description}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-blue-400/10 pt-2.5">
                  <span
                    className={`text-xs font-medium ${
                      card.active ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {card.status}
                  </span>
                  {card.actionLabel && card.onAction && (
                    <button
                      type="button"
                      onClick={card.onAction}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-blue-400/30 bg-blue-600/25 px-3 text-xs font-medium text-sky-100 hover:bg-blue-600/40"
                    >
                      <span>{card.actionLabel}</span>
                      {card.id === 'whatsapp' && card.active && (
                        <ExternalLink className="h-3 w-3" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
          <Lock className="h-4 w-4 text-amber-300" />
          <span>Unavailable Without OAuth or Native Android App</span>
        </h2>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {unavailableCards.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.id} className="maya-card flex items-start gap-3 rounded-2xl p-4 opacity-90">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-[#071124] text-slate-400">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-200">{item.name}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.reason}</p>
                  <p className="mt-1.5 text-[11px] font-medium text-amber-300">
                    Not connected
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
