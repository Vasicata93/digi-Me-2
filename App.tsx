import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Editor from './components/Editor';
import TrashView from './components/TrashView';
import CalendarView from './components/CalendarView'; 
import DatabaseView from './components/DatabaseView'; 
import SettingsModal from './components/SettingsModal';
import AIAssistant from './components/AIAssistant';
import MobileBottomBar from './components/MobileBottomBar';
import MobileActionSheet from './components/MobileActionSheet';
import MobileListView from './components/MobileListView';
import CommandPalette from './components/CommandPalette';
import UserMenu from './components/UserMenu';
import ChatHistoryView from './components/ChatHistoryView';
import LiveView from './components/LiveView';
import MobileQuickAccessSelector from './components/MobileQuickAccessSelector'; 
import { Page, BlockType, WorkspaceState, AIState, SettingsState, AIEngine, ModelTier, LocalModel, MediaItem, MediaType, QuickAccessItem, ChatSession } from './types';
import { PanelLeftClose, PanelLeftOpen, X, Bot, ChevronLeft, ChevronRight, Menu, Plus, MessageSquare } from 'lucide-react';
import { AVAILABLE_INTEGRATIONS } from './services/integrationService';

// Mock Data
const MOCK_PAGES: Page[] = [
  // Favorites
  {
    id: 'fav1',
    title: 'Portofoliu Cripto',
    icon: '📈',
    isFavorite: true,
    section: 'private',
    updatedAt: Date.now(),
    // Set for today for demo
    scheduledAt: new Date().setHours(14, 0, 0, 0),
    blocks: [
        { id: 'b1', type: BlockType.HEADING_1, content: 'Portfolio Strategy 2025' },
        { id: 'b2', type: BlockType.CHECKBOX, content: 'Rebalance BTC holdings' },
        { id: 'b3', type: BlockType.CHECKBOX, content: 'Research new Layer 2 protocols' },
        { id: 'q1', type: BlockType.QUOTE, content: 'Buy when there is blood in the streets.' },
        { 
            id: 'b4', 
            type: BlockType.DATABASE, 
            content: '', 
            props: {
                rows: [
                    { id: 'r1', col1: 'Bitcoin', type: 'Crypto', status: 'Hold' },
                    { id: 'r2', col1: 'Ethereum', type: 'Crypto', status: 'Buy' },
                    { id: 'r3', col1: 'Solana', type: 'Crypto', status: 'Watch' }
                ]
            } 
        }
    ]
  },
  {
    id: 'fav2',
    title: 'Workspace',
    icon: '📁',
    isFavorite: true,
    section: 'workspace',
    updatedAt: Date.now(),
    blocks: [
        { id: 'b2', type: BlockType.HEADING_2, content: 'Team Overview' },
        { id: 'b3', type: BlockType.TEXT, content: 'Main hub for project documents and team syncing.' },
        { id: 'c1', type: BlockType.CALLOUT, content: 'Always check the backtest results before deploying.' }
    ]
  },
  // Private
  {
    id: 'p1',
    title: 'Personal Notes',
    icon: '📝',
    section: 'private',
    updatedAt: Date.now(),
    blocks: [
        { id: 'b1', type: BlockType.HEADING_1, content: 'Daily Journal' },
        { id: 'b2', type: BlockType.TEXT, content: 'Today was productive. Focused on fixing the rendering engine.' }
    ]
  },
  {
    id: 'p2',
    title: 'Travel Plans',
    icon: '✈️',
    section: 'private',
    updatedAt: Date.now(),
    // Set for next week
    scheduledAt: new Date().getTime() + 7 * 24 * 60 * 60 * 1000, 
    blocks: [
        { id: 'b1', type: BlockType.HEADING_1, content: 'Japan Trip' },
        { id: 'b2', type: BlockType.CHECKBOX, content: 'Book flights' },
        { id: 'b3', type: BlockType.CHECKBOX, content: 'Reserve hotels in Tokyo' }
    ]
  },
  // Projects
  {
    id: 'prj1',
    title: 'Q4 Roadmap',
    icon: '🗺️',
    section: 'workspace',
    updatedAt: Date.now(),
    // Set for tomorrow
    scheduledAt: new Date().getTime() + 24 * 60 * 60 * 1000,
    blocks: [
        { id: 'b1', type: BlockType.HEADING_1, content: 'Q4 Goals' },
        { id: 'b2', type: BlockType.BULLET_LIST, content: 'Launch mobile app v2' },
        { id: 'b3', type: BlockType.BULLET_LIST, content: 'Acquire 10k new users' }
    ]
  }
];

const MOCK_DB_ITEMS: MediaItem[] = [
    {
        id: 'db1',
        type: MediaType.IMAGE,
        name: 'Design System v2.png',
        url: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=200&q=80',
        size: '2.4 MB',
        dateAdded: Date.now()
    },
    {
        id: 'db2',
        type: MediaType.DOCUMENT,
        name: 'Q3 Financial Report.pdf',
        url: '#',
        size: '1.2 MB',
        dateAdded: Date.now() - 86400000
    },
    {
        id: 'db3',
        type: MediaType.LINK,
        name: 'Competitor Analysis',
        url: 'https://example.com',
        size: '-',
        dateAdded: Date.now() - 172800000
    }
];

const App: React.FC = () => {
  // State
  const [pages, setPages] = useState<Page[]>(MOCK_PAGES);
  const [databaseItems, setDatabaseItems] = useState<MediaItem[]>(MOCK_DB_ITEMS); // Database State
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [activePageId, setActivePageId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sidebarOpen');
      return saved !== null ? JSON.parse(saved) : true;
    }
    return true;
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [user, setUser] = useState({ name: 'Utilizator Test', email: 'hello@uilder.app', avatar: '' });
  
  // Right Panel State (Assistant)
  const [rightPanelOpen, setRightPanelOpen] = useState(false);
  const [rightPanelDocked, setRightPanelDocked] = useState(true); // Default docked to true for standard view
  const [rightPanelWidth, setRightPanelWidth] = useState(450); // Default width 450px
  const [isResizing, setIsResizing] = useState(false); // To handle fluid transitions

  // Tab & History State (Desktop)
  const [openTabIds, setOpenTabIds] = useState<string[]>([]);
  const [historyStack, setHistoryStack] = useState<Array<string | null>>([null]); // Initialize with Home (null)
  const [historyIndex, setHistoryIndex] = useState(0);

  // Mobile specific state
  const [mobileTab, setMobileTab] = useState<string>('home');
  const [showMobileActionSheet, setShowMobileActionSheet] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Mobile Quick Access Customization
  const [editingSlotIndex, setEditingSlotIndex] = useState<number | null>(null);

  // Command Palette
  const [showCommandPalette, setShowCommandPalette] = useState(false);

  // AI State - Defaults reset to standard ports
  const [aiState, setAiState] = useState<AIState>({
    activeEngine: AIEngine.GEMINI,
    localModels: [],
    isThinking: false,
    ollamaUrl: 'http://127.0.0.1:11434' // Standard default
  });

  // Settings State
  const [settings, setSettings] = useState<SettingsState>({
    theme: 'dark',
    fontSize: 'medium',
    backupEnabled: false,
    encryptLocal: false,
    profile: {
      fullName: 'Utilizator Test',
      email: 'hello@uilder.app',
      bio: '',
      role: 'User',
      joinDate: Date.now()
    },
    isAuthenticated: true,
    twoFactorEnabled: false,
    sessions: [],
    integrations: AVAILABLE_INTEGRATIONS,
    notifications: { emailMarketing: false, emailSecurity: true, pushUpdates: true },
    aiIdentity: {
        profile: { bio: '', goals: '', topics: '', learningStyle: 'Visual' },
        personality: { role: 'assistant', tone: 50, verbosity: 50, emojiUsage: true, language: 'English' },
        avatar: { enabled: false, style: '2d' },
        voice: { enabled: false, stability: 50, similarityBoost: 50, autoDetectLanguage: true, volume: 100 }
    },
    // Default Mobile Quick Access
    mobileQuickAccess: [
        { id: 'projects', label: 'Projects', type: 'view', iconName: 'Folder' },
        { id: 'private', label: 'Private', type: 'view', iconName: 'Lock' }
    ]
  });

  // Listen for keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowCommandPalette(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Persist Sidebar State
  useEffect(() => {
    localStorage.setItem('sidebarOpen', JSON.stringify(sidebarOpen));
  }, [sidebarOpen]);

  // --- Navigation Logic (With History & Tabs) ---

  const handleNavigate = (pageId: string | null, replace: boolean = false) => {
    // 1. Update Tabs (Only for Pages/Chats, not Home/Calendar/Trash/Live unless handled specifically)
    if (pageId && pageId !== 'TRASH' && pageId !== 'CALENDAR' && pageId !== 'DATABASE' && pageId !== 'CHATS' && pageId !== 'LIVE' && !openTabIds.includes(pageId)) {
      setOpenTabIds(prev => [...prev, pageId]);
    }

    // 2. Update History
    if (!replace) {
      const newHistory = historyStack.slice(0, historyIndex + 1);
      newHistory.push(pageId);
      setHistoryStack(newHistory);
      setHistoryIndex(newHistory.length - 1);
    }

    // 3. Set Active Page
    setActivePageId(pageId);

    // 4. Close mobile menu if open
    if (isMobile) {
        setMobileMenuOpen(false);
    }
  };

  // --- Mobile Tab Handler ---
  const handleMobileTabChange = (tabId: string) => {
      // Check if tabId refers to a View or a Page
      const isView = ['home', 'favorites', 'projects', 'private'].includes(tabId);
      
      if (isView) {
          setMobileTab(tabId);
          handleNavigate(null); // Clear active page to show list view
      } else {
          // Assume it's a page ID
          handleNavigate(tabId);
      }
  };

  const navigateBack = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setActivePageId(historyStack[newIndex]);
    }
  };

  const navigateForward = () => {
    if (historyIndex < historyStack.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setActivePageId(historyStack[newIndex]);
    }
  };

  const closeTab = (e: React.MouseEvent, tabId: string) => {
    e.stopPropagation();
    const newTabs = openTabIds.filter(id => id !== tabId);
    setOpenTabIds(newTabs);

    // If it's a chat session, remove it from sessions as well (optional, but cleaner)
    if (tabId.startsWith('chat-')) {
        setChatSessions(prev => prev.filter(c => c.id !== tabId));
    }

    // If we closed the active tab, switch to the last open one or home
    if (activePageId === tabId) {
      if (newTabs.length > 0) {
        // Go to the last opened tab
        const lastTab = newTabs[newTabs.length - 1];
        handleNavigate(lastTab); 
      } else {
        handleNavigate(null); // Go Home
      }
    }
  };

  // Handlers
  const handleLogin = (name: string, email: string) => {
    setUser({ ...user, name, email });
    setIsAuthenticated(true);
    setSettings(prev => ({ ...prev, isAuthenticated: true, profile: { ...prev.profile, fullName: name, email } }));
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setActivePageId(null);
    setOpenTabIds([]);
    setChatSessions([]);
    setHistoryStack([null]);
    setHistoryIndex(0);
    // Note: Since AuthScreen is removed, this will just show the main app in an "unauthenticated" state visually
    // or reset to the defaults. The user requested complete removal of the page.
  };

  // --- Database Logic ---
  const handleAddDatabaseItem = (item: MediaItem) => {
      setDatabaseItems(prev => [item, ...prev]);
  };

  const handleDeleteDatabaseItem = (id: string) => {
      setDatabaseItems(prev => prev.filter(item => item.id !== id));
  };

  // --- Start Chat Logic ---
  const handleStartChat = (initialQuery?: string) => {
      // If called without query (button press), just create a new blank session
      const query = typeof initialQuery === 'string' ? initialQuery : 'New Conversation';
      const newChatId = `chat-${Date.now()}`;
      const newSession: ChatSession = {
          id: newChatId,
          title: query,
          initialQuery: typeof initialQuery === 'string' ? initialQuery : undefined,
          messages: []
      };
      
      setChatSessions(prev => [...prev, newSession]);
      handleNavigate(newChatId);
  };

  const handleDeleteChatSession = (id: string) => {
      setChatSessions(prev => prev.filter(c => c.id !== id));
      if (openTabIds.includes(id)) {
          setOpenTabIds(prev => prev.filter(tabId => tabId !== id));
      }
      if (activePageId === id) handleNavigate('CHATS'); // Go back to history list
  };

  const handleUpdateChatMessages = (chatId: string, messages: any[]) => {
      setChatSessions(prev => prev.map(s => s.id === chatId ? { ...s, messages } : s));
  };

  // Enhanced Create Page with overrides (for Calendar)
  const handleCreatePage = (parentId?: string, overrides?: Partial<Page>, navigate: boolean = true) => {
    const newId = crypto.randomUUID();
    const newPage: Page = {
      id: newId,
      title: 'Untitled',
      icon: '📄',
      section: 'private',
      updatedAt: Date.now(),
      parentId,
      blocks: [{ id: crypto.randomUUID(), type: BlockType.TEXT, content: '' }],
      ...overrides // Apply overrides like scheduledAt
    };
    setPages(prev => [...prev, newPage]);
    if (navigate) handleNavigate(newPage.id);
    return newId;
  };

  const handleUpdatePage = (updatedPage: Page) => {
    setPages(prev => prev.map(p => p.id === updatedPage.id ? updatedPage : p));
  };

  const handleDeletePage = (page: Page) => {
    handleUpdatePage({ ...page, deletedAt: Date.now() });
    
    // Close tab if deleted
    if (openTabIds.includes(page.id)) {
        setOpenTabIds(prev => prev.filter(id => id !== page.id));
    }
    
    if (activePageId === page.id) handleNavigate(null);
  };

  const handleRestorePage = (id: string) => {
      setPages(prev => prev.map(p => p.id === id ? { ...p, deletedAt: undefined } : p));
  };

  const handleDeleteForever = (id: string) => {
      setPages(prev => prev.filter(p => p.id !== id));
  };

  // --- Quick Access Customization ---
  const handleUpdateQuickAccess = (index: number, item: QuickAccessItem) => {
      setSettings(prev => {
          const newAccess = [...prev.mobileQuickAccess];
          newAccess[index] = item;
          return { ...prev, mobileQuickAccess: newAccess };
      });
      setEditingSlotIndex(null);
      // Immediately navigate or switch view to confirm
      handleMobileTabChange(item.id);
  };

  const activePage = pages.find(p => p.id === activePageId);
  const activeChatSession = chatSessions.find(c => c.id === activePageId);
  const deletedPages = pages.filter(p => p.deletedAt);

  // Responsive: Check if mobile
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // -- Derived Classes based on Settings --
  const fontSizeClass = settings.fontSize === 'small' ? 'text-sm' : settings.fontSize === 'large' ? 'text-lg' : 'text-base';
  const themeClass = settings.theme === 'dark' ? 'dark' : 'light';

  // Desktop Top Navigation Bar (Notion Style)
  const DesktopTopBar = () => (
    <div className="flex items-center h-[30px] bg-[#191919] border-b border-zinc-800 px-3 gap-3 select-none flex-shrink-0">
        
        {/* Left Controls: Sidebar Toggle & History */}
        <div className="flex items-center gap-1 text-zinc-500">
            {/* Sidebar Toggle */}
            {!sidebarOpen && (
                <button 
                    onClick={() => setSidebarOpen(true)}
                    className="p-0.5 hover:bg-zinc-800 rounded text-zinc-400 hover:text-zinc-200 transition-colors mr-2"
                    title="Open Sidebar"
                >
                    <PanelLeftOpen size={18} />
                </button>
            )}
            
            {/* Sidebar Close */}
            {sidebarOpen && (
                 <button 
                    onClick={() => setSidebarOpen(false)}
                    className="p-0.5 hover:bg-zinc-800 rounded text-zinc-400 hover:text-zinc-200 transition-colors mr-2"
                    title="Close Sidebar"
                >
                    <PanelLeftClose size={18} />
                </button>
            )}

            {/* Navigation Arrows */}
            <button 
                onClick={navigateBack} 
                disabled={historyIndex <= 0}
                className={`p-0.5 rounded transition-colors ${historyIndex <= 0 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200'}`}
            >
                <ChevronLeft size={18} />
            </button>
            <button 
                onClick={navigateForward} 
                disabled={historyIndex >= historyStack.length - 1}
                className={`p-0.5 rounded transition-colors ${historyIndex >= historyStack.length - 1 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200'}`}
            >
                <ChevronRight size={18} />
            </button>
        </div>

        {/* Separator */}
        <div className="w-px h-3.5 bg-zinc-800 mx-1"></div>

        {/* Tab List */}
        <div className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar mask-gradient-right">
            
            {openTabIds.map(tabId => {
                // Check if it's a page or a chat
                const page = pages.find(p => p.id === tabId);
                const chat = chatSessions.find(c => c.id === tabId);
                
                if (!page && !chat) return null;
                
                const title = page ? page.title : (chat ? chat.title : 'Untitled');
                const icon = page ? (page.icon || '📄') : '✨';
                const isActive = activePageId === tabId;

                return (
                    <div 
                        key={tabId}
                        onClick={() => handleNavigate(tabId, true)}
                        className={`
                            group flex items-center gap-2 px-3 py-0.5 rounded text-sm cursor-pointer border border-transparent transition-all min-w-[120px] max-w-[200px] h-6
                            ${isActive ? 'bg-[#252525] text-zinc-100 border-zinc-800/50 shadow-sm' : 'text-zinc-500 hover:bg-zinc-800/50 hover:text-zinc-300'}
                        `}
                    >
                        <span className="text-xs">{icon}</span>
                        <span className="truncate flex-1 text-xs font-medium">{title}</span>
                        
                        <div 
                            onClick={(e) => closeTab(e, tabId)}
                            className={`opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-zinc-700 text-zinc-500 hover:text-zinc-300 transition-opacity`}
                        >
                            <X size={12} />
                        </div>
                    </div>
                );
            })}

             {/* Breadcrumb Fallback */}
             {openTabIds.length === 0 && (
                 <div className="flex items-center gap-2 px-2 text-sm text-zinc-400">
                     <span>
                         {activePageId === 'LIVE' ? 'Live Mode' : activePageId === 'CALENDAR' ? 'Calendar' : activePageId === 'TRASH' ? 'Trash' : activePageId === 'DATABASE' ? 'Database' : activePageId === 'CHATS' ? 'Conversations' : 'Dashboard'}
                     </span>
                 </div>
             )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1 pl-2">
            <button onClick={() => setSettingsOpen(true)} className="px-2 py-0.5 text-xs font-medium text-zinc-500 hover:text-zinc-300 transition-colors">
                Share
            </button>
            <button onClick={() => setSettingsOpen(true)} className="p-0.5 hover:bg-zinc-800 rounded text-zinc-400 transition-colors">
                 <span className="sr-only">Settings</span>
                 <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1"></circle><circle cx="19" cy="12" r="1"></circle><circle cx="5" cy="12" r="1"></circle></svg>
            </button>
        </div>
    </div>
  );

  // Desktop Main View
  const renderDesktopContent = () => {
    return (
        <div className="flex-1 flex flex-col h-full relative bg-[#191919]">
           
           {/* New Top Bar */}
           <DesktopTopBar />

           {/* Main Content Render */}
           <div className="flex-1 flex relative overflow-hidden bg-[#18181b]">
               
               {/* Center Content Container - Resizes when docked */}
               <div 
                  className={`flex-1 relative overflow-hidden`}
                  style={{ 
                    marginRight: activePage && rightPanelOpen && rightPanelDocked ? `${rightPanelWidth}px` : '0',
                    transition: isResizing ? 'none' : 'margin-right 0.3s ease-in-out'
                  }}
               >
                   {activePageId === 'TRASH' ? (
                       <TrashView 
                           deletedPages={deletedPages} 
                           onRestore={handleRestorePage} 
                           onDeleteForever={handleDeleteForever} 
                       />
                   ) : activePageId === 'LIVE' ? (
                        <LiveView
                            aiState={aiState}
                            settings={settings}
                            onBack={() => handleNavigate(null)}
                        />
                   ) : activePageId === 'CALENDAR' ? (
                       <CalendarView 
                            pages={pages}
                            onNavigate={(id) => handleNavigate(id)}
                            onAddPage={(dateTimestamp) => handleCreatePage(undefined, { scheduledAt: dateTimestamp })}
                       />
                   ) : activePageId === 'DATABASE' ? (
                       <DatabaseView 
                            items={databaseItems}
                            onAddItem={handleAddDatabaseItem}
                            onDeleteItem={handleDeleteDatabaseItem}
                       />
                   ) : activePageId === 'CHATS' ? (
                       <ChatHistoryView 
                            sessions={chatSessions}
                            onNavigate={(id) => handleNavigate(id)}
                            onDeleteSession={handleDeleteChatSession}
                       />
                   ) : activePage ? (
                       <>
                           <div className="h-full overflow-hidden">
                                <Editor 
                                    key={activePage.id} // FORCE REMOUNT on page change
                                    page={activePage} 
                                    pages={pages}
                                    onUpdatePage={handleUpdatePage} 
                                    onNavigate={(id) => handleNavigate(id)}
                                    onCreateSubPage={(parentId) => handleCreatePage(parentId, undefined, false)}
                                />
                           </div>
                       </>
                   ) : activeChatSession ? (
                        // Render Dashboard in "Chat Mode" using the session data
                        <Dashboard 
                            userName={user.name}
                            userAvatar={user.avatar}
                            recentPages={[]} // Not needed in chat view
                            onNavigate={(id) => handleNavigate(id)}
                            aiState={aiState}
                            integrations={settings.integrations}
                            onOpenSettings={() => setSettingsOpen(true)}
                            // Chat Session Props
                            chatSessionId={activeChatSession.id}
                            initialQuery={activeChatSession.initialQuery}
                            savedMessages={activeChatSession.messages}
                            onSaveMessages={(msgs) => handleUpdateChatMessages(activeChatSession.id, msgs)}
                            pages={pages} // Pass all pages for search selection
                            onOpenLiveMode={() => handleNavigate('LIVE')}
                        />
                   ) : (
                        // Default Home Dashboard
                        <Dashboard 
                            userName={user.name}
                            userAvatar={user.avatar}
                            recentPages={pages.filter(p => !p.deletedAt).sort((a,b) => b.updatedAt - a.updatedAt).slice(0, 10)}
                            onNavigate={(id) => handleNavigate(id)}
                            aiState={aiState}
                            integrations={settings.integrations}
                            onOpenSettings={() => setSettingsOpen(true)}
                            onStartChat={handleStartChat} // Pass function to start new tab
                            pages={pages} // Pass all pages for search selection
                            onOpenLiveMode={() => handleNavigate('LIVE')}
                        />
                   )}
               </div>

               {/* Right Panel / AIAssistant */}
               <AIAssistant 
                   isOpen={rightPanelOpen}
                   setIsOpen={setRightPanelOpen}
                   isDocked={rightPanelDocked}
                   setIsDocked={setRightPanelDocked}
                   activePage={activePage} // Updated: Only pass active page, no fallback
                   aiState={aiState}
                   settings={settings}
                   integrations={settings.integrations}
                   // Use Dashboard Props for the internal chat
                   userName={user.name}
                   userAvatar={user.avatar}
                   pages={pages}
                   onNavigate={handleNavigate}
                   // Lifted state
                   width={rightPanelWidth}
                   setWidth={setRightPanelWidth}
                   onResizeStart={() => setIsResizing(true)}
                   onResizeEnd={() => setIsResizing(false)}
               />

           </div>
        </div>
    );
  };

  // Mobile Main View Logic
  const renderMobileContent = () => {
      // 1. Editor Overlay
      if (activePage) {
          return (
              <div className="fixed inset-0 z-40 bg-zinc-900 flex flex-col animate-in slide-in-from-right duration-200">
                  <div className="flex items-center gap-2 p-4 border-b border-zinc-800">
                      <button onClick={() => handleNavigate(null)} className="p-1 -ml-1 text-zinc-400">
                          <ChevronLeft size={24} />
                      </button>
                      <div className="font-medium text-zinc-200 truncate">{activePage.title}</div>
                  </div>
                  <Editor 
                    key={activePage.id}
                    page={activePage} 
                    pages={pages}
                    onUpdatePage={handleUpdatePage} 
                    onNavigate={(id) => handleNavigate(id)}
                    onCreateSubPage={(parentId) => handleCreatePage(parentId, undefined, false)}
                  />
                  {/* On Mobile, AIAssistant is a floating button handled by the component itself internally via mobileView prop if we wanted, 
                      BUT current design puts a button in bottom right. 
                      Let's stick to the floating button approach provided by AIAssistant when NOT in mobileView mode 
                      OR use a specific mobile prop.
                      Actually, `AIAssistant` component handles its own visibility.
                  */}
              </div>
          );
      }

      // 2. Chat Session (Mobile Overlay for Chat)
      if (activeChatSession) {
           return (
              <div className="fixed inset-0 z-40 bg-zinc-900 flex flex-col animate-in slide-in-from-right duration-200">
                  <Dashboard 
                        userName={user.name}
                        userAvatar={user.avatar}
                        recentPages={[]}
                        onNavigate={(id) => handleNavigate(id)}
                        aiState={aiState}
                        integrations={settings.integrations}
                        onOpenSettings={() => setSettingsOpen(true)}
                        chatSessionId={activeChatSession.id}
                        initialQuery={activeChatSession.initialQuery}
                        savedMessages={activeChatSession.messages}
                        onSaveMessages={(msgs) => handleUpdateChatMessages(activeChatSession.id, msgs)}
                        onBack={() => handleNavigate(null)}
                        onOpenUserMenu={() => setShowUserMenu(true)}
                        pages={pages}
                        onOpenLiveMode={() => handleNavigate('LIVE')}
                    />
              </div>
           )
      }

      // 2.5 Live Mode
      if (activePageId === 'LIVE') {
          return (
              <div className="fixed inset-0 z-50 bg-[#121212] flex flex-col animate-in slide-in-from-bottom duration-300">
                  <LiveView
                        aiState={aiState}
                        settings={settings}
                        onBack={() => handleNavigate(null)}
                  />
              </div>
          )
      }
      
      // 2.6 Calendar View Mobile Overlay
      if (activePageId === 'CALENDAR') {
           return (
              <div className="fixed inset-0 z-40 bg-zinc-900 flex flex-col animate-in slide-in-from-bottom duration-200">
                   <div className="flex items-center gap-2 p-4 border-b border-zinc-800 bg-[#18181b]">
                      <button onClick={() => handleNavigate(null)} className="p-1 -ml-1 text-zinc-400">
                          <ChevronLeft size={24} />
                      </button>
                      <div className="font-medium text-zinc-200 truncate">Calendar</div>
                  </div>
                  <CalendarView 
                        pages={pages}
                        onNavigate={(id) => handleNavigate(id)}
                        onAddPage={(dateTimestamp) => handleCreatePage(undefined, { scheduledAt: dateTimestamp })}
                   />
              </div>
           )
      }

      // 2.7 Database View Mobile Overlay
      if (activePageId === 'DATABASE') {
        return (
           <div className="fixed inset-0 z-40 bg-zinc-900 flex flex-col animate-in slide-in-from-bottom duration-200">
                <div className="flex items-center gap-2 p-4 border-b border-zinc-800 bg-[#18181b]">
                   <button onClick={() => handleNavigate(null)} className="p-1 -ml-1 text-zinc-400">
                       <ChevronLeft size={24} />
                   </button>
                   <div className="font-medium text-zinc-200 truncate">Database</div>
               </div>
               <DatabaseView 
                     items={databaseItems}
                     onAddItem={handleAddDatabaseItem}
                     onDeleteItem={handleDeleteDatabaseItem}
                />
           </div>
        )
      }

      // 2.8 Chat History View Mobile Overlay
      if (activePageId === 'CHATS') {
        return (
           <div className="fixed inset-0 z-40 bg-zinc-900 flex flex-col animate-in slide-in-from-bottom duration-200">
                <div className="flex items-center gap-2 p-4 border-b border-zinc-800 bg-[#18181b]">
                   <button onClick={() => handleNavigate(null)} className="p-1 -ml-1 text-zinc-400">
                       <ChevronLeft size={24} />
                   </button>
                   <div className="font-medium text-zinc-200 truncate">Conversations</div>
               </div>
               <ChatHistoryView 
                    sessions={chatSessions}
                    onNavigate={(id) => handleNavigate(id)}
                    onDeleteSession={handleDeleteChatSession}
               />
           </div>
        )
      }

      // 3. Tab Views - Using mobileTab state
      switch (mobileTab) {
          case 'home':
              return (
                  <Dashboard 
                    userName={user.name}
                    userAvatar={user.avatar}
                    recentPages={pages.filter(p => !p.deletedAt).slice(0, 8)}
                    onNavigate={(id) => handleNavigate(id)}
                    aiState={aiState}
                    integrations={settings.integrations}
                    onOpenSettings={() => setSettingsOpen(true)}
                    onOpenUserMenu={() => setShowUserMenu(true)}
                    onStartChat={handleStartChat} // Mobile starts new chat overlay
                    onOpenMobileMenu={() => setMobileMenuOpen(true)} // Handle Menu Click
                    pages={pages}
                    onOpenLiveMode={() => handleNavigate('LIVE')}
                  />
              );
          case 'favorites':
              return (
                  <MobileListView 
                    title="Favorites" 
                    pages={pages.filter(p => p.isFavorite && !p.deletedAt)} 
                    onNavigate={(id) => handleNavigate(id)} 
                  />
              );
          case 'projects':
              return (
                  <MobileListView 
                    title="Projects" 
                    pages={pages.filter(p => p.section === 'workspace' && !p.deletedAt)} 
                    onNavigate={(id) => handleNavigate(id)} 
                  />
              );
          case 'private':
              return (
                  <MobileListView 
                    title="Private" 
                    pages={pages.filter(p => p.section === 'private' && !p.deletedAt)} 
                    onNavigate={(id) => handleNavigate(id)} 
                  />
              );
          default:
              return null;
      }
  };

  return (
    <div className={`flex h-screen w-full bg-[#191919] text-zinc-200 font-sans overflow-hidden ${themeClass} ${fontSizeClass}`}>
      
      {/* Desktop Sidebar with Professional Transition */}
      <div className={`
         hidden md:flex flex-col border-r border-zinc-800 bg-[#1f1f22]
         transition-all duration-300 ease-in-out overflow-hidden
         ${sidebarOpen ? 'w-60 opacity-100 translate-x-0' : 'w-0 opacity-0 -translate-x-10 border-r-0'}
      `}>
         <div className="w-60 h-full"> 
            <Sidebar 
                pages={pages}
                chatSessions={chatSessions}
                activePageId={activePageId}
                onNavigate={(id) => handleNavigate(id)}
                onAddPage={(section, isFavorite) => handleCreatePage(undefined, { section: section as Page['section'], isFavorite })}
                onOpenSettings={() => setSettingsOpen(true)}
                userName={user.name}
                userAvatar={user.avatar}
                onUpdateUserName={(name) => setUser({...user, name})}
                onOpenSearch={() => setShowCommandPalette(true)}
                onDuplicatePage={(p) => handleCreatePage()} 
                onDeletePage={handleDeletePage}
                onDeleteChatSession={handleDeleteChatSession}
                onUpdatePage={handleUpdatePage}
                onReorderPages={() => {}} 
                onCreateSiblingPage={() => handleCreatePage()}
                onLogout={handleLogout}
                onStartChat={() => handleStartChat()}
            />
         </div>
      </div>

      {/* Mobile Sidebar Drawer */}
      {isMobile && mobileMenuOpen && (
           <>
             <div 
                className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm animate-in fade-in duration-300" 
                onClick={() => setMobileMenuOpen(false)} 
             />
             <div className="fixed inset-y-0 left-0 z-[101] w-[85%] max-w-[260px] bg-[#1f1f22] shadow-2xl animate-in slide-in-from-left duration-300 flex flex-col h-full border-r border-zinc-800">
                <Sidebar 
                    pages={pages}
                    chatSessions={chatSessions}
                    activePageId={activePageId}
                    onNavigate={(id) => handleNavigate(id)}
                    onAddPage={(section, isFavorite) => handleCreatePage(undefined, { section: section as Page['section'], isFavorite })}
                    onOpenSettings={() => { setSettingsOpen(true); setMobileMenuOpen(false); }}
                    userName={user.name}
                    userAvatar={user.avatar}
                    onUpdateUserName={(name) => setUser({...user, name})}
                    onOpenSearch={() => { setShowCommandPalette(true); setMobileMenuOpen(false); }}
                    onDuplicatePage={(p) => handleCreatePage()} 
                    onDeletePage={handleDeletePage}
                    onDeleteChatSession={handleDeleteChatSession}
                    onUpdatePage={handleUpdatePage}
                    onReorderPages={() => {}} 
                    onCreateSiblingPage={() => handleCreatePage()}
                    onLogout={handleLogout}
                    onStartChat={() => { handleStartChat(); setMobileMenuOpen(false); }}
                />
             </div>
           </>
      )}

      {/* Main Content Area */}
      {isMobile ? renderMobileContent() : renderDesktopContent()}

      {/* Overlays */}
      <CommandPalette 
        isOpen={showCommandPalette} 
        onClose={() => setShowCommandPalette(false)} 
        pages={pages} 
        onNavigate={(id) => handleNavigate(id)} 
      />

      {settingsOpen && (
        <SettingsModal 
           onClose={() => setSettingsOpen(false)}
           aiState={aiState}
           setAiState={setAiState}
           settings={settings}
           setSettings={setSettings}
           pages={pages} // Pass pages for backup
        />
      )}
      
      {/* Mobile Quick Access Selector Modal */}
      <MobileQuickAccessSelector 
          isOpen={editingSlotIndex !== null}
          onClose={() => setEditingSlotIndex(null)}
          pages={pages}
          currentSlotLabel={editingSlotIndex !== null ? settings.mobileQuickAccess[editingSlotIndex].label : ''}
          onSelect={(item) => editingSlotIndex !== null && handleUpdateQuickAccess(editingSlotIndex, item)}
      />

      {/* Mobile Nav & Sheet - MODIFIED: Show on ChatSession too */}
      {isMobile && !activePage && activePageId !== 'CALENDAR' && activePageId !== 'DATABASE' && activePageId !== 'CHATS' && activePageId !== 'LIVE' && (
          <>
            <MobileBottomBar 
                activeTab={mobileTab} 
                onTabChange={handleMobileTabChange} // Updated handler
                onOpenActionSheet={() => setShowMobileActionSheet(true)}
                quickAccessItems={settings.mobileQuickAccess}
                onCustomizeSlot={setEditingSlotIndex}
            />
            <MobileActionSheet 
                isOpen={showMobileActionSheet} 
                onClose={() => setShowMobileActionSheet(false)} 
                onAction={(action) => {
                    if (action === 'new_page') handleCreatePage();
                    if (action === 'todo') handleCreatePage(undefined, { title: 'To-Do List', icon: '✅', blocks: [{ id: crypto.randomUUID(), type: BlockType.CHECKBOX, content: 'Task 1' }] });
                    if (action === 'shopping') handleCreatePage(undefined, { title: 'Shopping List', icon: '🛒', blocks: [{ id: crypto.randomUUID(), type: BlockType.CHECKBOX, content: 'Milk' }, { id: crypto.randomUUID(), type: BlockType.CHECKBOX, content: 'Bread' }] });
                    if (action === 'camera') handleCreatePage(undefined, { title: 'Photo Note', icon: '📷', blocks: [{ id: crypto.randomUUID(), type: BlockType.IMAGE, content: '' }] }); // Starts with empty image block
                    if (action === 'sketch') handleCreatePage(undefined, { title: 'New Sketch', icon: '✏️', blocks: [{ id: crypto.randomUUID(), type: BlockType.IMAGE, content: '' }] }); // Placeholder for sketch
                    if (action === 'audio') handleCreatePage(undefined, { title: 'Audio Note', icon: '🎤', blocks: [{ id: crypto.randomUUID(), type: BlockType.TEXT, content: '[Audio Recording Placeholder]' }] });
                    setShowMobileActionSheet(false);
                }} 
            />
            <UserMenu 
                isOpen={showUserMenu}
                onClose={() => setShowUserMenu(false)}
                userName={user.name}
                userEmail={user.email}
                userAvatar={user.avatar}
                onLogout={handleLogout}
                onOpenSettings={() => setSettingsOpen(true)}
            />
          </>
      )}

      {/* AIAssistant for Mobile - Only visible when activePage exists */}
      {isMobile && activePage && (
          <AIAssistant 
              isOpen={rightPanelOpen}
              setIsOpen={setRightPanelOpen}
              isDocked={false}
              setIsDocked={() => {}}
              activePage={activePage}
              aiState={aiState}
              settings={settings}
              integrations={settings.integrations}
              userName={user.name}
              userAvatar={user.avatar}
              pages={pages}
              onNavigate={handleNavigate}
              // Fallback props for mobile
              width={400}
              setWidth={() => {}}
              onResizeStart={() => {}}
              onResizeEnd={() => {}}
          />
      )}

    </div>
  );
};

export default App;
