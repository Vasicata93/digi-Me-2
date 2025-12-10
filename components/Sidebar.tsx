
import React, { useState, useRef, useEffect } from 'react';
import { 
  Search, Home, Star, Settings, ChevronRight, Plus, 
  MoreHorizontal, User, Copy, PenLine,
  MessageSquare, Trash, SquarePen
} from 'lucide-react';
import { Page, ChatSession } from '../types';

// --- Custom Detailed Icons (Upgraded & Larger) ---

const CustomDatabaseIcon = ({ size = 22, className }: { size?: number, className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {/* Base Structure - Tech Stack Look */}
    <path d="M12 3C7.02944 3 3 4.11929 3 5.5C3 6.88071 7.02944 8 12 8C16.9706 8 21 6.88071 21 5.5C21 4.11929 16.9706 3 12 3Z" />
    <path d="M21 12C21 13.3807 16.9706 14.5 12 14.5C7.02944 14.5 3 13.3807 3 12" />
    <path d="M3 5.5V12" />
    <path d="M21 5.5V12" />
    <path d="M21 18.5C21 19.8807 16.9706 21 12 21C7.02944 21 3 19.8807 3 18.5" />
    <path d="M3 12V18.5" />
    <path d="M21 12V18.5" />
    
    {/* Data Flow Accents */}
    <path d="M12 14.5V21" strokeOpacity="0.5" strokeDasharray="2 2"/>
    <circle cx="12" cy="11" r="1" fill="currentColor" fillOpacity="0.2" stroke="none" />
    <circle cx="12" cy="17.5" r="1" fill="currentColor" fillOpacity="0.2" stroke="none" />
  </svg>
);

const CustomCalendarIcon = ({ size = 22, className }: { size?: number, className?: string }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="1.5" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
    style={{ overflow: 'visible' }}
  >
    {/* Calendar Base */}
    <path d="M19 4H5C3.89543 4 3 4.89543 3 6V20C3 21.1046 3.89543 22 5 22H19C20.1046 22 21 21.1046 21 20V6C21 4.89543 20.1046 4 19 4Z" />
    
    {/* Binding Rings */}
    <path d="M16 2V6" />
    <path d="M8 2V6" />
    <path d="M12 2V6" />
    
    {/* Header Line */}
    <path d="M3 10H21" />
    
    {/* Number 31 - Block Style */}
    <path d="M7.5 13.5H9.5C10.05 13.5 10.5 13.95 10.5 14.5C10.5 15.05 10.05 15.5 9.5 15.5H9" />
    <path d="M9 15.5H9.5C10.05 15.5 10.5 15.95 10.5 16.5C10.5 17.05 10.05 17.5 9.5 17.5H7.5" />
    <path d="M13.5 13.5H14.5V17.5" />

    {/* Space Elements */}
    
    {/* Rocket launching top right */}
    <g transform="translate(18, -2) scale(0.7) rotate(45)">
      <path d="M12 2C12 2 14 6 14 10C14 12 13 14 12 14C11 14 10 12 10 10C10 6 12 2 12 2Z" fill="currentColor" fillOpacity="0.2" />
      <path d="M10 10H14" strokeWidth="0.5" />
      <path d="M12 14V16" strokeWidth="1" />
      <path d="M12 16L11 17M12 16L13 17" strokeWidth="1" />
    </g>

    {/* Small Planet bottom right */}
    <circle cx="18" cy="18" r="1.8" />
    <path d="M16 19C16 19 17.5 19.5 19.5 17.5" strokeWidth="0.8" />
    
    {/* Stars / Sparkles */}
    <path d="M4 3L4.5 4L5.5 4L4.5 5L5 6L4 5.5L3 6L3.5 5L2.5 4L3.5 4L4 3Z" fill="currentColor" stroke="none" />
    <circle cx="21" cy="9" r="0.5" fill="currentColor" stroke="none" />

  </svg>
);

const CustomTrashIcon = ({ size = 22, className }: { size?: number, className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {/* Bucket */}
    <path d="M4 7L6 19C6.26522 20.1935 7.32065 21 8.54474 21H15.4553C16.6793 21 17.7348 20.1935 18 19L20 7" />
    
    {/* Lid Hovering */}
    <path d="M10 11V17" />
    <path d="M14 11V17" />
    <path d="M5 7L5.8 4.6C6.11306 3.66082 6.99268 3 8 3H16C17.0073 3 17.8869 3.66082 18.2 4.6L19 7" />
    <path d="M2 7H22" />
  </svg>
);

interface SidebarProps {
  pages: Page[];
  chatSessions?: ChatSession[];
  activePageId: string | null;
  onNavigate: (id: string | null) => void;
  onAddPage: (section?: Page['section'], isFavorite?: boolean) => void;
  onOpenSettings: () => void;
  userName: string;
  userAvatar?: string;
  onUpdateUserName: (name: string) => void;
  onOpenSearch: () => void;
  onDuplicatePage: (page: Page) => void;
  onDeletePage: (page: Page) => void;
  onDeleteChatSession?: (id: string) => void;
  onUpdatePage: (page: Page) => void;
  onReorderPages: (draggedId: string, targetId: string) => void;
  onCreateSiblingPage: (refId: string) => void;
  onLogout: () => void;
  onStartChat: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  pages, 
  chatSessions = [],
  activePageId, 
  onNavigate, 
  onAddPage, 
  onOpenSettings,
  userName,
  userAvatar,
  onUpdateUserName,
  onOpenSearch,
  onDuplicatePage,
  onDeletePage,
  onDeleteChatSession,
  onUpdatePage,
  onReorderPages,
  onCreateSiblingPage,
  onLogout,
  onStartChat
}) => {
  // Filter pages (Hide child pages & deleted pages)
  const activePages = pages.filter(p => !p.deletedAt);
  const favorites = activePages.filter(p => p.isFavorite);
  const privatePages = activePages.filter(p => p.section === 'private' && !p.isFavorite && !p.parentId);
  const projectPages = activePages.filter(p => p.section === 'workspace' && !p.isFavorite && !p.parentId);

  const commonPageProps = {
      activePageId,
      onNavigate,
      onDuplicatePage,
      onDeletePage,
      onUpdatePage,
      onReorderPages,
      onCreateSiblingPage
  };

  const handleAddFavorite = () => onAddPage('private', true);
  const handleAddProject = () => onAddPage('workspace', false);
  const handleAddPrivate = () => onAddPage('private', false);

  return (
    <aside className="w-full bg-[#1f1f22] dark:bg-[#1f1f22] border-r border-zinc-800 flex flex-col h-full text-zinc-400 select-none font-sans overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800">
      
      <div className="flex flex-col min-h-full">
        {/* 1. Header Area: User Profile & Settings Trigger */}
        <div className="px-3 py-3 mb-2 mt-1">
          <div 
              onClick={onOpenSettings}
              className="flex items-center justify-between group cursor-pointer p-2 -mx-2 rounded-lg transition-colors hover:bg-zinc-800/60"
              title="Open Settings"
          >
            <div className="flex items-center gap-3 overflow-hidden">
                <div className="w-9 h-9 rounded bg-zinc-700/50 flex items-center justify-center flex-shrink-0 shadow-sm border border-zinc-700/50 text-zinc-300 overflow-hidden">
                {userAvatar ? (
                    <img src={userAvatar} alt="User" className="w-full h-full object-cover" />
                ) : (
                    <span className="font-semibold text-sm">{userName.charAt(0)}</span>
                )}
                </div>
                
                <div className="flex flex-col flex-1 min-w-0">
                    <span className="text-[14px] font-semibold text-zinc-100 leading-tight truncate">{userName}</span>
                    <span className="text-[11px] text-zinc-500 leading-tight font-medium mt-0.5">Free Plan</span>
                </div>
            </div>

            {/* Prominent Settings Gear - Highlighted ~15% */}
            <div className="p-1.5 rounded-md text-zinc-400 bg-zinc-800/50 hover:text-zinc-100 hover:bg-zinc-700 transition-colors">
                <Settings size={20} strokeWidth={2} />
            </div>
          </div>
        </div>

        {/* 2. Primary Actions: Search, Home, Conversations */}
        <div className="px-2 mb-4 space-y-0.5">
          {/* Search Row */}
          <div 
              onClick={onOpenSearch}
              className="flex items-center gap-2 px-3 py-1.5 rounded-md text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60 transition-colors cursor-pointer"
          >
            <Search size={16} />
            <span className="text-sm font-medium">Search</span>
            <span className="ml-auto text-[10px] bg-zinc-800 border border-zinc-700 px-1 rounded text-zinc-500">⌘K</span>
          </div>
          
          <NavItem 
              icon={<Home size={16} />} 
              label="Home" 
              active={activePageId === null} 
              onClick={() => onNavigate(null)} 
          />

          {/* Chat - Modified to use SquarePen and remove chevron */}
          <CollapsibleNavItem 
              icon={<MessageSquare size={16} />} 
              label="Chat"
              onAction={onStartChat}
              actionIcon={<SquarePen size={16} />}
          >
              {chatSessions.map(session => (
                  <ChatItem 
                      key={session.id} 
                      session={session} 
                      active={activePageId === session.id} 
                      onNavigate={onNavigate}
                      onDeleteSession={onDeleteChatSession}
                  />
              ))}
              {chatSessions.length === 0 && (
                  <div className="px-3 py-1.5 text-xs text-zinc-500 italic">
                      No recent chats
                  </div>
              )}
          </CollapsibleNavItem>
        </div>

        {/* 3. Main Navigation */}
        <div className="px-1 space-y-3 pb-4">
          
          {/* Favorites */}
          {favorites.length > 0 && (
            <Section title="Favorites" onAdd={handleAddFavorite}>
              {favorites.map(page => (
                <PageItem key={page.id} page={page} {...commonPageProps} />
              ))}
            </Section>
          )}

          {/* Projects */}
          <Section title="Projects" onAdd={handleAddProject}>
              {projectPages.map(page => (
                <PageItem key={page.id} page={page} {...commonPageProps} />
              ))}
              <div 
                onClick={handleAddProject} 
                className="flex items-center gap-2 px-3 py-1 mt-0.5 text-sm text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 rounded-md cursor-pointer transition-colors"
              >
                <Plus size={14} />
                <span>Add project</span>
              </div>
          </Section>

          {/* Private Section */}
          <Section title="Private" onAdd={handleAddPrivate}>
              {privatePages.map(page => (
                <PageItem key={page.id} page={page} {...commonPageProps} />
              ))}
              <div 
                onClick={handleAddPrivate}
                className="flex items-center gap-2 px-3 py-1 mt-0.5 text-sm text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 rounded-md cursor-pointer transition-colors"
              >
                <Plus size={14} />
                <span>Add page</span>
              </div>
          </Section>
        </div>

        {/* 4. Bottom Section: Horizontal Icons (Database -> Calendar -> Trash) */}
        <div className="mt-auto px-2 pb-4 pt-2 flex items-center gap-1">
           {/* Left: Database */}
           <div 
                onClick={() => onNavigate('DATABASE')}
                className={`p-2 rounded-md cursor-pointer transition-all hover:scale-105 group ${activePageId === 'DATABASE' ? 'text-zinc-100 bg-zinc-800' : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/30'}`}
                title="Database"
            >
                <CustomDatabaseIcon size={24} className="group-hover:text-zinc-200" />
           </div>

           {/* Center: Calendar */}
           <div 
                onClick={() => onNavigate('CALENDAR')}
                className={`p-2 rounded-md cursor-pointer transition-all hover:scale-105 group ${activePageId === 'CALENDAR' ? 'text-zinc-100 bg-zinc-800' : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/30'}`}
                title="Calendar"
            >
                <CustomCalendarIcon size={24} className="group-hover:text-zinc-200" />
           </div>
           
           {/* Right: Trash */}
           <div 
                onClick={() => onNavigate('TRASH')}
                className={`p-2 rounded-md cursor-pointer transition-all hover:scale-105 group ${activePageId === 'TRASH' ? 'text-zinc-100 bg-zinc-800' : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/30'}`}
                title="Trash"
            >
                <CustomTrashIcon size={24} className="group-hover:text-red-400" />
           </div>
        </div>
      </div>
    </aside>
  );
};

// Collapsible Section Component with onAdd support
const Section: React.FC<{ 
    title: string; 
    children: React.ReactNode; 
    onAdd?: () => void;
}> = ({ title, children, onAdd }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="pt-1">
      <div className="w-full flex items-center justify-between px-3 py-1 mb-0.5 hover:bg-zinc-800/50 rounded transition-colors group select-none">
        <div 
            onClick={() => setIsOpen((prev: boolean) => !prev)}
            className="flex-1 flex items-center cursor-pointer py-0.5"
        >
            <span className="text-xs font-bold text-zinc-500 group-hover:text-zinc-300 uppercase tracking-wider">{title}</span>
        </div>
        
        <div className="flex items-center gap-0.5">
            {onAdd && (
                <div 
                    onClick={(e) => { e.stopPropagation(); onAdd(); setIsOpen(true); }}
                    className="p-0.5 rounded hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 cursor-pointer transition-colors"
                    title="Add Page"
                >
                    <Plus size={14} />
                </div>
            )}
            <div 
                onClick={() => setIsOpen((prev: boolean) => !prev)}
                className="p-0.5 cursor-pointer text-zinc-500 group-hover:text-zinc-300"
            >
                 <ChevronRight 
                    size={14} 
                    strokeWidth={2.5}
                    className={`transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`}
                />
            </div>
        </div>
      </div>
      {isOpen && (
        <div className="space-y-px mt-0.5">
          {children}
        </div>
      )}
    </div>
  );
};

// Collapsible Navigation Item - Defaults to Closed (no persistence)
const CollapsibleNavItem: React.FC<{
    icon: React.ReactNode;
    label: string;
    children: React.ReactNode;
    onAction?: () => void;
    actionIcon?: React.ReactNode;
}> = ({ icon, label, children, onAction, actionIcon }) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="mb-0.5">
            <div className="flex items-center justify-between group px-0">
                 <div
                    onClick={() => setIsOpen(!isOpen)}
                    className="flex-1 flex items-center gap-2 px-3 py-1.5 rounded-md cursor-pointer transition-colors text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200 select-none"
                 >
                    <span className="opacity-80">{icon}</span>
                    <span className="text-sm font-medium flex-1">{label}</span>
                    
                    {/* Action Button inside the row but right aligned, replacing chevron */}
                    {onAction && actionIcon && (
                        <div
                            onClick={(e) => { e.stopPropagation(); onAction(); }}
                            className="p-1 rounded-md hover:bg-zinc-700 text-zinc-500 hover:text-zinc-200 transition-colors"
                            title="New Chat"
                        >
                            {actionIcon}
                        </div>
                    )}
                 </div>
            </div>
            {isOpen && (
                <div className="space-y-0.5 mt-0.5 pl-0">
                    {children}
                </div>
            )}
        </div>
    );
};

const NavItem: React.FC<{ 
  icon: React.ReactNode; 
  label: string; 
  active?: boolean; 
  onClick: () => void;
  compact?: boolean; 
}> = ({ icon, label, active, onClick, compact }) => (
  <div 
    onClick={onClick}
    className={`
      flex items-center gap-2 px-3 rounded-md cursor-pointer transition-colors
      ${compact ? 'py-1.5 text-sm' : 'py-1.5 text-sm font-medium'}
      ${active ? 'bg-zinc-800 text-zinc-100' : 'hover:bg-zinc-800/50 hover:text-zinc-200 text-zinc-400'}
    `}
  >
    <span className={`opacity-80 flex-shrink-0 ${compact ? 'text-zinc-500' : ''}`}>{icon}</span>
    <span className="truncate">{label}</span>
  </div>
);

// Enhanced PageItem with Drag & Drop
const PageItem: React.FC<{ 
  page: Page; 
  activePageId: string | null; 
  onNavigate: (id: string) => void; 
  onDuplicatePage: (page: Page) => void;
  onDeletePage: (page: Page) => void; 
  onUpdatePage: (page: Page) => void;
  onReorderPages: (draggedId: string, targetId: string) => void;
  onCreateSiblingPage: (refId: string) => void;
}> = ({ page, activePageId, onNavigate, onDuplicatePage, onDeletePage, onUpdatePage, onReorderPages, onCreateSiblingPage }) => {
    const active = activePageId === page.id;
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isRenaming, setIsRenaming] = useState(false);
    const [renameValue, setRenameValue] = useState(page.title);
    const menuRef = useRef<HTMLDivElement>(null);
    const renameInputRef = useRef<HTMLInputElement>(null);

    // Close menu on click outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setIsMenuOpen(false);
            }
        };
        if (isMenuOpen) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isMenuOpen]);

    useEffect(() => {
        if (isRenaming && renameInputRef.current) {
            renameInputRef.current.focus();
        }
    }, [isRenaming]);

    const handleRename = () => {
        if (renameValue.trim()) {
            onUpdatePage({ ...page, title: renameValue });
        } else {
            setRenameValue(page.title); // Revert if empty
        }
        setIsRenaming(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleRename();
        if (e.key === 'Escape') {
            setRenameValue(page.title);
            setIsRenaming(false);
        }
    };

    // Drag Handlers
    const handleDragStart = (e: React.DragEvent) => {
        e.dataTransfer.setData('text/plain', page.id);
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const draggedId = e.dataTransfer.getData('text/plain');
        if (draggedId !== page.id) {
            onReorderPages(draggedId, page.id);
        }
    };

    return (
        <div 
            draggable
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className={`group flex items-center gap-2 px-3 py-1 rounded-md cursor-pointer transition-colors relative ${active ? 'bg-zinc-800 text-zinc-100' : 'hover:bg-zinc-800/50 text-zinc-400 hover:text-zinc-300'}`}
            onClick={() => !isRenaming && onNavigate(page.id)}
        >
            <span className="text-sm opacity-80 select-none flex-shrink-0">{page.icon || '📄'}</span>
            
            {isRenaming ? (
                <input
                    ref={renameInputRef}
                    type="text"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onBlur={handleRename}
                    onKeyDown={handleKeyDown}
                    className="flex-1 bg-zinc-900 text-zinc-100 text-sm px-1 py-0.5 rounded outline-none border border-blue-500/50 min-w-0"
                    onClick={(e) => e.stopPropagation()}
                />
            ) : (
                <span className="text-sm truncate flex-1">{page.title}</span>
            )}

            {/* Context Menu Trigger (Only visible on hover) */}
            <div 
                className={`opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-zinc-700 text-zinc-500 hover:text-zinc-200 transition-opacity ${isMenuOpen ? 'opacity-100 bg-zinc-700 text-zinc-200' : ''}`}
                onClick={(e) => {
                    e.stopPropagation();
                    setIsMenuOpen(!isMenuOpen);
                }}
            >
                <MoreHorizontal size={14} />
            </div>

            {/* Dropdown Menu */}
            {isMenuOpen && (
                <div 
                    ref={menuRef}
                    className="absolute right-2 top-8 w-40 bg-[#252526] border border-zinc-700 rounded-lg shadow-xl z-50 overflow-hidden flex flex-col p-1 animate-in fade-in zoom-in-95 duration-100"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div onClick={() => { setIsRenaming(true); setIsMenuOpen(false); }} className="flex items-center gap-2 px-2 py-1.5 text-xs text-zinc-300 hover:bg-zinc-700 rounded cursor-pointer">
                        <PenLine size={12} /> Rename
                    </div>
                    <div onClick={() => { onDuplicatePage(page); setIsMenuOpen(false); }} className="flex items-center gap-2 px-2 py-1.5 text-xs text-zinc-300 hover:bg-zinc-700 rounded cursor-pointer">
                        <Copy size={12} /> Duplicate
                    </div>
                    <div onClick={() => { onCreateSiblingPage(page.id); setIsMenuOpen(false); }} className="flex items-center gap-2 px-2 py-1.5 text-xs text-zinc-300 hover:bg-zinc-700 rounded cursor-pointer">
                        <Plus size={12} /> New Page Below
                    </div>
                    <div className="h-px bg-zinc-700 my-1"></div>
                    <div onClick={() => { onDeletePage(page); setIsMenuOpen(false); }} className="flex items-center gap-2 px-2 py-1.5 text-xs text-red-400 hover:bg-zinc-700 rounded cursor-pointer">
                        <Trash size={12} /> Delete
                    </div>
                </div>
            )}
        </div>
    );
};

const ChatItem: React.FC<{ 
    session: ChatSession; 
    active: boolean; 
    onNavigate: (id: string) => void;
    onDeleteSession?: (id: string) => void;
}> = ({ session, active, onNavigate, onDeleteSession }) => {
    return (
        <div 
            className={`group flex items-center gap-2 px-3 py-1 rounded-md cursor-pointer transition-colors relative ${active ? 'bg-zinc-800 text-zinc-100' : 'hover:bg-zinc-800/50 text-zinc-400 hover:text-zinc-300'}`}
            onClick={() => onNavigate(session.id)}
        >
            <span className="text-xs opacity-80 select-none flex-shrink-0">💬</span>
            <span className="text-sm truncate flex-1">{session.title || 'Untitled Chat'}</span>
            
            {onDeleteSession && (
                <div 
                    onClick={(e) => { e.stopPropagation(); onDeleteSession(session.id); }}
                    className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-zinc-700 text-zinc-500 hover:text-zinc-200 transition-opacity"
                >
                    <XCircleIcon size={12} />
                </div>
            )}
        </div>
    )
}

// Simple X icon for chat deletion
const XCircleIcon = ({ size }: { size: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="15" y1="9" x2="9" y2="15"></line>
        <line x1="9" y1="9" x2="15" y2="15"></line>
    </svg>
)

export default Sidebar;
