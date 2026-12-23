export type LanguageMode = 'auto' | 'en' | 'hi' | 'hinglish';
export type ResponseTone = 'concise' | 'balanced' | 'detailed';
export type AgentMode = 'general' | 'research' | 'study' | 'coding' | 'planning';
export type ReasoningDepth = 'fast' | 'balanced' | 'deep';
export type AppSection =
  | 'chat'
  | 'dashboard'
  | 'tasks'
  | 'calendar'
  | 'notes'
  | 'integrations'
  | 'settings';
export type MessageRole = 'user' | 'assistant';

export interface CitationSource {
  url: string;
  title?: string;
}

export interface ImageAttachment {
  mimeType: string;
  data: string;
  previewUrl: string;
  name: string;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: number;
  language?: 'en' | 'hi';
  isStreaming?: boolean;
  error?: string;
  agent?: AgentMode;
  usedSearch?: boolean;
  sources?: CitationSource[];
  imageName?: string;
  imagePreview?: string;
  suggestedMemories?: string[];
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface MemoryItem {
  id: string;
  text: string;
  category: 'preference' | 'fact' | 'goal' | 'note';
  createdAt: number;
  approved: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  dueDate: string;
  dueTime: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  category: string;
  reminderEnabled: boolean;
  notified?: boolean;
  createdAt: number;
}

export interface UserSettings {
  userName: string;
  language: LanguageMode;
  tone: ResponseTone;
  agent: AgentMode;
  reasoningDepth: ReasoningDepth;
  smartSearch: boolean;
  autoSpeak: boolean;
  continuousVoice: boolean;
  glowMode: boolean;
}

export interface IntegrationPermissionState {
  whatsappDrafts: boolean;
  notifications: boolean;
  clipboard: boolean;
  localMemory: boolean;
}
