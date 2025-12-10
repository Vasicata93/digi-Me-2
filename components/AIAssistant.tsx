
import React, { useState, useRef, useEffect } from 'react';
import { 
  X, PanelRightClose, PanelRightOpen, 
  Bot, GripVertical, CornerRightDown, Sparkles, MoreHorizontal,
  ChevronDown
} from 'lucide-react';
import { Page, AIState, SettingsState, Integration } from '../types';
import Dashboard from './Dashboard';
import LiveView from './LiveView';

interface AIAssistantProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  isDocked: boolean;
  setIsDocked: (docked: boolean) => void;
  activePage?: Page; // Made optional to handle Home state check
  aiState: AIState;
  settings: SettingsState;
  integrations: Integration[];
  userName: string;
  userAvatar?: string;
  pages: Page[];
  onNavigate: (id: string) => void;
  // Layout Props
  width: number;
  setWidth: (width: number) => void;
  onResizeStart: () => void;
  onResizeEnd: () => void;
}

const AIAssistant: React.FC<AIAssistantProps> = ({ 
    isOpen, setIsOpen, isDocked, setIsDocked, activePage, aiState, settings, integrations,
    userName, userAvatar, pages, onNavigate,
    width, setWidth, onResizeStart, onResizeEnd
}) => {
  // Mode: Chat vs Live
  const [mode, setMode] = useState<'chat' | 'live'>('chat');
  
  // Dimensions & Position (Floating Only)
  const [floatingHeight, setFloatingHeight] = useState(600); 
  const [position, setPosition] = useState({ x: window.innerWidth - 450, y: 80 });

  // Mobile Detection
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Resize Logic Refs
  const resizeRef = useRef<{ 
      isResizing: boolean, 
      direction: 'left' | 'corner', 
      startX: number, 
      startY: number, 
      startWidth: number, 
      startHeight: number 
  }>({ 
      isResizing: false, direction: 'corner', startX: 0, startY: 0, startWidth: 0, startHeight: 0 
  });

  // Drag Logic Refs (Moving the window)
  const dragRef = useRef<{ isDragging: boolean, startX: number, startY: number, initialX: number, initialY: number }>({ 
    isDragging: false, startX: 0, startY: 0, initialX: 0, initialY: 0 
  });
  
  // Local Chat State
  const [messages, setMessages] = useState<any[]>([]);

  // 1. VISIBILITY CHECK: Hide on Home (when no activePage)
  if (!activePage) {
      return null;
  }

  // --- Resize Handlers ---

  const startResize = (e: React.MouseEvent, direction: 'left' | 'corner') => {
      e.stopPropagation();
      resizeRef.current = {
          isResizing: true,
          direction,
          startX: e.clientX,
          startY: e.clientY,
          startWidth: width,
          startHeight: floatingHeight
      };
      
      // Notify parent to disable transitions
      onResizeStart();
      
      document.addEventListener('mousemove', handleResizeMove);
      document.addEventListener('mouseup', handleResizeEnd);
  };

  const handleResizeMove = (e: MouseEvent) => {
      if (!resizeRef.current.isResizing) return;
      
      const dx = e.clientX - resizeRef.current.startX;
      const dy = e.clientY - resizeRef.current.startY;

      if (resizeRef.current.direction === 'left') {
          // Docked Resize: Dragging left edge increases width (because it grows leftwards)
          // We assume right-docked, so moving mouse LEFT (negative dx) increases width
          const newWidth = Math.min(800, Math.max(300, resizeRef.current.startWidth - dx));
          setWidth(newWidth);
      } else {
          // Floating Resize: Dragging corner
          const newWidth = Math.max(300, resizeRef.current.startWidth + dx);
          const newHeight = Math.max(400, resizeRef.current.startHeight + dy);
          setWidth(newWidth);
          setFloatingHeight(newHeight);
      }
  };

  const handleResizeEnd = () => {
      resizeRef.current.isResizing = false;
      
      // Notify parent to re-enable transitions
      onResizeEnd();
      
      document.removeEventListener('mousemove', handleResizeMove);
      document.removeEventListener('mouseup', handleResizeEnd);
  };

  // --- Drag Logic (Floating Move) ---
  const handleDragStart = (e: React.MouseEvent) => {
    if (isDocked || isMobile) return;
    // Prevent drag if clicking close button or controls
    if ((e.target as HTMLElement).closest('button')) return;

    dragRef.current = {
      isDragging: true,
      startX: e.clientX,
      startY: e.clientY,
      initialX: position.x,
      initialY: position.y
    };
    document.addEventListener('mousemove', handleDragMove);
    document.addEventListener('mouseup', handleDragEnd);
  };

  const handleDragMove = (e: MouseEvent) => {
    if (!dragRef.current.isDragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    
    setPosition({ 
        x: Math.max(0, Math.min(window.innerWidth - width, dragRef.current.initialX + dx)),
        y: Math.max(0, Math.min(window.innerHeight - 100, dragRef.current.initialY + dy))
    });
  };

  const handleDragEnd = () => {
    dragRef.current.isDragging = false;
    document.removeEventListener('mousemove', handleDragMove);
    document.removeEventListener('mouseup', handleDragEnd);
  };

  // If closed, render Floating Trigger
  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 group flex items-center justify-center animate-in fade-in zoom-in duration-300"
      >
        {/* Monochrome Glow */}
        <div className="absolute inset-0 bg-white rounded-full blur opacity-10 group-hover:opacity-20 transition-opacity animate-pulse"></div>
        
        {/* Monochrome Button */}
        <div className="relative w-14 h-14 bg-black border border-zinc-700/50 rounded-full flex items-center justify-center text-white shadow-2xl hover:scale-105 transition-transform hover:bg-zinc-900 group-hover:border-zinc-500">
            <Bot size={24} strokeWidth={1.5} />
        </div>
      </button>
    );
  }

  // --- Layout Styles ---
  
  // Mobile: Bottom Sheet (Clean, No Header Frame)
  if (isMobile) {
      return (
        <div className="fixed inset-x-0 bottom-0 z-50 h-[45vh] bg-[#18181b] rounded-t-[32px] shadow-[0_-10px_40px_rgba(0,0,0,0.8)] border-t border-zinc-800 flex flex-col animate-in slide-in-from-bottom duration-300 overflow-hidden">
            
            {/* Minimalist Controls Row */}
            <div className="flex items-center justify-between px-5 pt-4 pb-2 shrink-0 z-20">
                {/* Left: Close/Collapse Button */}
                <button 
                    onClick={() => setIsOpen(false)} 
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-[#27272a] text-zinc-400 hover:text-white transition-colors shadow-sm"
                >
                    <ChevronDown size={20} />
                </button>

                {/* Right: Live Button */}
                <button
                    onClick={() => setMode(mode === 'chat' ? 'live' : 'chat')}
                    className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-full transition-colors shadow-sm ${mode === 'live' ? 'bg-red-500/20 text-red-400 border border-red-500/10' : 'bg-[#27272a] text-zinc-500 hover:text-zinc-300'}`}
                >
                    {mode === 'chat' ? 'LIVE' : 'STOP'}
                </button>
            </div>

            {/* Mobile Content */}
            <div className="flex-1 w-full min-h-0 relative -mt-2">
                 {mode === 'chat' ? (
                    <div className="h-full overflow-hidden">
                        <Dashboard 
                            userName={userName}
                            userAvatar={userAvatar}
                            recentPages={[]}
                            onNavigate={onNavigate}
                            aiState={aiState}
                            integrations={integrations}
                            chatSessionId="sidebar-assistant"
                            initialQuery={messages.length === 0 ? "How can I help with this page?" : undefined}
                            savedMessages={messages}
                            onSaveMessages={setMessages}
                            pages={pages}
                            onOpenLiveMode={() => setMode('live')}
                            isCompact={true}
                            activeInternalIds={[activePage.id]} 
                        />
                    </div>
                ) : (
                    <LiveView 
                        aiState={aiState}
                        settings={settings}
                        onBack={() => setMode('chat')}
                        layoutMode='split'
                    />
                )}
            </div>
        </div>
      );
  }

  // Desktop Styles
  const containerStyle: React.CSSProperties = isDocked 
    ? { 
        right: 0, 
        top: 0, 
        height: '100vh', 
        width: `${width}px`, 
        borderLeft: '1px solid rgba(255,255,255,0.08)', 
        borderRadius: 0 
      } 
    : { 
        left: position.x, 
        top: position.y, 
        height: `${floatingHeight}px`, 
        width: `${width}px`, 
        borderRadius: '16px', 
        border: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 20px 50px -12px rgba(0, 0, 0, 0.5)'
      };

  return (
    <div
      style={containerStyle}
      className={`
        fixed z-50 flex flex-col bg-[#18181b]/95 backdrop-blur-xl overflow-hidden transition-opacity duration-200 shadow-2xl
      `}
    >
      {/* Resizer Handle (Docked - Left Edge) */}
      {isDocked && (
          <div 
             onMouseDown={(e) => startResize(e, 'left')}
             className="absolute left-0 top-0 bottom-0 w-1 cursor-ew-resize hover:bg-blue-500/50 z-50 transition-colors" 
          />
      )}

      {/* Elegant Header Overlay - Transparent & Reorganized */}
      <div 
        onMouseDown={handleDragStart}
        className={`absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4 py-3 select-none shrink-0 ${!isDocked && 'cursor-grab active:cursor-grabbing'} pointer-events-none`}
      >
         {/* Transparent Background - Allows content to show through */}
         <div className="absolute inset-0 bg-transparent z-[-1]"></div>

        {/* Left: Close Button (Moved here) */}
        <div className="pointer-events-auto">
            <button 
             onClick={() => setIsOpen(false)}
             className="w-8 h-8 flex items-center justify-center rounded-full bg-black/20 hover:bg-red-500/10 text-zinc-400 hover:text-red-400 backdrop-blur-sm border border-white/5 transition-colors"
           >
             <X size={16} />
           </button>
        </div>
        
        {/* Right: Controls */}
        <div className="flex items-center gap-2 pointer-events-auto">
           <button
             onClick={() => setMode(mode === 'chat' ? 'live' : 'chat')}
             className={`
                px-2 py-1 text-[9px] font-bold uppercase tracking-wider rounded-md border transition-all duration-200 backdrop-blur-sm
                ${mode === 'live' 
                    ? 'bg-red-500/20 text-red-400 border-red-500/20' 
                    : 'bg-black/20 text-zinc-400 hover:text-zinc-200 border-white/5'
                }
             `}
           >
              {mode === 'chat' ? 'Live' : 'Active'}
           </button>

           <div className="h-3 w-px bg-white/10 mx-0.5"></div>

           <button 
             onClick={() => {
                if(!isDocked) {
                    // Reset if needed
                } else {
                    // When undocking, reset position
                    setPosition({ x: window.innerWidth - 450, y: 80 });
                    setWidth(400);
                    setFloatingHeight(600);
                }
                setIsDocked(!isDocked);
             }}
             className="w-7 h-7 flex items-center justify-center text-zinc-500 hover:text-zinc-200 rounded-md hover:bg-black/20 backdrop-blur-sm transition-colors"
             title={isDocked ? "Undock" : "Dock to right"}
           >
             {isDocked ? <PanelRightClose size={14} /> : <PanelRightOpen size={14} />}
           </button>
        </div>
      </div>

      {/* Content Area - Full Height behind header */}
      <div className="flex-1 w-full h-full relative pt-0 bg-[#18181b]">
          {mode === 'chat' ? (
              <Dashboard 
                  userName={userName}
                  userAvatar={userAvatar}
                  recentPages={[]}
                  onNavigate={onNavigate}
                  aiState={aiState}
                  integrations={integrations}
                  chatSessionId="sidebar-assistant" 
                  initialQuery={messages.length === 0 ? `How can I help with this page?` : undefined}
                  savedMessages={messages}
                  onSaveMessages={setMessages}
                  pages={pages}
                  onOpenLiveMode={() => setMode('live')}
                  isCompact={true}
                  activeInternalIds={[activePage.id]} 
              />
          ) : (
              <LiveView 
                  aiState={aiState}
                  settings={settings}
                  onBack={() => setMode('chat')}
                  layoutMode={isDocked ? 'split' : 'full'}
              />
          )}
      </div>

      {/* Resizer Handle (Floating - Bottom Right Corner) */}
      {!isDocked && (
          <div 
             onMouseDown={(e) => startResize(e, 'corner')}
             className="absolute right-0 bottom-0 w-6 h-6 cursor-nwse-resize z-50 flex items-center justify-center opacity-50 hover:opacity-100"
          >
             <svg width="6" height="6" viewBox="0 0 6 6" fill="none" className="mb-1 mr-1">
                 <path d="M6 6L0 6L6 0L6 6Z" fill="#52525b" />
             </svg>
          </div>
      )}
    </div>
  );
};

export default AIAssistant;
