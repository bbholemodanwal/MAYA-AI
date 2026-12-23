import { useMemo, useState } from 'react';
import {
  Calendar,
  CheckSquare,
  FileText,
  LayoutDashboard,
  MessageSquare,
  Plug,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { filterConversations, groupConversationsByRecency } from '../utils/chatLogic';
import { PWAInstallButton } from './PWAInstallButton';
import type { AppSection, Conversation } from '../types/chat';
import type { UIStrings } from '../data/i18n';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  conversations: Conversation[];
  activeId: string | null;
  userName: string;
  glowMode: boolean;
  pendingTaskCount: number;
  pendingMemoryCount: number;
  strings: UIStrings;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
  onToggleGlowMode: () => void;
  onEditUserName: (name: string) => void;
}

const AVATAR_SRC = '/src/assets/images/maya_robot_avatar_1798032689660.jpg';

export function Sidebar({
  isOpen,
  onClose,
  activeSection,
  onSelectSection,
  conversations,
  activeId,
  userName,
  glowMode,
  pendingTaskCount,
  pendingMemoryCount,
  strings,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onToggleGlowMode,
  onEditUserName,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [iconFailed, setIconFailed] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(userName);

  const grouped = useMemo(() => {
    const filtered = filterConversations(conversations, searchQuery);
    return groupConversationsByRecency(filtered);
  }, [conversations, searchQuery]);

  const hasMatches =
    grouped.today.length > 0 || grouped.yesterday.length > 0 || grouped.earlier.length > 0;

  const navItems: Array<{
    id: AppSection;
    label: string;
    icon: typeof MessageSquare;
    count?: number;
  }> = [
    { id: 'chat', label: 'Chat', icon: MessageSquare },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare, count: pendingTaskCount },
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'notes', label: 'Notes', icon: FileText, count: pendingMemoryCount },
    { id: 'integrations', label: 'Integrations', icon: Plug },
    { id: 'settings', label: strings.settings, icon: Settings },
  ];

  const renderGroup = (title: string, items: Conversation[]) => {
    if (items.length === 0) return null;
    return (
      <div className="mb-3">
        <p className="mb-1 px-2.5 text-[11px] font-medium text-slate-500">{title}</p>
        <ul className="space-y-0.5">
          {items.map((conv) => {
            const isActive = conv.id === activeId && activeSection === 'chat';
            return (
              <li key={conv.id} className="group flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onSelectSection('chat');
                    onSelectChat(conv.id);
                    onClose();
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[36px] flex-1 items-center gap-2 overflow-hidden rounded-lg px-2.5 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                    isActive
                      ? 'bg-blue-500/20 text-sky-100'
                      : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                  }`}
                >
                  <span className="truncate">{conv.title}</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteChat(conv.id);
                  }}
                  aria-label={`${strings.deleteChatPrefix} ${conv.title}`}
                  className="flex min-h-[32px] min-w-[30px] shrink-0 items-center justify-center rounded-lg text-slate-500 opacity-100 transition-colors hover:bg-red-500/15 hover:text-red-300 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  const commitName = () => {
    const trimmed = nameDraft.trim();
    if (trimmed) onEditUserName(trimmed);
    else setNameDraft(userName);
    setEditingName(false);
  };

  const initials = (userName || 'M').slice(0, 1).toUpperCase();

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#050c1a]/95 text-slate-100">
      {/* Brand header matching screenshot */}
      <div className="flex h-16 shrink-0 items-center justify-between px-4">
        <button
          type="button"
          onClick={() => {
            onSelectSection('chat');
            onNewChat();
            onClose();
          }}
          className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-sky-400/50 bg-[#040812] shadow-[0_0_16px_rgba(56,189,248,0.35)]">
            {!iconFailed ? (
              <img
                src={AVATAR_SRC}
                alt="MAYA AI"
                referrerPolicy="no-referrer"
                onError={() => setIconFailed(true)}
                className="h-full w-full scale-[1.15] object-cover"
              />
            ) : (
              <span className="font-display text-sm font-bold text-sky-300">M</span>
            )}
          </div>
          <span className="font-display text-[17px] font-semibold tracking-tight text-white whitespace-nowrap">
            MAYA AI
          </span>
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label={strings.closeHistoryAria}
          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-400 hover:bg-white/[0.06] hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Navigation matching screenshot */}
      <nav aria-label="Primary navigation" className="space-y-1 px-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                onClose();
              }}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[42px] w-full items-center justify-between rounded-xl px-3.5 text-sm font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-sky-400 whitespace-nowrap ${
                active
                  ? 'border border-blue-400/35 bg-gradient-to-r from-blue-600/35 to-blue-500/15 text-white shadow-[0_0_20px_rgba(37,99,235,0.22)]'
                  : 'border border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-sky-300' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span className="text-[11px] font-medium tabular-nums text-sky-300">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* New Chat + Search + Recent History (preserving all existing functionality) */}
      <div className="mt-4 flex min-h-0 flex-1 flex-col border-t border-blue-400/10 px-3 pt-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="px-1 text-[11px] font-medium text-slate-500">Recent Chats</span>
          <button
            type="button"
            onClick={() => {
              onSelectSection('chat');
              onNewChat();
              onClose();
            }}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-blue-600/20 px-2 text-xs font-medium text-sky-200 transition-colors hover:bg-blue-600/35 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{strings.newChat}</span>
          </button>
        </div>

        <label className="relative mb-2 block shrink-0">
          <span className="sr-only">{strings.searchPlaceholder}</span>
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={strings.searchPlaceholder}
            className="min-h-[34px] w-full rounded-lg border border-blue-400/12 bg-[#081226] pr-2.5 pl-8 text-xs text-slate-100 placeholder:text-slate-500 focus:border-blue-400/45 focus:outline-none"
          />
        </label>

        <div className="maya-scroll min-h-0 flex-1 overflow-y-auto pr-0.5">
          {hasMatches ? (
            <>
              {renderGroup(strings.today, grouped.today)}
              {renderGroup(strings.yesterday, grouped.yesterday)}
              {renderGroup(strings.earlier, grouped.earlier)}
            </>
          ) : (
            <p className="px-2 py-5 text-center text-[11px] text-slate-500">
              {searchQuery.trim() ? strings.noChatsFound : strings.noChatsYet}
            </p>
          )}
        </div>
      </div>

      {/* Bottom ambient glow toggle + profile card matching screenshot */}
      <div className="space-y-3 border-t border-blue-400/12 p-3.5">
        <PWAInstallButton strings={strings} />

        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-medium text-slate-300">Electric Glow</span>
          <button
            type="button"
            role="switch"
            aria-checked={glowMode}
            aria-label="Toggle Electric Glow"
            onClick={onToggleGlowMode}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
              glowMode ? 'bg-blue-600' : 'bg-slate-700'
            }`}
          >
            <span
              className={`block h-4 w-4 rounded-full bg-white shadow transition-transform duration-150 ${
                glowMode ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-blue-400/12 bg-[#081226]/90 p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-blue-700 text-sm font-semibold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            {editingName ? (
              <input
                type="text"
                autoFocus
                value={nameDraft}
                maxLength={32}
                onChange={(e) => setNameDraft(e.target.value)}
                onBlur={commitName}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitName();
                  if (e.key === 'Escape') {
                    setNameDraft(userName);
                    setEditingName(false);
                  }
                }}
                aria-label="Your name"
                className="w-full rounded bg-[#0c1a33] px-1.5 py-0.5 text-xs font-semibold text-white outline-none ring-1 ring-sky-400/50"
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  setNameDraft(userName);
                  setEditingName(true);
                }}
                title="Click to edit your name"
                className="block max-w-full truncate text-left text-xs font-semibold text-white hover:text-sky-200"
              >
                {userName || 'Friend'}
              </button>
            )}
            <p className="truncate text-[11px] text-slate-400">Personal Workspace</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[252px] shrink-0 border-r border-blue-400/12 lg:block">
        {sidebarContent}
      </aside>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-[86vw] max-w-[300px] flex-col overflow-hidden rounded-r-3xl border-r border-blue-400/20 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
