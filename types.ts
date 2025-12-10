

export enum BlockType {
  TEXT = 'text',
  HEADING_1 = 'heading_1',
  HEADING_2 = 'heading_2',
  HEADING_3 = 'heading_3',
  BULLET_LIST = 'bullet_list',
  CHECKBOX = 'checkbox',
  CODE = 'code',
  IMAGE = 'image',
  VIDEO = 'video',
  FILE = 'file',
  PDF = 'pdf',
  QUOTE = 'quote',       // New
  CALLOUT = 'callout',   // New
  // Complex Types
  AI_SUMMARY = 'ai_summary',
  TABLE = 'table',
  DATABASE = 'database',
  TO_DO_LIST = 'to_do_list',
  PAGE_LINK = 'page_link',
  CALENDAR = 'calendar',
  MAP = 'map',
  CHART_BAR_V = 'chart_bar_v',
  CHART_BAR_H = 'chart_bar_h',
  CHART_LINE = 'chart_line',
  CHART_DONUT = 'chart_donut',
  TIMELINE = 'timeline',
  BUTTON = 'button',
  DIVIDER = 'divider',
  BACKTEST_PANEL = 'backtest_panel'
}

export interface Block {
  id: string;
  type: BlockType;
  content: string;
  checked?: boolean;
  props?: Record<string, any>;
}

export interface Page {
  id: string;
  title: string;
  icon?: string;
  coverImage?: string;
  blocks: Block[];
  updatedAt: number;
  scheduledAt?: number; // UNIX timestamp for Calendar
  isFavorite?: boolean;
  parentId?: string;
  section?: 'private' | 'workspace' | 'shared'; 
  deletedAt?: number;
}

export interface ChatSession {
  id: string;
  title: string;
  initialQuery?: string;
  messages: any[]; // Stores the conversation state
}

export interface WorkspaceState {
  pages: Page[];
  activePageId: string | null; 
  openTabs: string[];
  sidebarOpen: boolean;
  settingsOpen: boolean;
  user: {
    name: string;
    email?: string;
    avatar?: string;
    authProvider?: 'google' | 'apple' | 'local';
    isAuthenticated: boolean;
  };
}

// --- Database / Media Types ---

export enum MediaType {
  ALL = 'all',
  IMAGE = 'image',
  VIDEO = 'video',
  DOCUMENT = 'document',
  LINK = 'link',
  AUDIO = 'audio'
}

export interface MediaItem {
  id: string;
  type: MediaType;
  name: string;
  url: string; // or base64
  size?: string;
  dateAdded: number;
  tags?: string[];
  thumbnail?: string;
}

// --- AI & Model Management Types ---

export enum AIEngine {
  OLLAMA = 'OLLAMA',
  LM_STUDIO = 'LM_STUDIO',
  OPEN_ROUTER = 'OPEN_ROUTER',
  GEMINI = 'GEMINI' // Fallback/Legacy
}

export enum ModelTier {
  BASIC = 'BASIC',       // < 3GB RAM (Phi, TinyLlama)
  STANDARD = 'STANDARD', // 4-8GB RAM (Mistral 7B, Llama 3 8B)
  ADVANCED = 'ADVANCED'  // > 16GB RAM (Mixtral 8x7B, Llama 70B)
}

export interface LocalModel {
  id: string;
  name: string;
  description: string;
  tier: ModelTier;
  parameterCount: string;
  quantization: string; // e.g. "Q4_K_M"
  sizeBytes: number;
  ramUsage: string;
  isInstalled: boolean;
  isDownloading?: boolean;
  downloadProgress?: number;
  filename?: string;
}

export interface AIState {
  activeEngine: AIEngine;
  // API Keys
  openRouterKey?: string;
  geminiKey?: string;
  // Config
  ollamaUrl?: string; // e.g., http://localhost:11434
  
  localModels: LocalModel[];
  activeModelId?: string; // ID of the currently selected model
  isThinking: boolean;
  thinkingBudget?: number; // Token count for thinking mode (e.g., 1024 - 32000)
}

// --- AI Identity & Persona Types (New) ---

export interface AIProfile {
  bio: string;
  goals: string;
  topics: string;
  learningStyle: string;
}

export interface AIPersonality {
  role: 'assistant' | 'coach' | 'friend' | 'skeptic' | 'wizard';
  tone: number; // 0 (Serious) to 100 (Fun)
  verbosity: number; // 0 (Concise) to 100 (Detailed)
  emojiUsage: boolean;
  language: string;
}

export interface AIVoice {
  enabled: boolean;
  voiceId?: string;
  stability: number; // Used for Speed in new engine
  similarityBoost: number; // Used for Pitch in new engine
  autoDetectLanguage: boolean; // New
  volume: number; // New
  clonedSampleUrl?: string; // Blob URL
}

export interface AIAvatar {
  enabled: boolean;
  imageUrl?: string;
  style: '2d' | '3d' | 'realistic' | 'pixel';
}

export interface AIIdentity {
  profile: AIProfile;
  personality: AIPersonality;
  voice: AIVoice;
  avatar: AIAvatar;
}

// --- Dynamic View Schema ---

export type DynamicSectionType = 'section_title' | 'paragraph' | 'card_list' | 'tabs' | 'gallery';

export interface DynamicSection {
  type: DynamicSectionType;
  text?: string; // For title, paragraph
  items?: { title: string; description: string }[]; // For card_list
  tabs?: Record<string, { type: 'paragraph'; text: string }>; // For tabs
  images?: { url: string; caption: string }[]; // For gallery
}

export interface DynamicViewData {
  type: 'dynamic_view';
  title: string;
  sections: DynamicSection[];
}

// --- Integrations Types ---

export enum IntegrationProvider {
  GOOGLE_CALENDAR = 'GOOGLE_CALENDAR',
  GMAIL = 'GMAIL',
  GITHUB = 'GITHUB',
  SLACK = 'SLACK',
  NOTION = 'NOTION',
  SUPABASE = 'SUPABASE'
}

export interface Integration {
  id: IntegrationProvider;
  name: string;
  description: string;
  icon: string; // lucide icon name or image url
  isConnected: boolean;
  connectedAt?: number;
  permissions: string[];
}

// --- Mobile Quick Access Types ---
export interface QuickAccessItem {
  id: string; // 'projects', 'private', or a Page ID
  label: string;
  type: 'view' | 'page';
  iconName?: string; 
}

// --- Enhanced Account Settings Types ---

export interface Session {
  id: string;
  device: string;
  browser: string;
  location: string;
  lastActive: string; // e.g., "Just now"
  isCurrent: boolean;
  icon: 'desktop' | 'mobile';
}

export interface NotificationPrefs {
  emailMarketing: boolean;
  emailSecurity: boolean;
  pushUpdates: boolean;
}

export interface AccountProfile {
  fullName: string;
  email: string;
  avatarUrl?: string;
  bio: string;
  role: string;
  joinDate: number;
}

export interface SettingsState {
  // General & Appearance
  theme: 'dark' | 'light';
  fontSize: 'small' | 'medium' | 'large';
  
  // Backup
  backupEnabled: boolean;
  encryptLocal: boolean;
  lastBackup?: number;
  
  // Account Profile
  profile: AccountProfile;
  isAuthenticated: boolean; // Add global auth state
  
  // Security
  twoFactorEnabled: boolean;
  
  // Connected Accounts
  googleDriveConnected?: boolean;
  appleCloudConnected?: boolean;
  
  // Integrations
  integrations: Integration[];
  
  // AI Identity (New)
  aiIdentity: AIIdentity;

  // Sessions
  sessions: Session[];
  
  // Notifications
  notifications: NotificationPrefs;

  // Mobile Customization
  mobileQuickAccess: QuickAccessItem[];
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export enum AuthMode {
  LOGIN = 'LOGIN',
  REGISTER = 'REGISTER',
  FORGOT_PASSWORD = 'FORGOT_PASSWORD'
}