import React, { useState, useEffect, useRef } from 'react';
import { Page, AIState, AIEngine, Integration, DynamicViewData, DynamicSection } from '../types';
import { 
  Calendar, Bot, Paperclip, Globe, ArrowUp, CheckSquare, Plus, AtSign, User,
  Sparkles, Mic, Activity, Layout, RefreshCw, MessageSquare, File, X, Zap,
  ChevronDown, Cpu, HardDrive, Network, Newspaper, GraduationCap, Video, Search as SearchIcon, Check, Settings, ChevronLeft,
  AlertCircle, AudioLines, Languages, XCircle, Pause, Play, MicOff, AlertTriangle,
  Camera, Image as ImageIcon, FileSpreadsheet, Brain, Headphones, Sliders, Monitor,
  Mail, Github, Database, Plug, BookOpen, ShoppingCart, Layers, Settings2, DollarSign, Hash,
  Server, Download, Menu, Square, Share2, Copy as CopyIcon, MoreHorizontal, Eye, EyeOff, LayoutTemplate, PenLine
} from 'lucide-react';
import { generateAIResponse, generateDynamicLayout } from '../services/geminiService';
import { voiceService } from '../services/voiceService';

// --- CUSTOM ICONS ---

const PremiumMenuIcon = ({ size = 24, className }: { size?: number, className?: string }) => (
    <svg 
        width={size} 
        height={size} 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        className={className}
    >
        <line x1="3" y1="6" x2="21" y2="6" />
        <line x1="3" y1="12" x2="15" y2="12" />
        <line x1="3" y1="18" x2="18" y2="18" />
    </svg>
);

// --- INTERFACES ---

interface ChatMessage {
    id: string;
    role: 'user' | 'assistant' | 'ai'; 
    content: string;
    isThinking?: boolean;
    dynamicData?: DynamicViewData;
    isDynamicViewOpen?: boolean;
    isGeneratingDynamic?: boolean;
}

interface DashboardProps {
  userName: string;
  userAvatar?: string;
  recentPages: Page[];
  onNavigate: (id: string) => void;
  aiState: AIState;
  onOpenMobileSidebar?: () => void;
  onOpenMobileMenu?: () => void;
  onOpenUserMenu?: () => void;
  // Chat Session Props
  onStartChat?: (initialQuery: string) => void;
  chatSessionId?: string;
  initialQuery?: string;
  savedMessages?: ChatMessage[];
  onSaveMessages?: (messages: ChatMessage[]) => void;
  // Navigation Props
  onBack?: () => void;
  // Integrations & Settings
  integrations?: Integration[];
  onOpenSettings?: () => void;
  pages?: Page[];
  onOpenLiveMode?: () => void;
  isCompact?: boolean; // New prop to force compact mode directly
  activeInternalIds?: string[]; // Prop to pass context for internal chat
}

// --- HELPER FUNCTIONS ---

const useSpeechRecognition = (onResult: (text: string) => void) => {
    const [isListening, setIsListening] = useState(false);
    
    const toggleListening = (lang: string = 'EN') => {
        if (isListening) {
            voiceService.stopListening();
            setIsListening(false);
        } else {
            // Re-init with just transcript handler for input box
            voiceService.init({
                onStatusChange: (s) => setIsListening(s === 'listening'),
                onTranscript: (text, isFinal) => {
                    if (isFinal) {
                        onResult(text);
                        // Optional: Stop after one sentence or keep going
                    }
                }
            }, { enabled: true, stability: 50, similarityBoost: 50, autoDetectLanguage: true, volume: 100 });
            voiceService.startListening(lang);
        }
    };

    // Cleanup
    useEffect(() => {
        return () => {
            if (isListening) voiceService.stopListening();
        };
    }, []);

    return { isListening, toggleListening };
};

// --- SMALL UI COMPONENTS ---

const MenuGridItem = ({ icon, label, onClick }: any) => (
    <button 
        onClick={onClick}
        className="flex flex-col items-center justify-center gap-2 p-3 rounded-xl bg-zinc-800/30 hover:bg-zinc-800 border border-zinc-700/30 hover:border-zinc-600 transition-all group"
    >
        <div className="group-hover:scale-110 transition-transform">{icon}</div>
        <span className="text-[10px] font-medium text-zinc-400 group-hover:text-zinc-200">{label}</span>
    </button>
);

const MenuListItem = ({ icon, label, sub, onClick }: any) => (
    <button 
        onClick={onClick}
        className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-zinc-800 group transition-colors text-left"
    >
        <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 group-hover:bg-zinc-700 group-hover:border-zinc-600 flex items-center justify-center text-zinc-400 group-hover:text-zinc-200 transition-colors">
            {icon}
        </div>
        <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-zinc-200 group-hover:text-white">{label}</div>
            <div className="text-[10px] text-zinc-500 truncate">{sub}</div>
        </div>
        <ChevronLeft size={14} className="rotate-180 text-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity" />
    </button>
);

const ModelOption = ({ icon, label, active, onClick }: any) => (
    <div 
        onClick={onClick}
        className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors ${active ? 'bg-blue-500/20 text-blue-400' : 'text-zinc-300 hover:bg-zinc-700'}`}
    >
        {icon}
        <span className="text-xs font-medium">{label}</span>
        {active && <Check size={12} className="ml-auto" />}
    </div>
);

const EventCard: React.FC<{ title: string, time: string, color: string }> = ({ title, time, color }) => (
    <div className="flex flex-col gap-1 p-0 md:p-4 md:bg-[#1f1f22] md:border md:border-zinc-800/60 rounded-2xl cursor-pointer hover:bg-[#27272a] transition-colors w-full">
        <div className="hidden md:block mb-2">
            <div className={`w-2 h-2 rounded-full ${color}`}></div>
        </div>

        <div className="md:hidden flex items-start gap-3 pl-2 pt-2">
             <div className={`w-1.5 h-1.5 rounded-full ${color} shrink-0 mt-1.5`}></div>
             <div className="flex flex-col">
                <div className="text-xs font-medium text-zinc-200 truncate leading-snug">{title}</div>
                <div className="text-[10px] text-zinc-500 mt-1">{time}</div>
             </div>
        </div>

        <div className="hidden md:block">
            <div className="flex items-center gap-2">
                <div className="text-sm font-medium text-zinc-100 truncate leading-snug">{title}</div>
            </div>
            <div className="text-xs text-zinc-500 mt-1">{time}</div>
        </div>
    </div>
);

const Lock = ({size}: {size:number}) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
);

// --- ENHANCED MARKDOWN RENDERER ---

const parseInlineMarkdown = (text: string) => {
    // Split by bold (**...**) and code (`...`)
    const parts = text.split(/(\*\*.*?\*\*|`[^`]+`)/g);
    return parts.map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={index} className="font-bold text-white">{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('`') && part.endsWith('`')) {
            return <code key={index} className="bg-zinc-800 px-1.5 py-0.5 rounded text-xs font-mono text-purple-300 border border-zinc-700">{part.slice(1, -1)}</code>;
        }
        return part;
    });
};

const EnhancedMarkdown: React.FC<{ content: string, mobileIcon?: React.ReactNode }> = ({ content, mobileIcon }) => {
    // Normalize and split by double newlines for blocks
    const blocks = content.replace(/\r\n/g, '\n').split(/\n\s*\n/);

    return (
        <div className="font-sans text-[15px] md:text-[16px] leading-relaxed text-zinc-300 space-y-5">
            {mobileIcon && (
                <div className="float-left mr-4 mt-1 mb-1 md:hidden">
                    {mobileIcon}
                </div>
            )}
            {blocks.map((block, i) => {
                const trimmed = block.trim();
                if (!trimmed) return null;

                // H1
                if (trimmed.startsWith('# ')) {
                    return <h1 key={i} className="text-2xl md:text-3xl font-bold text-center text-white mt-2 mb-6 leading-tight">{parseInlineMarkdown(trimmed.slice(2))}</h1>;
                }
                
                // H2
                if (trimmed.startsWith('## ')) {
                    return <h2 key={i} className="text-xl font-semibold text-blue-100 mt-6 mb-3 flex items-center gap-2">{parseInlineMarkdown(trimmed.slice(3))}</h2>;
                }

                // H3
                if (trimmed.startsWith('### ')) {
                    return <h3 key={i} className="text-lg font-medium text-purple-200 mt-4 mb-2">{parseInlineMarkdown(trimmed.slice(4))}</h3>;
                }

                // Lists
                if (trimmed.match(/^[-*]\s/) || trimmed.match(/^\d+\.\s/)) {
                    const lines = trimmed.split('\n');
                    const isOrdered = !!lines[0].match(/^\d+\.\s/);
                    const Wrapper = isOrdered ? 'ol' : 'ul';
                    
                    return (
                        <Wrapper key={i} className={`${isOrdered ? 'list-decimal' : 'list-disc'} pl-5 space-y-2 my-2 marker:text-zinc-500`}>
                            {lines.map((line, idx) => {
                                const content = line.replace(/^([-*]|\d+\.)\s+/, '');
                                return <li key={idx} className="pl-1">{parseInlineMarkdown(content)}</li>;
                            })}
                        </Wrapper>
                    );
                }

                // Code
                if (trimmed.startsWith('```')) {
                     const codeContent = trimmed.replace(/^```[a-z]*\n?|```$/g, '');
                     return (
                         <div key={i} className="bg-[#101012] border border-zinc-800 rounded-lg p-4 overflow-x-auto my-4">
                             <pre className="text-sm font-mono text-zinc-300">
                                 <code>{codeContent}</code>
                             </pre>
                         </div>
                     );
                }

                // Blockquote
                 if (trimmed.startsWith('> ')) {
                     return (
                         <blockquote key={i} className="border-l-4 border-blue-500/50 pl-4 py-1 my-4 text-zinc-400 italic bg-blue-500/5 rounded-r-lg">
                             {parseInlineMarkdown(trimmed.replace(/^>\s+/, ''))}
                         </blockquote>
                     );
                }

                // Standard Paragraph
                return <p key={i} className="mb-2">{parseInlineMarkdown(trimmed)}</p>;
            })}
        </div>
    );
};

// --- DYNAMIC VIEW COMPONENT ---

const DynamicViewRenderer: React.FC<{ data: DynamicViewData }> = ({ data }) => {
    const [activeTabs, setActiveTabs] = useState<Record<number, string>>({});

    const renderSection = (section: DynamicSection, index: number) => {
        switch (section.type) {
            case 'section_title':
                return <h3 key={index} className="text-lg font-bold text-white mt-4 mb-2">{section.text}</h3>;
            
            case 'paragraph':
                return <p key={index} className="text-sm text-zinc-300 mb-3 leading-relaxed">{section.text}</p>;

            case 'card_list':
                return (
                    <div key={index} className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                        {section.items?.map((item, i) => (
                            <div key={i} className="bg-zinc-800/50 border border-zinc-700 p-3 rounded-lg hover:bg-zinc-800 transition-colors">
                                <div className="font-semibold text-zinc-200 text-sm mb-1">{item.title}</div>
                                <div className="text-xs text-zinc-400">{item.description}</div>
                            </div>
                        ))}
                    </div>
                );

            case 'tabs':
                const tabs = section.tabs || {};
                const tabNames = Object.keys(tabs);
                if (tabNames.length === 0) return null;
                const activeTab = activeTabs[index] || tabNames[0];

                return (
                    <div key={index} className="mb-4 bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
                        <div className="flex border-b border-zinc-800 bg-zinc-800/30">
                            {tabNames.map(name => (
                                <button
                                    key={name}
                                    onClick={() => setActiveTabs(prev => ({...prev, [index]: name}))}
                                    className={`px-4 py-2 text-xs font-medium transition-colors ${activeTab === name ? 'bg-zinc-800 text-white border-b-2 border-blue-500' : 'text-zinc-500 hover:text-zinc-300'}`}
                                >
                                    {name}
                                </button>
                            ))}
                        </div>
                        <div className="p-4">
                            {tabs[activeTab] && (
                                <p className="text-sm text-zinc-300">{tabs[activeTab].text}</p>
                            )}
                        </div>
                    </div>
                );

            case 'gallery':
                 return (
                    <div key={index} className="flex gap-3 overflow-x-auto pb-4 mb-4 scrollbar-thin scrollbar-thumb-zinc-700">
                        {section.images?.map((img, i) => (
                            <div key={i} className="flex-shrink-0 w-48 group">
                                <div className="aspect-video bg-zinc-800 rounded-lg overflow-hidden mb-2">
                                    <img src={img.url} alt={img.caption} className="w-full h-full object-cover" />
                                </div>
                                <div className="text-xs text-zinc-500 truncate">{img.caption}</div>
                            </div>
                        ))}
                    </div>
                 );

            default:
                return null;
        }
    };

    return (
        <div className="w-full bg-[#18181b] border border-zinc-800 rounded-xl p-6 shadow-xl animate-in fade-in zoom-in-95 duration-300 mt-4">
            <div className="flex items-center gap-2 mb-6 border-b border-zinc-800 pb-4">
                <LayoutTemplate size={20} className="text-blue-400" />
                <h2 className="text-xl font-bold text-white">{data.title}</h2>
            </div>
            <div className="space-y-2">
                {data.sections.map((section, idx) => renderSection(section, idx))}
            </div>
        </div>
    );
};

// --- INPUT COMPONENTS ---

const DesktopInputBox = ({ 
    inputValue, 
    setInputValue, 
    handleAskAI, 
    textareaRef, 
    allowEdits, 
    setAllowEdits,
    compact,
    // Functionality
    onAttach,
    attachments,
    onRemoveAttachment,
    hasContext,
    toggleContext,
    // New Props
    selectedModel,
    onSelectModel,
    activeSources,
    onToggleSource,
    activeInternalIds,
    onToggleInternalId,
    aiState,
    onOpenLiveMode,
    // Callback for extended capabilities
    onCapabilitySelect,
    // Positioning
    menuPosition = 'top',
    integrations,
    onOpenSettings,
    pages
}: any) => {
    
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [activeMenu, setActiveMenu] = useState<'plus' | 'search' | 'model' | null>(null);
    
    const modelMenuRef = useRef<HTMLDivElement>(null);
    const searchMenuRef = useRef<HTMLDivElement>(null);
    const plusMenuRef = useRef<HTMLDivElement>(null);

    // Thinking Mode State for UI
    const [thinkingEnabled, setThinkingEnabled] = useState(false);
    const [thinkingBudget, setThinkingBudget] = useState(4000);

    // Deep Research State
    const [deepResearchMode, setDeepResearchMode] = useState<'standard' | 'advanced'>('standard');
    const [reportPages, setReportPages] = useState(2);
    const [showDeepResearchSettings, setShowDeepResearchSettings] = useState(false);
    
    // Language Detection State
    const [manualLang, setManualLang] = useState('RO');

    const hasContent = inputValue.trim().length > 0 || attachments.length > 0;

    // Dictation Hook - Smart Appending
    const { isListening, toggleListening } = useSpeechRecognition((text) => {
        setInputValue((prev: string) => {
            const spacer = prev.length > 0 && !prev.endsWith(' ') ? ' ' : '';
            return prev + spacer + text;
        });
    });

    const toggleLanguage = (e: React.MouseEvent) => {
        e.stopPropagation();
        const langs = ['RO', 'EN', 'DE'];
        const currentIdx = langs.indexOf(manualLang);
        const nextLang = langs[(currentIdx + 1) % langs.length];
        setManualLang(nextLang);
    };

    // Close menus on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (activeMenu === 'model' && modelMenuRef.current && !modelMenuRef.current.contains(event.target as Node)) {
                setActiveMenu(null);
            }
            if (activeMenu === 'search' && searchMenuRef.current && !searchMenuRef.current.contains(event.target as Node)) {
                setActiveMenu(null);
            }
            if (activeMenu === 'plus' && plusMenuRef.current && !plusMenuRef.current.contains(event.target as Node)) {
                setActiveMenu(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [activeMenu]);

    const toggleMenu = (menu: 'plus' | 'search' | 'model') => {
        setActiveMenu(prev => prev === menu ? null : menu);
    };

    const getModelIcon = () => {
        switch(selectedModel) {
            case 'Gemini': return <Cpu size={14} />;
            case 'Ollama': return <HardDrive size={14} />;
            case 'LM_STUDIO': return <Server size={14} />;
            case 'OpenRouter': return <Network size={14} />;
            default: 
                // Check local library
                if (aiState?.localModels?.find((m: any) => m.id === selectedModel)) return <Download size={14} />;
                return <Sparkles size={14} />;
        }
    };

    const getIntegrationIcon = (name: string) => {
        switch(name) {
            case 'Calendar': return <Calendar size={14} />;
            case 'Mail': return <Mail size={14} />;
            case 'Github': return <Github size={14} />;
            case 'MessageSquare': return <MessageSquare size={14} />;
            case 'Database': return <Database size={14} />;
            default: return <Plug size={14} />;
        }
    };

    const triggerCapability = (capability: string) => {
        let extraContext = '';
        
        if (capability === 'Deep Research' && deepResearchMode === 'advanced') {
            extraContext = `[Mode: Advanced Deep Research] [Output Target: ${reportPages} A4 Pages] [Strategy: Multi-agent recursive breakdown]`;
        }

        if(onCapabilitySelect) onCapabilitySelect(capability, thinkingEnabled ? thinkingBudget : 0, extraContext);
        setActiveMenu(null);
        setShowDeepResearchSettings(false);
    }

    // Dynamic Positioning Classes - UPDATED for better anchoring and flow
    const getPopupClass = (marginBottom: number = 2) => 
        menuPosition === 'top' 
            ? `bottom-full mb-${marginBottom} origin-bottom-left` 
            : `top-full mt-${marginBottom} origin-top-left`;
            
    const animClass = menuPosition === 'top' ? 'animate-in fade-in zoom-in-95 slide-in-from-bottom-2 duration-200' : 'animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-200';

    const connectedIntegrations = integrations?.filter((i: Integration) => i.isConnected) || [];

    // --- Render Source Toggle Component ---
    const SourceToggle: React.FC<{ id: string, label: string, icon: React.ReactNode }> = ({ id, label, icon }) => {
        const active = activeSources.includes(id);
        return (
            <button 
                onClick={(e) => { e.stopPropagation(); onToggleSource(id); }}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all border ${
                    active 
                    ? 'bg-blue-500/20 text-blue-400 border-blue-500/50' 
                    : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:bg-zinc-700 hover:text-zinc-200'
                }`}
            >
                {icon}
                <span>{label}</span>
                {active && <Check size={12} className="ml-auto" />}
            </button>
        );
    };
    
    const InternalSourceToggle: React.FC<{ id: string, label: string, icon: React.ReactNode }> = ({ id, label, icon }) => {
        const active = activeInternalIds.includes(id);
        return (
             <button 
                onClick={(e) => { e.stopPropagation(); onToggleInternalId(id); }}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all border w-full text-left ${
                    active 
                    ? 'bg-purple-500/20 text-purple-400 border-purple-500/50' 
                    : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:bg-zinc-700 hover:text-zinc-200'
                }`}
            >
                {icon}
                <span className="truncate flex-1">{label}</span>
                {active && <Check size={12} className="ml-0" />}
            </button>
        )
    };

    // --- Render Menu Logic (Reusable) ---
    const renderPlusMenu = () => (
         <div className={`absolute ${getPopupClass(3)} left-0 w-[340px] max-w-[90vw] max-h-[65vh] overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-700 bg-[#1f1f22]/95 backdrop-blur-xl border border-zinc-700 rounded-2xl shadow-2xl z-50 ${animClass}`}>
            {/* Top Row: Media */}
            <div className="p-3 grid grid-cols-3 gap-2 border-b border-zinc-800">
                <MenuGridItem 
                    icon={<File size={20} className="text-blue-400"/>} 
                    label="Files" 
                    onClick={() => { fileInputRef.current?.click(); setActiveMenu(null); }} 
                />
                <MenuGridItem 
                    icon={<ImageIcon size={20} className="text-purple-400"/>} 
                    label="Photos" 
                    onClick={() => { 
                        if(fileInputRef.current) {
                            fileInputRef.current.accept = "image/*";
                            fileInputRef.current.click();
                        }
                        setActiveMenu(null); 
                    }} 
                />
                <MenuGridItem 
                    icon={<Camera size={20} className="text-green-400"/>} 
                    label="Camera" 
                    onClick={() => {
                            if(fileInputRef.current) {
                            fileInputRef.current.accept = "image/*";
                            fileInputRef.current.setAttribute("capture", "environment");
                            fileInputRef.current.click();
                        }
                        setActiveMenu(null);
                    }} 
                />
            </div>

            {/* Middle List: Capabilities */}
            <div className="p-2 space-y-1">
                
                {/* Deep Research Item with Config */}
                <div className="relative">
                    <div className="flex items-center gap-1 group">
                         <MenuListItem 
                            icon={<Globe size={16}/>} 
                            label="Deep Research" 
                            sub={deepResearchMode === 'advanced' ? `Advanced • ${reportPages} Pages` : "Web search & synthesis"} 
                            onClick={() => triggerCapability("Deep Research")} 
                        />
                        <button 
                            onClick={(e) => { e.stopPropagation(); setShowDeepResearchSettings(!showDeepResearchSettings); }}
                            className={`p-2 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-zinc-200 transition-colors ${showDeepResearchSettings ? 'bg-zinc-800 text-zinc-200' : ''}`}
                        >
                            <Settings2 size={16} />
                        </button>
                    </div>

                    {/* Deep Research Advanced Settings Panel */}
                    {showDeepResearchSettings && (
                        <div className="mx-2 mb-2 p-3 bg-zinc-900/80 border border-zinc-700/50 rounded-lg animate-in slide-in-from-top-2">
                             <div className="flex items-center justify-between mb-3">
                                 <span className="text-xs font-medium text-zinc-400">Mode</span>
                                 <div className="flex bg-zinc-800 rounded p-0.5">
                                     <button 
                                        onClick={() => setDeepResearchMode('standard')}
                                        className={`px-2 py-1 text-[10px] rounded transition-all ${deepResearchMode === 'standard' ? 'bg-zinc-600 text-white' : 'text-zinc-400 hover:text-zinc-300'}`}
                                     >
                                         Standard
                                     </button>
                                     <button 
                                        onClick={() => setDeepResearchMode('advanced')}
                                        className={`px-2 py-1 text-[10px] rounded transition-all ${deepResearchMode === 'advanced' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-zinc-300'}`}
                                     >
                                         Advanced
                                     </button>
                                 </div>
                             </div>

                             {deepResearchMode === 'advanced' && (
                                 <div className="space-y-2">
                                     <div className="flex justify-between text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">
                                        <span>Report Length</span>
                                        <span>{reportPages} Pages (A4)</span>
                                    </div>
                                    <input 
                                        type="range" 
                                        min="1" 
                                        max="10" 
                                        step="1"
                                        value={reportPages}
                                        onChange={(e) => setReportPages(parseInt(e.target.value))}
                                        className="w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                                    />
                                    <p className="text-[10px] text-zinc-500 mt-1 italic">
                                        Uses multi-agent recursive breakdown.
                                    </p>
                                 </div>
                             )}
                        </div>
                    )}
                </div>

                <MenuListItem 
                    icon={<Layers size={16}/>} 
                    label="Build Page" 
                    sub="Slides, Web, Code, PDF" 
                    onClick={() => triggerCapability("Build Page")} 
                />
                
                <MenuListItem 
                    icon={<BookOpen size={16}/>} 
                    label="Learn" 
                    sub="Tutor & detailed explanations" 
                    onClick={() => triggerCapability("Learn")} 
                />

                <MenuListItem 
                    icon={<ShoppingCart size={16}/>} 
                    label="Shopping Research" 
                    sub="Product analysis & comparison" 
                    onClick={() => triggerCapability("Shopping Research")} 
                />
            </div>
            
            {/* Bottom Row: Thinking Mode */}
            <div className="p-3 bg-zinc-900/50 border-t border-zinc-800">
                <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                        <Brain size={16} className={thinkingEnabled ? "text-pink-400" : "text-zinc-500"} />
                        <span className="text-sm font-medium text-zinc-200">Thinking Mode</span>
                    </div>
                    <button 
                        onClick={() => setThinkingEnabled(!thinkingEnabled)}
                        className={`w-9 h-5 rounded-full relative transition-colors ${thinkingEnabled ? 'bg-pink-600' : 'bg-zinc-700'}`}
                    >
                        <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${thinkingEnabled ? 'left-[18px]' : 'left-0.5'}`}></div>
                    </button>
                </div>
                {thinkingEnabled && (
                    <div className="space-y-2 pt-1 animate-in fade-in slide-in-from-top-1">
                        <div className="flex justify-between text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">
                            <span>Depth</span>
                            <span>{thinkingBudget} Tokens</span>
                        </div>
                        <input 
                            type="range" 
                            min="1000" 
                            max="32000" 
                            step="1000"
                            value={thinkingBudget}
                            onChange={(e) => setThinkingBudget(parseInt(e.target.value))}
                            className="w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
                        />
                    </div>
                )}
            </div>
        </div>
    );
    
    // --- Render Search / Source Menu ---
    const renderSearchMenu = () => (
         <div className={`absolute ${getPopupClass(2)} left-0 w-[300px] max-w-[90vw] max-h-[60vh] overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-700 bg-[#252526]/95 backdrop-blur-xl border border-zinc-700 rounded-xl shadow-2xl z-50 ${animClass}`}>
            <div className="p-3 flex flex-col gap-3">
                
                {/* 1. Public Sources Grid */}
                <div>
                    <div className="px-1 py-1 text-[10px] font-semibold text-zinc-500 uppercase mb-2">Public Sources</div>
                    <div className="grid grid-cols-2 gap-2">
                        <SourceToggle id="Web" label="Web" icon={<Globe size={14}/>} />
                        <SourceToggle id="Academic" label="Academic" icon={<GraduationCap size={14}/>} />
                        <SourceToggle id="Finance" label="Finance" icon={<DollarSign size={14}/>} />
                        <SourceToggle id="Social" label="Social" icon={<Hash size={14}/>} />
                        <SourceToggle id="Video" label="Video" icon={<Video size={14}/>} />
                    </div>
                </div>
                
                <div className="h-px bg-zinc-700/50"></div>

                {/* 2. Internal Knowledge (Notion Style) */}
                <div>
                     <div className="px-1 py-1 text-[10px] font-semibold text-zinc-500 uppercase mb-2">Internal Knowledge</div>
                     <div className="space-y-2">
                        <InternalSourceToggle id="my-profile" label="My Profile" icon={<User size={14}/>} />
                        <InternalSourceToggle id="all-pages" label="All Pages (Workspace)" icon={<Layout size={14}/>} />
                        
                        {/* Page List Picker - Simplified */}
                        <div className="pt-1">
                             <div className="text-[10px] text-zinc-600 font-medium mb-1 px-1">Specific Pages</div>
                             <div className="space-y-1 max-h-[120px] overflow-y-auto">
                                 {pages && pages.length > 0 ? (
                                     pages.filter((p: Page) => !p.deletedAt).slice(0, 10).map((page: Page) => (
                                         <InternalSourceToggle 
                                            key={page.id} 
                                            id={page.id} 
                                            label={page.title || 'Untitled'} 
                                            icon={<span>{page.icon || '📄'}</span>} 
                                         />
                                     ))
                                 ) : (
                                     <div className="text-[10px] text-zinc-500 px-2 italic">No pages found</div>
                                 )}
                             </div>
                        </div>
                     </div>
                </div>

                <div className="h-px bg-zinc-700/50"></div>

                {/* 3. Connectors (Existing) */}
                <div>
                    <div className="px-1 py-1 text-[10px] font-semibold text-zinc-500 uppercase mb-1">Connectors</div>
                    <div className="space-y-1">
                        {connectedIntegrations.length > 0 ? (
                            connectedIntegrations.map((integration: Integration) => (
                                <div key={integration.id} className="flex items-center gap-2 px-2 py-1.5 rounded text-zinc-300 opacity-80 cursor-default">
                                    <span className="text-blue-400">{getIntegrationIcon(integration.icon)}</span>
                                    <span className="text-xs font-medium">{integration.name}</span>
                                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full ml-auto"></div>
                                </div>
                            ))
                        ) : (
                            <div className="px-2 py-1 text-[10px] text-zinc-500 italic">No active connectors</div>
                        )}
                        <button onClick={() => { setActiveMenu(null); if (onOpenSettings) onOpenSettings(); }} className="w-full flex items-center gap-2 px-2 py-2 mt-2 rounded-lg hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors text-left border border-zinc-700/50 hover:border-zinc-600">
                            <Settings size={12} />
                            <span className="text-[11px] font-medium">Manage Connectors</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
    
    // --- COMPACT MODE (Chat Interaction) ---
     if (compact) {
        return (
            <div className={`
                w-full bg-[#1f1f22]/95 backdrop-blur-xl border border-zinc-700 shadow-lg flex flex-col transition-all z-10 relative
                rounded-[20px] p-2
            `}>
                
                {/* Attachments Preview */}
                {attachments.length > 0 && (
                     <div className="flex gap-2 overflow-x-auto px-2 py-1 border-b border-zinc-800 mb-0.5">
                         {attachments.map((file: File, idx: number) => (
                             <div key={idx} className="bg-zinc-800 rounded px-2 py-0.5 text-[10px] text-zinc-300 flex items-center gap-1">
                                 <File size={10}/>
                                 <span className="truncate max-w-[60px]">{file.name}</span>
                             </div>
                         ))}
                     </div>
                 )}
            
                {/* Ultra Thin Row Layout */}
                <div className="flex items-center gap-2 px-1">
                    
                    {/* Left Action Group - Compact */}
                    <div className="flex items-center gap-1">
                         <button 
                            onClick={() => toggleMenu('plus')}
                            className={`w-7 h-7 flex items-center justify-center rounded-full transition-colors ${activeMenu === 'plus' ? 'text-white rotate-45' : 'text-zinc-400 hover:text-zinc-200'}`}
                        >
                            <Plus size={16} />
                        </button>
                        <input type="file" ref={fileInputRef} className="hidden" multiple onChange={onAttach} />

                        <button 
                            onClick={() => toggleMenu('search')}
                            className={`w-7 h-7 flex items-center justify-center rounded-full transition-colors ${activeSources.length > 0 ? 'text-green-400' : 'text-zinc-400 hover:text-zinc-200'}`}
                        >
                            <Globe size={14} />
                        </button>

                        <button 
                            onClick={() => toggleMenu('model')}
                            className={`w-7 h-7 flex items-center justify-center rounded-full transition-colors ${selectedModel !== 'Auto' ? 'text-blue-400' : 'text-zinc-400 hover:text-zinc-200'}`}
                        >
                            {getModelIcon()}
                        </button>
                    </div>

                    {/* Text Input Area - Ultra Slim */}
                    <div className="flex-1 min-w-0">
                        <textarea 
                            ref={textareaRef}
                            className="w-full bg-transparent text-zinc-100 placeholder-zinc-500/70 outline-none resize-none leading-relaxed text-[14px] min-h-[20px] py-2"
                            placeholder="" 
                            rows={1}
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                        />
                    </div>
                    
                    {/* Right Action Group - Compact */}
                    <div className="flex items-center gap-1">
                         
                         {/* Persistent Microphone with Attached Language Toggle */}
                        <div className={`flex items-center rounded-full pl-2 pr-1 py-0.5 gap-0 mr-1 transition-colors`}>
                            <button 
                                onClick={toggleLanguage}
                                className="text-[9px] font-bold text-zinc-400 hover:text-zinc-200 uppercase tracking-wider min-w-[14px]"
                            >
                                {manualLang}
                            </button>
                            <div className="w-px h-3 bg-zinc-700/50"></div>
                            <button
                                onClick={() => toggleListening(manualLang)}
                                className={`w-6 h-6 flex items-center justify-center rounded-full transition-colors ${isListening ? 'text-red-500 animate-pulse' : 'text-zinc-400 hover:text-zinc-200'}`}
                            >
                                <Mic size={12} />
                            </button>
                        </div>
                        
                        {/* Dynamic Button: Send OR Live */}
                        {hasContent ? (
                            <button 
                                onClick={() => handleAskAI(thinkingEnabled ? thinkingBudget : 0)}
                                className={`flex items-center justify-center rounded-full shadow-lg bg-white text-black w-7 h-7`}
                            >
                                <ArrowUp size={14} strokeWidth={2.5} />
                            </button>
                        ) : (
                            <button
                                onClick={onOpenLiveMode}
                                className="w-7 h-7 flex items-center justify-center rounded-full transition-colors text-zinc-400 hover:text-zinc-200"
                            >
                                <AudioLines size={14} />
                            </button>
                        )}
                    </div>
                </div>

                {/* Render Mobile Sheets (if Open) */}
                {activeMenu === 'plus' && renderPlusMenu()}
                {activeMenu === 'search' && renderSearchMenu()}
                {activeMenu === 'model' && (
                     <div className="fixed inset-0 z-[200] flex flex-col justify-end md:absolute md:inset-auto md:bottom-full md:left-0 md:mb-2 md:w-[200px]">
                        {/* Compact model menu is handled differently on desktop vs mobile overlay. 
                            Since this component is shared, we should use getPopupClass logic or similar. 
                            For simplicity here, reusing mobile overlay style for compact mode which is mostly mobile chat. 
                        */}
                         <div className="absolute inset-0 bg-black/60 backdrop-blur-sm md:hidden" onClick={() => setActiveMenu(null)} />
                         <div className="relative w-full bg-[#1f1f22] border-t border-white/10 rounded-t-[24px] p-5 pb-48 animate-in slide-in-from-bottom duration-300 md:rounded-xl md:border md:pb-2">
                             <div className="space-y-1">
                                <ModelOption icon={<Sparkles size={14}/>} label="Auto Detect" active={selectedModel === 'Auto'} onClick={() => { onSelectModel('Auto'); setActiveMenu(null); }} />
                                <ModelOption icon={<Cpu size={14}/>} label="Gemini 2.0" active={selectedModel === 'Gemini'} onClick={() => { onSelectModel('Gemini'); setActiveMenu(null); }} />
                                {aiState?.localModels?.map((m: any) => (
                                     <ModelOption key={m.id} icon={<HardDrive size={14}/>} label={m.name} active={selectedModel === m.id} onClick={() => { onSelectModel(m.id); setActiveMenu(null); }} />
                                ))}
                             </div>
                         </div>
                     </div>
                )}
            </div>
        );
    }

    return (
        <div className={`relative bg-[#202022] border border-zinc-700 rounded-[24px] shadow-2xl transition-all focus-within:border-zinc-500 focus-within:ring-1 focus-within:ring-zinc-500/20 p-5`}>
             {/* Attachments */}
             {attachments.length > 0 && (
                 <div className="flex gap-2 overflow-x-auto pb-2 px-1 mb-2">
                     {attachments.map((file: File, idx: number) => (
                         <div key={idx} className="bg-zinc-800 border border-zinc-700 rounded px-2 py-1.5 text-xs text-zinc-300 flex items-center gap-1">
                             <File size={12}/>
                             <span className="truncate max-w-[100px]">{file.name}</span>
                             <button onClick={() => onRemoveAttachment && onRemoveAttachment(idx)} className="p-0.5 hover:bg-zinc-700 rounded-full text-zinc-500 hover:text-zinc-300">
                                <X size={12} />
                            </button>
                         </div>
                     ))}
                 </div>
             )}
            
            {/* Edit Mode Toggle - Left aligned */}
            {(!inputValue && !isListening) && (
                <button
                    onClick={() => setAllowEdits(!allowEdits)}
                    className={`
                        absolute top-[16px] left-[16px] z-20 p-2 rounded-lg flex items-center justify-center transition-colors
                        ${allowEdits ? 'text-purple-400' : 'text-zinc-400 hover:text-zinc-200'}
                    `}
                    title={allowEdits ? "Edit Mode" : "View Mode"}
                >
                    {allowEdits ? <PenLine size={16} /> : <Lock size={16} />}
                </button>
            )}

            {/* Text Area */}
             <textarea 
                ref={textareaRef}
                className={`w-full bg-transparent text-zinc-100 placeholder-zinc-500 outline-none resize-none leading-relaxed text-[16px] min-h-[42px] ${(!inputValue && !isListening) ? 'pl-14' : ''}`}
                placeholder={isListening ? "Listening..." : "Ask anything..."}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                rows={1}
             />

             {/* Bottom Controls Row */}
             <div className="flex items-center justify-between mt-3 pt-2 border-t border-zinc-800/50">
                 
                 {/* Left Controls */}
                 <div className="flex items-center gap-2">
                     <button 
                        onClick={() => toggleMenu('plus')}
                        className="p-2 rounded-full text-zinc-400 hover:text-zinc-200 transition-colors"
                    >
                        <Plus size={18} />
                     </button>
                     <input type="file" ref={fileInputRef} className="hidden" multiple onChange={onAttach} />
                     
                     <div className="relative">
                         <button 
                            onClick={() => toggleMenu('search')}
                            className={`p-2 rounded-full transition-colors ${activeSources.length > 0 ? 'text-emerald-400' : 'text-zinc-400 hover:text-zinc-200'}`}
                        >
                            <Globe size={18} />
                        </button>
                     </div>

                     <div className="relative">
                         <button 
                            onClick={() => toggleMenu('model')}
                            className={`flex items-center gap-1 px-2 py-1.5 rounded-lg transition-colors ${selectedModel !== 'Auto' ? 'text-blue-400' : 'text-zinc-400 hover:text-zinc-200'}`}
                        >
                            {getModelIcon()}
                            <span className="text-xs font-medium">{selectedModel === 'Auto' ? 'Auto' : selectedModel}</span>
                        </button>
                     </div>
                 </div>

                 {/* Right Controls */}
                 <div className="flex items-center gap-2">
                     {/* Persistent Microphone with Attached Language Toggle */}
                     <div className={`flex items-center rounded-full pl-3 pr-1 py-1 gap-0.5 transition-colors`}>
                         <button 
                            onClick={toggleLanguage}
                            className="text-[10px] font-bold text-zinc-400 hover:text-zinc-200 uppercase tracking-wider min-w-[16px]"
                            title="Switch Language"
                         >
                             {manualLang}
                         </button>
                         <div className="w-px h-4 bg-zinc-700/50"></div>
                         <button 
                            onClick={() => toggleListening(manualLang)}
                            className={`relative p-1.5 rounded-full transition-colors ${isListening ? 'text-red-500 animate-pulse' : 'text-zinc-400 hover:text-zinc-200'}`}
                         >
                             <Mic size={18} />
                         </button>
                     </div>

                     {/* Send Button replaces Live when content exists */}
                     {hasContent ? (
                         <button 
                            onClick={() => handleAskAI(thinkingEnabled ? thinkingBudget : 0)}
                            className={`p-2 rounded-full transition-colors bg-white text-black hover:bg-zinc-200`}
                        >
                            <ArrowUp size={18} strokeWidth={2.5} />
                        </button>
                     ) : (
                         <button 
                            onClick={onOpenLiveMode}
                            className="p-2 rounded-full text-zinc-400 hover:text-zinc-200 transition-colors"
                        >
                            <AudioLines size={18} />
                        </button>
                     )}
                 </div>
             </div>
             
             {/* Render Menus */}
             {activeMenu === 'plus' && renderPlusMenu()}
             {activeMenu === 'search' && renderSearchMenu()}
             {activeMenu === 'model' && (
                <div ref={modelMenuRef} className={`absolute ${getPopupClass(2)} left-0 w-[320px] max-w-[90vw] max-h-[60vh] overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-700 bg-[#252526]/95 backdrop-blur-xl border border-zinc-700 rounded-xl shadow-2xl z-50 ${animClass}`}>
                    <div className="p-2">
                        {/* Cloud Section */}
                        <div className="px-2 py-1.5 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Cloud Models</div>
                        
                        {/* Auto */}
                        <button onClick={() => { onSelectModel('Auto'); setActiveMenu(null); }} className={`w-full flex items-center gap-3 p-2 rounded-lg transition-colors text-left group ${selectedModel === 'Auto' ? 'bg-zinc-800' : 'hover:bg-zinc-800/50'}`}>
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${selectedModel === 'Auto' ? 'bg-blue-500/20 border-blue-500/30 text-blue-400' : 'bg-zinc-800 border-zinc-700 text-zinc-400'}`}>
                                <Sparkles size={16} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className={`text-sm font-medium ${selectedModel === 'Auto' ? 'text-blue-100' : 'text-zinc-300'}`}>Auto Detect</div>
                                <div className="text-[11px] text-zinc-500 truncate">Best model for the task</div>
                            </div>
                            {selectedModel === 'Auto' && <Check size={14} className="text-blue-400"/>}
                        </button>

                        {/* Gemini */}
                        <button onClick={() => { onSelectModel('Gemini'); setActiveMenu(null); }} className={`w-full flex items-center gap-3 p-2 rounded-lg transition-colors text-left group ${selectedModel === 'Gemini' ? 'bg-zinc-800' : 'hover:bg-zinc-800/50'}`}>
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${selectedModel === 'Gemini' ? 'bg-blue-500/20 border-blue-500/30 text-blue-400' : 'bg-zinc-800 border-zinc-700 text-zinc-400'}`}>
                                <Cpu size={16} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className={`text-sm font-medium ${selectedModel === 'Gemini' ? 'text-blue-100' : 'text-zinc-300'}`}>Gemini 2.0</div>
                                <div className="text-[11px] text-zinc-500 truncate">Google's latest multimodal</div>
                            </div>
                            {selectedModel === 'Gemini' && <Check size={14} className="text-blue-400"/>}
                        </button>

                        {/* OpenRouter (Conditional) */}
                         {aiState?.openRouterKey && (
                            <button onClick={() => { onSelectModel('OpenRouter'); setActiveMenu(null); }} className={`w-full flex items-center gap-3 p-2 rounded-lg transition-colors text-left group ${selectedModel === 'OpenRouter' ? 'bg-zinc-800' : 'hover:bg-zinc-800/50'}`}>
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${selectedModel === 'OpenRouter' ? 'bg-blue-500/20 border-blue-500/30 text-blue-400' : 'bg-zinc-800 border-zinc-700 text-zinc-400'}`}>
                                    <Network size={16} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className={`text-sm font-medium ${selectedModel === 'OpenRouter' ? 'text-blue-100' : 'text-zinc-300'}`}>OpenRouter</div>
                                    <div className="text-[11px] text-zinc-500 truncate">Aggregated models</div>
                                </div>
                                {selectedModel === 'OpenRouter' && <Check size={14} className="text-blue-400"/>}
                            </button>
                        )}

                        {/* Local Section */}
                        <div className="px-2 py-1.5 mt-2 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Local & Private</div>

                         {/* Ollama */}
                        <button onClick={() => { onSelectModel('Ollama'); setActiveMenu(null); }} className={`w-full flex items-center gap-3 p-2 rounded-lg transition-colors text-left group ${selectedModel === 'Ollama' ? 'bg-zinc-800' : 'hover:bg-zinc-800/50'}`}>
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${selectedModel === 'Ollama' ? 'bg-blue-500/20 border-blue-500/30 text-blue-400' : 'bg-zinc-800 border-zinc-700 text-zinc-400'}`}>
                                <HardDrive size={16} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className={`text-sm font-medium ${selectedModel === 'Ollama' ? 'text-blue-100' : 'text-zinc-300'}`}>Ollama</div>
                                <div className="text-[11px] text-zinc-500 truncate">Local inference</div>
                            </div>
                            {selectedModel === 'Ollama' && <Check size={14} className="text-blue-400"/>}
                        </button>
                        
                         {/* LM Studio */}
                        <button onClick={() => { onSelectModel('LM_STUDIO'); setActiveMenu(null); }} className={`w-full flex items-center gap-3 p-2 rounded-lg transition-colors text-left group ${selectedModel === 'LM_STUDIO' ? 'bg-zinc-800' : 'hover:bg-zinc-800/50'}`}>
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${selectedModel === 'LM_STUDIO' ? 'bg-blue-500/20 border-blue-500/30 text-blue-400' : 'bg-zinc-800 border-zinc-700 text-zinc-400'}`}>
                                <Server size={16} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className={`text-sm font-medium ${selectedModel === 'LM_STUDIO' ? 'text-blue-100' : 'text-zinc-300'}`}>LM Studio</div>
                                <div className="text-[11px] text-zinc-500 truncate">Local API (Port 1234)</div>
                            </div>
                            {selectedModel === 'LM_STUDIO' && <Check size={14} className="text-blue-400"/>}
                        </button>

                         {/* Local Models Iteration */}
                        {aiState?.localModels?.map((m: any) => (
                             <button key={m.id} onClick={() => { onSelectModel(m.id); setActiveMenu(null); }} className={`w-full flex items-center gap-3 p-2 rounded-lg transition-colors text-left group ${selectedModel === m.id ? 'bg-zinc-800' : 'hover:bg-zinc-800/50'}`}>
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${selectedModel === m.id ? 'bg-blue-500/20 border-blue-500/30 text-blue-400' : 'bg-zinc-800 border-zinc-700 text-zinc-400'}`}>
                                    <HardDrive size={16} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className={`text-sm font-medium ${selectedModel === m.id ? 'text-blue-100' : 'text-zinc-300'}`}>{m.name}</div>
                                    <div className="text-[11px] text-zinc-500 truncate">{m.params} • {m.size}</div>
                                </div>
                                {selectedModel === m.id && <Check size={14} className="text-blue-400"/>}
                            </button>
                        ))}
                    </div>
                </div>
             )}
        </div>
    );
};

const MobileInputBox = ({
    inputValue,
    setInputValue,
    handleAskAI,
    compact,
    // Functionality
    onAttach,
    attachments,
    onRemoveAttachment,
    selectedModel,
    onSelectModel,
    activeSources,
    onToggleSource,
    activeInternalIds,
    onToggleInternalId,
    aiState,
    onOpenLiveMode,
    onCapabilitySelect,
    integrations,
    onOpenSettings,
    pages,
    isCompact,
    allowEdits,
    setAllowEdits 
}: any) => {
    
    // NEW HOOKS FOR RESIZING
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const currentLang = typeof navigator !== 'undefined' ? navigator.language.split('-')[0].toUpperCase() : 'EN';
    
    // Internal State for manual language selection
    const [manualLang, setManualLang] = useState('RO');

    const toggleLanguage = (e: React.MouseEvent) => {
        e.stopPropagation();
        const langs = ['RO', 'EN', 'DE'];
        const currentIdx = langs.indexOf(manualLang);
        const nextLang = langs[(currentIdx + 1) % langs.length];
        setManualLang(nextLang);
    };

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            const maxHeight = window.innerHeight * 0.4; // 40vh limit
            textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, maxHeight) + 'px';
            textareaRef.current.style.overflowY = textareaRef.current.scrollHeight > maxHeight ? 'auto' : 'hidden';
        }
    }, [inputValue]);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const [activeMenu, setActiveMenu] = useState<'plus' | 'search' | 'model' | null>(null);
    
    // Capabilities & Thinking State
    const [thinkingEnabled, setThinkingEnabled] = useState(false);
    const [thinkingBudget, setThinkingBudget] = useState(4000);
    const [deepResearchMode, setDeepResearchMode] = useState<'standard' | 'advanced'>('standard');
    const [reportPages, setReportPages] = useState(2);
    const [showDeepResearchSettings, setShowDeepResearchSettings] = useState(false);

    const { isListening, toggleListening } = useSpeechRecognition((text) => {
        setInputValue((prev: string) => {
            const spacer = prev.length > 0 && !prev.endsWith(' ') ? ' ' : '';
            return prev + spacer + text;
        });
    });

    const hasContent = inputValue.trim().length > 0 || attachments.length > 0;
    const connectedIntegrations = integrations?.filter((i: Integration) => i.isConnected) || [];

    const getModelIcon = () => {
        switch(selectedModel) {
            case 'Gemini': return <Cpu size={16} />;
            case 'Ollama': return <HardDrive size={16} />;
            case 'OpenRouter': return <Network size={16} />;
            default: 
                if (aiState?.localModels?.find((m: any) => m.id === selectedModel)) return <Download size={16} />;
                return <Sparkles size={16} />;
        }
    };

    const toggleMenu = (menu: 'plus' | 'search' | 'model') => {
        setActiveMenu(prev => prev === menu ? null : menu);
    };
    
    const triggerCapability = (capability: string) => {
         let extraContext = '';
        if (capability === 'Deep Research' && deepResearchMode === 'advanced') {
            extraContext = `[Mode: Advanced Deep Research] [Output Target: ${reportPages} A4 Pages] [Strategy: Multi-agent recursive breakdown]`;
        }
        if(onCapabilitySelect) onCapabilitySelect(capability, thinkingEnabled ? thinkingBudget : 0, extraContext);
        setActiveMenu(null);
    };

    const getIntegrationIcon = (name: string) => {
        switch(name) {
            case 'Calendar': return <Calendar size={20} />;
            case 'Mail': return <Mail size={20} />;
            case 'Github': return <Github size={20} />;
            case 'MessageSquare': return <MessageSquare size={20} />;
            case 'Database': return <Database size={20} />;
            default: return <Plug size={20} />;
        }
    };

    const MobileInternalToggle: React.FC<{ id: string, label: string, icon: React.ReactNode }> = ({ id, label, icon }) => {
        const active = activeInternalIds.includes(id);
        return (
             <button 
                onClick={(e) => { e.stopPropagation(); onToggleInternalId(id); }}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-all border w-full text-left mb-1.5 ${
                    active 
                    ? 'bg-purple-500/20 text-purple-400 border-purple-500/50' 
                    : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:bg-zinc-700 hover:text-zinc-200'
                }`}
            >
                {icon}
                <span className="truncate flex-1">{label}</span>
                {active && <Check size={12} className="ml-0" />}
            </button>
        )
    };
    
    const MobileSourceToggle: React.FC<{ id: string, label: string, icon: React.ReactNode }> = ({ id, label, icon }) => {
        const active = activeSources.includes(id);
        return (
            <button 
                onClick={(e) => { e.stopPropagation(); onToggleSource(id); }}
                className={`flex flex-col items-center justify-center gap-2 p-3 rounded-xl border transition-all ${
                    active 
                    ? 'bg-blue-500/20 text-blue-400 border-blue-500/50' 
                    : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:bg-zinc-700 hover:text-zinc-200'
                }`}
            >
                {icon}
                <span className="text-[10px] font-medium">{label}</span>
            </button>
        );
    };

    // --- RENDER MOBILE MENUS (FULLSCREEN) ---

    const renderMobilePlusMenu = () => (
         <div className="fixed inset-0 z-[200] bg-[#1f1f22] flex flex-col animate-in slide-in-from-bottom duration-300">
            <div className="flex items-center justify-between px-6 py-5 border-b border-white/10 bg-[#1f1f22] shrink-0">
                <h3 className="text-xl font-bold text-white">Create & Tools</h3>
                <button onClick={() => setActiveMenu(null)} className="p-2 bg-zinc-800/80 rounded-full text-zinc-400 hover:text-white transition-colors">
                    <X size={20}/>
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 pb-32">
                 {/* Media Grid */}
                <div className="grid grid-cols-3 gap-3 mb-8">
                     <button onClick={() => { fileInputRef.current?.click(); setActiveMenu(null); }} className="flex flex-col items-center gap-3 p-4 bg-zinc-800/40 rounded-2xl border border-zinc-700/50 text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors">
                        <File size={26} className="text-blue-400"/>
                        <span className="text-xs font-medium">Files</span>
                     </button>
                     <button onClick={() => { if(fileInputRef.current) { fileInputRef.current.accept = "image/*"; fileInputRef.current.click(); } setActiveMenu(null); }} className="flex flex-col items-center gap-3 p-4 bg-zinc-800/40 rounded-2xl border border-zinc-700/50 text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors">
                        <ImageIcon size={26} className="text-purple-400"/>
                        <span className="text-xs font-medium">Photos</span>
                     </button>
                     <button onClick={() => { if(fileInputRef.current) { fileInputRef.current.accept = "image/*"; fileInputRef.current.setAttribute("capture", "environment"); fileInputRef.current.click(); } setActiveMenu(null); }} className="flex flex-col items-center gap-3 p-4 bg-zinc-800/40 rounded-2xl border border-zinc-700/50 text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors">
                        <Camera size={26} className="text-green-400"/>
                        <span className="text-xs font-medium">Camera</span>
                     </button>
                </div>

                {/* Capabilities List */}
                <div className="space-y-3 mb-8">
                     <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2 px-1">Capabilities</div>
                     
                     <div className="bg-zinc-800/30 rounded-2xl p-2 space-y-1 border border-zinc-700/30">
                        {/* Deep Research Item with Config */}
                        <div className="relative">
                            <div className="flex items-center gap-1 group">
                                <MenuListItem 
                                    icon={<Globe size={20}/>} 
                                    label="Deep Research" 
                                    sub={deepResearchMode === 'advanced' ? `Advanced • ${reportPages} Pages` : "Web search & synthesis"} 
                                    onClick={() => triggerCapability("Deep Research")} 
                                />
                                <button 
                                    onClick={(e) => { e.stopPropagation(); setShowDeepResearchSettings(!showDeepResearchSettings); }}
                                    className={`p-3 mr-1 rounded-xl hover:bg-zinc-700 text-zinc-500 hover:text-zinc-200 transition-colors ${showDeepResearchSettings ? 'bg-zinc-800 text-zinc-200' : ''}`}
                                >
                                    <Settings2 size={20} />
                                </button>
                            </div>

                            {/* Deep Research Advanced Settings Panel - Mobile */}
                            {showDeepResearchSettings && (
                                <div className="mx-2 mb-2 p-4 bg-zinc-900/80 border border-zinc-700/50 rounded-xl animate-in slide-in-from-top-2">
                                     <div className="flex items-center justify-between mb-4">
                                         <span className="text-xs font-medium text-zinc-400">Mode</span>
                                         <div className="flex bg-zinc-800 rounded-lg p-1">
                                             <button 
                                                onClick={() => setDeepResearchMode('standard')}
                                                className={`px-3 py-1.5 text-xs rounded-md transition-all ${deepResearchMode === 'standard' ? 'bg-zinc-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-300'}`}
                                             >
                                                 Standard
                                             </button>
                                             <button 
                                                onClick={() => setDeepResearchMode('advanced')}
                                                className={`px-3 py-1.5 text-xs rounded-md transition-all ${deepResearchMode === 'advanced' ? 'bg-blue-600 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-300'}`}
                                             >
                                                 Advanced
                                             </button>
                                         </div>
                                     </div>

                                     {deepResearchMode === 'advanced' && (
                                         <div className="space-y-3">
                                             <div className="flex justify-between text-xs text-zinc-500 uppercase tracking-wider font-semibold">
                                                <span>Report Length</span>
                                                <span>{reportPages} Pages (A4)</span>
                                            </div>
                                            <input 
                                                type="range" 
                                                min="1" 
                                                max="10" 
                                                step="1"
                                                value={reportPages}
                                                onChange={(e) => setReportPages(parseInt(e.target.value))}
                                                className="w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                                            />
                                            <p className="text-xs text-zinc-500 italic">
                                                Uses multi-agent recursive breakdown.
                                            </p>
                                         </div>
                                     )}
                                </div>
                            )}
                        </div>
                        
                        <MenuListItem icon={<Layers size={20}/>} label="Build Page" sub="Slides, Web, Code, PDF" onClick={() => triggerCapability("Build Page")} />
                        <MenuListItem icon={<BookOpen size={20}/>} label="Learn" sub="Tutor & detailed explanations" onClick={() => triggerCapability("Learn")} />
                        <MenuListItem icon={<ShoppingCart size={20}/>} label="Shopping Research" sub="Product analysis & comparison" onClick={() => triggerCapability("Shopping Research")} />
                     </div>
                </div>

                {/* Thinking Mode Toggle */}
                <div className="bg-zinc-800/30 rounded-2xl p-5 border border-zinc-700/30 mb-8">
                    <div className="flex items-center justify-between mb-4">
                         <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${thinkingEnabled ? 'bg-pink-500/20 text-pink-400' : 'bg-zinc-800 text-zinc-500'}`}>
                                <Brain size={20} />
                            </div>
                            <div>
                                <div className="text-sm font-medium text-zinc-200">Thinking Mode</div>
                                <div className="text-xs text-zinc-500">Enhanced reasoning</div>
                            </div>
                        </div>
                        <button 
                            onClick={() => setThinkingEnabled(!thinkingEnabled)}
                            className={`w-12 h-7 rounded-full relative transition-colors ${thinkingEnabled ? 'bg-pink-600' : 'bg-zinc-700'}`}
                        >
                            <div className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-transform shadow-sm ${thinkingEnabled ? 'left-[24px]' : 'left-1'}`}></div>
                        </button>
                    </div>
                     {thinkingEnabled && (
                        <div className="pt-4 border-t border-zinc-700/50 animate-in fade-in">
                             <div className="flex justify-between text-xs text-zinc-400 mb-3 font-medium">
                                <span>Depth</span>
                                <span>{thinkingBudget} Tokens</span>
                            </div>
                            <input 
                                type="range" 
                                min="1000" 
                                max="32000" 
                                step="1000"
                                value={thinkingBudget}
                                onChange={(e) => setThinkingBudget(parseInt(e.target.value))}
                                className="w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
                            />
                        </div>
                    )}
                </div>
            </div>
         </div>
    );

    const renderMobileSearchMenu = () => (
         <div className="fixed inset-0 z-[200] bg-[#1f1f22] flex flex-col animate-in slide-in-from-bottom duration-300">
             <div className="flex items-center justify-between px-6 py-5 border-b border-white/10 bg-[#1f1f22] shrink-0">
                <h3 className="text-xl font-bold text-white">Knowledge Sources</h3>
                <button onClick={() => setActiveMenu(null)} className="p-2 bg-zinc-800/80 rounded-full text-zinc-400 hover:text-white transition-colors">
                    <X size={20}/>
                </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 pb-32">
                {/* Public Sources */}
                <div className="mb-8">
                    <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-4 px-1">Public Web</div>
                    <div className="grid grid-cols-3 gap-3">
                         <MobileSourceToggle id="Web" label="Web" icon={<Globe size={24}/>} />
                         <MobileSourceToggle id="Academic" label="Academic" icon={<GraduationCap size={24}/>} />
                         <MobileSourceToggle id="Video" label="Video" icon={<Video size={24}/>} />
                         <MobileSourceToggle id="Finance" label="Finance" icon={<DollarSign size={24}/>} />
                         <MobileSourceToggle id="Social" label="Social" icon={<Hash size={24}/>} />
                    </div>
                </div>

                {/* Internal Knowledge */}
                <div className="mb-8">
                     <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-4 px-1">Internal Context</div>
                     <div className="space-y-1">
                        <MobileInternalToggle id="my-profile" label="My Profile" icon={<User size={18}/>} />
                        <MobileInternalToggle id="all-pages" label="All Workspace Pages" icon={<Layout size={18}/>} />
                     </div>
                     
                     <div className="mt-4">
                         <div className="text-xs text-zinc-500 mb-3 pl-1 font-medium">Specific Pages</div>
                         <div className="max-h-[240px] overflow-y-auto bg-zinc-800/30 border border-zinc-700/30 rounded-2xl p-2">
                             {pages && pages.length > 0 ? (
                                 pages.filter((p: Page) => !p.deletedAt).slice(0, 10).map((page: Page) => (
                                     <MobileInternalToggle 
                                        key={page.id} 
                                        id={page.id} 
                                        label={page.title || 'Untitled'} 
                                        icon={<span>{page.icon || '📄'}</span>} 
                                     />
                                 ))
                             ) : (
                                 <div className="text-sm text-zinc-500 p-4 text-center italic">No pages found</div>
                             )}
                         </div>
                     </div>
                </div>

                {/* Connectors */}
                <div className="mb-8">
                    <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-4 px-1">Connectors</div>
                    <div className="space-y-3">
                        {connectedIntegrations.length > 0 ? (
                            connectedIntegrations.map((integration: Integration) => (
                                <div key={integration.id} className="flex items-center gap-4 p-4 bg-zinc-800/50 rounded-2xl border border-zinc-700/30">
                                    <div className="text-blue-400 p-2 bg-blue-500/10 rounded-lg">{getIntegrationIcon(integration.icon)}</div>
                                    <span className="text-sm font-medium text-zinc-200">{integration.name}</span>
                                    <div className="w-2 h-2 bg-green-500 rounded-full ml-auto shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>
                                </div>
                            ))
                        ) : (
                            <div className="p-4 bg-zinc-800/30 border border-zinc-700/30 rounded-2xl text-sm text-zinc-500 italic text-center">No active connectors</div>
                        )}
                        <button onClick={() => { setActiveMenu(null); if (onOpenSettings) onOpenSettings(); }} className="w-full flex items-center justify-center gap-2 p-4 mt-2 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium transition-colors">
                            <Settings size={18} />
                            Manage Connectors
                        </button>
                    </div>
                </div>
            </div>
         </div>
    );

    const renderMobileModelMenu = () => (
         <div className="fixed inset-0 z-[200] bg-[#1f1f22] flex flex-col animate-in slide-in-from-bottom duration-300">
             <div className="flex items-center justify-between px-6 py-5 border-b border-white/10 bg-[#1f1f22] shrink-0">
                <h3 className="text-xl font-bold text-white">Select Model</h3>
                <button onClick={() => setActiveMenu(null)} className="p-2 bg-zinc-800/80 rounded-full text-zinc-400 hover:text-white transition-colors">
                    <X size={20}/>
                </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 pb-32">
                <div className="space-y-3">
                    <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2 mt-2 px-1">Cloud Models</div>
                    
                    <button onClick={() => { onSelectModel('Auto'); setActiveMenu(null); }} className={`w-full flex items-center gap-4 p-4 rounded-2xl border text-left transition-all active:scale-[0.99] ${selectedModel === 'Auto' ? 'bg-blue-500/10 border-blue-500/50 text-blue-400' : 'bg-zinc-800/40 border-zinc-700/40 text-zinc-300 hover:bg-zinc-800'}`}>
                        <div className={`p-2 rounded-xl ${selectedModel === 'Auto' ? 'bg-blue-500/20' : 'bg-zinc-800'}`}>
                            <Sparkles size={24} />
                        </div>
                        <div>
                            <div className="font-semibold text-base">Auto Detect</div>
                            <div className="text-xs opacity-60 mt-0.5">Best model for the task</div>
                        </div>
                        {selectedModel === 'Auto' && <Check size={20} className="ml-auto text-blue-400"/>}
                    </button>
                    
                    <button onClick={() => { onSelectModel('Gemini'); setActiveMenu(null); }} className={`w-full flex items-center gap-4 p-4 rounded-2xl border text-left transition-all active:scale-[0.99] ${selectedModel === 'Gemini' ? 'bg-blue-500/10 border-blue-500/50 text-blue-400' : 'bg-zinc-800/40 border-zinc-700/40 text-zinc-300 hover:bg-zinc-800'}`}>
                        <div className={`p-2 rounded-xl ${selectedModel === 'Gemini' ? 'bg-blue-500/20' : 'bg-zinc-800'}`}>
                            <Cpu size={24} />
                        </div>
                        <div>
                            <div className="font-semibold text-base">Gemini 2.0</div>
                            <div className="text-xs opacity-60 mt-0.5">Google's latest multimodal</div>
                        </div>
                        {selectedModel === 'Gemini' && <Check size={20} className="ml-auto text-blue-400"/>}
                    </button>
                    
                    {aiState?.openRouterKey && (
                        <button onClick={() => { onSelectModel('OpenRouter'); setActiveMenu(null); }} className={`w-full flex items-center gap-4 p-4 rounded-2xl border text-left transition-all active:scale-[0.99] ${selectedModel === 'OpenRouter' ? 'bg-blue-500/10 border-blue-500/50 text-blue-400' : 'bg-zinc-800/40 border-zinc-700/40 text-zinc-300 hover:bg-zinc-800'}`}>
                            <div className={`p-2 rounded-xl ${selectedModel === 'OpenRouter' ? 'bg-blue-500/20' : 'bg-zinc-800'}`}>
                                <Network size={24} />
                            </div>
                            <div>
                                <div className="font-semibold text-base">OpenRouter</div>
                                <div className="text-xs opacity-60 mt-0.5">Aggregated models</div>
                            </div>
                            {selectedModel === 'OpenRouter' && <Check size={20} className="ml-auto text-blue-400"/>}
                        </button>
                    )}

                    <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2 mt-8 px-1">Local & Private</div>
                    
                    <button onClick={() => { onSelectModel('Ollama'); setActiveMenu(null); }} className={`w-full flex items-center gap-4 p-4 rounded-2xl border text-left transition-all active:scale-[0.99] ${selectedModel === 'Ollama' ? 'bg-blue-500/10 border-blue-500/50 text-blue-400' : 'bg-zinc-800/40 border-zinc-700/40 text-zinc-300 hover:bg-zinc-800'}`}>
                        <div className={`p-2 rounded-xl ${selectedModel === 'Ollama' ? 'bg-blue-500/20' : 'bg-zinc-800'}`}>
                            <HardDrive size={24} />
                        </div>
                        <div>
                            <div className="font-semibold text-base">Ollama</div>
                            <div className="text-xs opacity-60 mt-0.5">Local inference</div>
                        </div>
                        {selectedModel === 'Ollama' && <Check size={20} className="ml-auto text-blue-400"/>}
                    </button>
                    
                     <button onClick={() => { onSelectModel('LM_STUDIO'); setActiveMenu(null); }} className={`w-full flex items-center gap-4 p-4 rounded-2xl border text-left transition-all active:scale-[0.99] ${selectedModel === 'LM_STUDIO' ? 'bg-blue-500/10 border-blue-500/50 text-blue-400' : 'bg-zinc-800/40 border-zinc-700/40 text-zinc-300 hover:bg-zinc-800'}`}>
                        <div className={`p-2 rounded-xl ${selectedModel === 'LM_STUDIO' ? 'bg-blue-500/20' : 'bg-zinc-800'}`}>
                            <Server size={24} />
                        </div>
                        <div>
                            <div className="font-semibold text-base">LM Studio</div>
                            <div className="text-xs opacity-60 mt-0.5">Local API (Port 1234)</div>
                        </div>
                        {selectedModel === 'LM_STUDIO' && <Check size={20} className="ml-auto text-blue-400"/>}
                    </button>

                    {/* Iterate installed local models if any */}
                    {aiState?.localModels?.map((m: any) => (
                         <button key={m.id} onClick={() => { onSelectModel(m.id); setActiveMenu(null); }} className={`w-full flex items-center gap-4 p-4 rounded-2xl border text-left transition-all active:scale-[0.99] ${selectedModel === m.id ? 'bg-blue-500/10 border-blue-500/50 text-blue-400' : 'bg-zinc-800/40 border-zinc-700/40 text-zinc-300 hover:bg-zinc-800'}`}>
                            <div className={`p-2 rounded-xl ${selectedModel === m.id ? 'bg-blue-500/20' : 'bg-zinc-800'}`}>
                                <HardDrive size={24} />
                            </div>
                            <div>
                                <div className="font-semibold text-base">{m.name}</div>
                                <div className="text-xs opacity-60 mt-0.5">{m.params} • {m.size}</div>
                            </div>
                            {selectedModel === m.id && <Check size={20} className="ml-auto text-blue-400"/>}
                        </button>
                    ))}
                </div>
            </div>
         </div>
    );

    // --- COMPACT MODE (Chat Interaction) ---
     if (isCompact) {
        return (
            <>
                <div className={`
                    w-full bg-[#1f1f22]/95 backdrop-blur-xl border border-zinc-700 shadow-lg flex flex-col transition-all z-10 relative
                    rounded-[20px] p-2
                `}>
                    
                    {/* Attachments Preview */}
                    {attachments.length > 0 && (
                        <div className="flex gap-2 overflow-x-auto px-2 py-1 border-b border-zinc-800 mb-0.5">
                            {attachments.map((file: File, idx: number) => (
                                <div key={idx} className="bg-zinc-800 rounded px-2 py-0.5 text-[10px] text-zinc-300 flex items-center gap-1">
                                    <File size={10}/>
                                    <span className="truncate max-w-[60px]">{file.name}</span>
                                </div>
                            ))}
                        </div>
                    )}
                
                    {/* Ultra Thin Row Layout */}
                    <div className="flex items-center gap-2 px-1">
                        
                        {/* Left Action Group - Compact */}
                        <div className="flex items-center gap-1">
                            <button 
                                onClick={() => toggleMenu('plus')} 
                                className={`w-7 h-7 flex items-center justify-center rounded-full transition-colors ${activeMenu === 'plus' ? 'text-white rotate-45' : 'text-zinc-400 hover:text-zinc-200'}`}
                            >
                                <Plus size={16} />
                            </button>
                            <input type="file" ref={fileInputRef} className="hidden" multiple onChange={onAttach} />

                            <button 
                                onClick={() => toggleMenu('search')}
                                className={`w-7 h-7 flex items-center justify-center rounded-full transition-colors ${activeSources.length > 0 ? 'text-green-400' : 'text-zinc-400 hover:text-zinc-200'}`}
                            >
                                <Globe size={14} />
                            </button>

                            <button 
                                onClick={() => toggleMenu('model')}
                                className={`w-7 h-7 flex items-center justify-center rounded-full transition-colors ${selectedModel !== 'Auto' ? 'text-blue-400' : 'text-zinc-400 hover:text-zinc-200'}`}
                            >
                                {getModelIcon()}
                            </button>
                        </div>

                        {/* Text Input Area - Ultra Slim */}
                        <div className="flex-1 min-w-0">
                            <textarea 
                                ref={textareaRef}
                                className="w-full bg-transparent text-zinc-100 placeholder-zinc-500/70 outline-none resize-none leading-relaxed text-[14px] min-h-[20px] py-2"
                                placeholder="" 
                                rows={1}
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                            />
                        </div>
                        
                        {/* Right Action Group - Compact */}
                        <div className="flex items-center gap-1">
                            
                            {/* Persistent Microphone with Attached Language Toggle */}
                            <div className={`flex items-center rounded-full pl-2 pr-1 py-0.5 gap-0 mr-1 transition-colors`}>
                                <button 
                                    onClick={toggleLanguage}
                                    className="text-[9px] font-bold text-zinc-400 hover:text-zinc-200 uppercase tracking-wider min-w-[14px]"
                                >
                                    {manualLang}
                                </button>
                                <div className="w-px h-3 bg-zinc-700/50"></div>
                                <button
                                    onClick={() => toggleListening(manualLang)}
                                    className={`w-6 h-6 flex items-center justify-center rounded-full transition-colors ${isListening ? 'text-red-500 animate-pulse' : 'text-zinc-400 hover:text-zinc-200'}`}
                                >
                                    <Mic size={12} />
                                </button>
                            </div>

                            {/* Dynamic Send/Live Button */}
                            {hasContent ? (
                                <button 
                                    onClick={() => handleAskAI(thinkingEnabled ? thinkingBudget : 0)}
                                    className={`flex items-center justify-center rounded-full shadow-lg bg-white text-black w-7 h-7`}
                                >
                                    <ArrowUp size={14} strokeWidth={2.5} />
                                </button>
                            ) : (
                                <button
                                    onClick={onOpenLiveMode}
                                    className="w-7 h-7 flex items-center justify-center rounded-full transition-colors text-zinc-400 hover:text-zinc-200"
                                >
                                    <AudioLines size={14} />
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Render Mobile Sheets (if Open) - MOVED OUTSIDE THE MAIN CONTAINER */}
                {activeMenu === 'plus' && renderMobilePlusMenu()}
                {activeMenu === 'search' && renderMobileSearchMenu()}
                {activeMenu === 'model' && renderMobileModelMenu()}
            </>
        );
    }
    
    // Standard Return
    return (
        <>
            <div className={`
                w-full bg-[#1f1f22] border border-zinc-700 shadow-2xl flex flex-col transition-all z-10 relative
                rounded-[26px] p-5
            `}>
                {/* Attachments Preview */}
                {attachments.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto pb-2 px-1 mb-2">
                        {attachments.map((file: File, idx: number) => (
                            <div key={idx} className="bg-zinc-800 border border-zinc-700 rounded px-2 py-1.5 text-xs text-zinc-300 flex items-center gap-1">
                                <File size={12}/>
                                <span className="truncate max-w-[100px]">{file.name}</span>
                                <button onClick={() => onRemoveAttachment && onRemoveAttachment(idx)} className="p-0.5 hover:bg-zinc-700 rounded-full text-zinc-500 hover:text-zinc-300">
                                    <X size={12} />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
                
                {/* Edit Mode Toggle - Left aligned */}
                {(!inputValue && !isListening) && (
                    <button
                        onClick={() => setAllowEdits(!allowEdits)}
                        className={`
                            absolute top-[16px] left-[16px] z-20 p-2 rounded-lg flex items-center justify-center transition-colors
                            ${allowEdits ? 'text-purple-400' : 'text-zinc-400 hover:text-zinc-200'}
                        `}
                        title={allowEdits ? "Edit Mode" : "View Mode"}
                    >
                        {allowEdits ? <PenLine size={16} /> : <Lock size={16} />}
                    </button>
                )}

                {/* Main Text Area - Large (Modified for Mobile Redux) */}
                <textarea 
                    ref={textareaRef}
                    className={`w-full bg-transparent text-zinc-100 placeholder-zinc-500 outline-none resize-none leading-relaxed text-[16px] min-h-[42px] pt-1 ${(!inputValue && !isListening) ? 'pl-14' : ''}`}
                    placeholder={isListening ? "Listening..." : "Ask anything..."}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                />

                {/* Bottom Controls Row */}
                <div className="flex items-center justify-between mt-2">
                    
                    {/* Left Controls - Compact Icons */}
                    <div className="flex items-center gap-2">
                        <button 
                            onClick={() => toggleMenu('plus')} 
                            className="w-9 h-9 flex items-center justify-center rounded-full text-zinc-400"
                        >
                            <Plus size={20} />
                        </button>
                        <input type="file" ref={fileInputRef} className="hidden" multiple onChange={onAttach} />
                        
                        <div className="relative">
                            <button 
                                onClick={() => toggleMenu('search')}
                                className={`w-9 h-9 flex items-center justify-center rounded-full transition-colors ${activeSources.length > 0 ? 'text-emerald-400' : 'text-zinc-400'}`}
                            >
                                <Globe size={20} />
                            </button>
                        </div>

                        <div className="relative">
                            <button 
                                onClick={() => toggleMenu('model')}
                                className={`w-9 h-9 flex items-center justify-center rounded-full transition-colors ${selectedModel !== 'Auto' ? 'text-blue-400' : 'text-zinc-400'}`}
                            >
                                {getModelIcon()}
                            </button>
                        </div>
                    </div>

                    {/* Right Controls - Toggle Logic */}
                    <div className="flex items-center gap-2">
                         {/* Persistent Microphone with Attached Language Toggle */}
                        <div className={`flex items-center rounded-full pl-3 pr-1 py-1 gap-0.5 transition-colors`}>
                            <button 
                                onClick={toggleLanguage}
                                className="text-[10px] font-bold text-zinc-400 hover:text-zinc-200 uppercase tracking-wider min-w-[16px]"
                            >
                                {manualLang}
                            </button>
                            <div className="w-px h-4 bg-zinc-700/50"></div>
                            <button
                                onClick={() => toggleListening(manualLang)}
                                className={`w-6 h-6 flex items-center justify-center rounded-full transition-colors ${isListening ? 'text-red-500 animate-pulse' : 'text-zinc-400 hover:text-zinc-200'}`}
                            >
                                <Mic size={18} />
                            </button>
                        </div>
                        
                        {hasContent ? (
                            <button 
                                onClick={() => handleAskAI(thinkingEnabled ? thinkingBudget : 0)}
                                className={`w-9 h-9 flex items-center justify-center rounded-full transition-colors bg-white text-black`}
                            >
                                <ArrowUp size={18} strokeWidth={2.5} />
                            </button>
                        ) : (
                             <button 
                                onClick={onOpenLiveMode}
                                className="w-9 h-9 flex items-center justify-center rounded-full text-zinc-400"
                            >
                                <AudioLines size={18} />
                            </button>
                        )}
                    </div>
                </div>
            </div>
             
             {/* Render Mobile Sheets (if Open) - For Standard View too - MOVED OUTSIDE */}
             {activeMenu === 'plus' && renderMobilePlusMenu()}
             {activeMenu === 'search' && renderMobileSearchMenu()}
             {activeMenu === 'model' && renderMobileModelMenu()}
        </>
    );
};

// --- DASHBOARD COMPONENT ---

const Dashboard: React.FC<DashboardProps> = ({ 
    userName, 
    userAvatar, 
    recentPages, 
    onNavigate, 
    aiState, 
    onOpenMobileSidebar, 
    onOpenMobileMenu,
    onOpenUserMenu,
    onStartChat,
    chatSessionId,
    initialQuery,
    savedMessages,
    onSaveMessages,
    onBack,
    integrations,
    onOpenSettings,
    pages,
    onOpenLiveMode,
    isCompact // Added to handle compact mode logic
}) => {
  const [greeting, setGreeting] = useState('');
  const [inputValue, setInputValue] = useState('');
  
  // Chat State
  const [hasInteracted, setHasInteracted] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);
  
  // Settings / UI Toggles
  const [allowEdits, setAllowEdits] = useState(false); // Default to false (View Mode)
  const [showMobileAttachments, setShowMobileAttachments] = useState(false);

  // Functionality State
  const [attachments, setAttachments] = useState<File[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('Auto');
  
  // NEW: Multi-select Sources State
  const [activeSources, setActiveSources] = useState<string[]>([]); // Default to Empty
  const [activeInternalIds, setActiveInternalIds] = useState<string[]>([]);
  
  const [hasContext, setHasContext] = useState(false);

  // TTS State
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  // Message Action State
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [regenMenuMessageId, setRegenMenuMessageId] = useState<string | null>(null);

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const hours = new Date().getHours();
    if (hours < 12) setGreeting('Good morning');
    else if (hours < 18) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  }, []);

  // Cancel speech when component unmounts
  useEffect(() => {
      return () => {
          voiceService.stopSpeaking();
      };
  }, []);

  useEffect(() => {
      if (chatSessionId && !hasInitialized) {
          setHasInteracted(true);
          
          if (savedMessages && savedMessages.length > 0) {
              setMessages(savedMessages);
          } else if (initialQuery) {
              triggerInitialAI(initialQuery);
          }
          setHasInitialized(true);
      }
  }, [chatSessionId, initialQuery, savedMessages]);

  const triggerInitialAI = async (query: string) => {
       const userMsg: ChatMessage = { id: crypto.randomUUID(), role: 'user', content: query };
       const initialMsgs = [userMsg];
       setMessages(initialMsgs);
       if(onSaveMessages) onSaveMessages(initialMsgs);
       setIsAiThinking(true);
       try {
           const context = ""; 
           const response = await generateAIResponse(query, context, { aiState });
           const aiMsg: ChatMessage = { id: crypto.randomUUID(), role: 'ai', content: response };
           const updatedMsgs = [...initialMsgs, aiMsg];
           setMessages(updatedMsgs);
           if(onSaveMessages) onSaveMessages(updatedMsgs);
      } catch (e) {
      } finally { setIsAiThinking(false); }
  };

  useEffect(() => {
    if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        const maxHeight = window.innerHeight * 0.4;
        textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, maxHeight) + 'px';
        textareaRef.current.style.overflowY = textareaRef.current.scrollHeight > maxHeight ? 'auto' : 'hidden';
    }
  }, [inputValue]);

  useEffect(() => {
    if (hasInteracted) {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, hasInteracted, isAiThinking]);

  // Message Actions
  const handleCopy = (id: string, text: string) => {
      navigator.clipboard.writeText(text).then(() => {
          setCopiedMessageId(id);
          setTimeout(() => setCopiedMessageId(null), 2000);
      });
  };

  const handleShare = async (text: string) => {
      if (navigator.share) {
          try {
              await navigator.share({
                  title: 'AI Response',
                  text: text,
              });
          } catch (error) {
              console.log('Error sharing:', error);
          }
      } else {
          // Fallback
          handleCopy('share-fallback', text);
          alert("Text copied to clipboard!");
      }
  };

  // --- Dynamic View Handler ---
  const handleToggleDynamicView = async (msg: ChatMessage) => {
      if (msg.isDynamicViewOpen) {
          // Close it
          const updated = messages.map(m => m.id === msg.id ? { ...m, isDynamicViewOpen: false } : m);
          setMessages(updated);
          if(onSaveMessages) onSaveMessages(updated);
          return;
      }

      // If already has data, just open it
      if (msg.dynamicData) {
          const updated = messages.map(m => m.id === msg.id ? { ...m, isDynamicViewOpen: true } : m);
          setMessages(updated);
          if(onSaveMessages) onSaveMessages(updated);
          return;
      }

      // Generate Data
      const updatedLoading = messages.map(m => m.id === msg.id ? { ...m, isGeneratingDynamic: true } : m);
      setMessages(updatedLoading);
      
      try {
          const dynamicData = await generateDynamicLayout(msg.content, aiState);
          const finalMessages = messages.map(m => m.id === msg.id ? { 
              ...m, 
              isGeneratingDynamic: false, 
              isDynamicViewOpen: true,
              dynamicData: dynamicData 
          } : m);
          setMessages(finalMessages);
          if(onSaveMessages) onSaveMessages(finalMessages);
      } catch (e) {
          alert("Could not generate dynamic view. Please check your API key.");
          const resetMessages = messages.map(m => m.id === msg.id ? { ...m, isGeneratingDynamic: false } : m);
          setMessages(resetMessages);
      }
  };


  const handleRegenerate = async (msgIndex: number, modelId: string) => {
      // Logic: 
      // 1. Find the User prompt immediately preceding this AI message (at msgIndex).
      // 2. Remove the current AI message (and any subsequent).
      // 3. Trigger generateAIResponse with the User prompt and the NEW modelId.
      
      const previousUserMsgIndex = msgIndex - 1;
      if (previousUserMsgIndex < 0) return; // Should not happen for AI message
      
      const userPrompt = messages[previousUserMsgIndex].content;
      
      // Update selected model for this regeneration
      setSelectedModel(modelId);
      setRegenMenuMessageId(null);
      
      // Remove this message and any after it
      const newMessages = messages.slice(0, msgIndex);
      setMessages(newMessages);
      setIsAiThinking(true);
      
      try {
           // We need to re-construct context (simplified here, in real app we'd pass history)
           let context = "";
            if (activeInternalIds.includes('all-pages') || activeInternalIds.length > 0) {
                const pagesToInclude = activeInternalIds.includes('all-pages') 
                    ? recentPages 
                    : recentPages.filter(p => activeInternalIds.includes(p.id));
                if (pagesToInclude.length > 0) {
                    context = pagesToInclude.map(p => `Page: ${p.title}\nContent: ${p.blocks.map(b=>b.content).join(' ')}`).join('\n---\n');
                }
            } else if (hasContext) {
                context = recentPages.map(p => `Page: ${p.title}\nContent Snippet: ${p.blocks[0]?.content || 'Empty'}`).join('\n---\n');
            }

            let engine = AIEngine.GEMINI;
            if (modelId === 'Ollama') engine = AIEngine.OLLAMA;
            else if (modelId === 'LM_STUDIO') engine = AIEngine.LM_STUDIO;
            else if (modelId === 'OpenRouter') engine = AIEngine.OPEN_ROUTER;
            
            const tempAiState = { ...aiState, activeEngine: engine, activeModelId: modelId };

           const response = await generateAIResponse(userPrompt, context, { aiState: tempAiState });
           const aiMsg: ChatMessage = { id: crypto.randomUUID(), role: 'ai', content: response };
           
           const finalMessages = [...newMessages, aiMsg];
           setMessages(finalMessages);
           if(onSaveMessages) onSaveMessages(finalMessages);
      } catch (e: any) {
           setMessages(prev => [...prev, { id: crypto.randomUUID(), role: 'ai', content: `Error: ${e.message}` }]);
      } finally {
           setIsAiThinking(false);
      }
  };

  const handleToggleSpeech = (msgId: string, text: string) => {
      if (speakingMessageId === msgId) {
          voiceService.stopSpeaking();
          setSpeakingMessageId(null);
          return;
      }

      setSpeakingMessageId(msgId);
      voiceService.speak(text);
      // Note: We don't have a callback from voiceService.speak here to know when it ends easily
      // in this implementation without passing a callback to speak().
      // For simplicity in dashboard, we just toggle 'on'.
  };

  const handleAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
          setAttachments(prev => [...prev, ...Array.from(e.target.files!)]);
      }
  };

  const handleRemoveAttachment = (index: number) => {
      setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  // Source Toggles
  const handleToggleSource = (sourceId: string) => {
      setActiveSources(prev => {
          if (prev.includes(sourceId)) return prev.filter(s => s !== sourceId);
          return [...prev, sourceId];
      });
  };

  const handleToggleInternalId = (id: string) => {
      setActiveInternalIds(prev => {
          if (prev.includes(id)) return prev.filter(s => s !== id);
          return [...prev, id];
      });
  };

  const handleAskAI = async (thinkingBudgetOverride?: number) => {
    if (!inputValue.trim() && attachments.length === 0) return;

    if (!chatSessionId && onStartChat) {
        onStartChat(inputValue);
        setInputValue(''); 
        setAttachments([]);
        return; 
    }
    
    setHasInteracted(true);
    let currentQuery = inputValue;
    
    if (attachments.length > 0) {
        currentQuery += `\n\n[Attached: ${attachments.map(f => f.name).join(', ')}]`;
    }
    
    // Append functional context based on new selectors
    // Build Prompt Headers for Sources
    let sourceContext = "";
    if (activeSources.length > 0) {
        sourceContext += `[Active Sources: ${activeSources.join(', ')}]`;
    }
    if (activeInternalIds.length > 0) {
        sourceContext += ` [Internal Context: ${activeInternalIds.map(id => {
            if(id === 'my-profile') return 'My Profile';
            if(id === 'all-pages') return 'All Workspace Pages';
            const p = pages?.find(p => p.id === id);
            return p ? `Page "${p.title}"` : id;
        }).join(', ')}]`;
    }
    
    if (sourceContext) {
        currentQuery += `\n\n${sourceContext}`;
    }

    if (selectedModel !== 'Auto') {
        currentQuery += `\n[Model Override: ${selectedModel}]`;
    }
    
    if (thinkingBudgetOverride && thinkingBudgetOverride > 0) {
        currentQuery += `\n[Thinking Budget: ${thinkingBudgetOverride} tokens]`;
    }

    setInputValue(''); 
    setAttachments([]); 
    
    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: 'user', content: currentQuery };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    if(onSaveMessages) onSaveMessages(newMessages);

    setIsAiThinking(true);

    try {
      let context = "";
      // Gather actual page content if specific pages are selected (basic mock logic)
      if (activeInternalIds.includes('all-pages') || activeInternalIds.length > 0) {
          // In real app, we would fetch vectors here. For mock, just grab recent/selected.
          const pagesToInclude = activeInternalIds.includes('all-pages') 
            ? recentPages 
            : recentPages.filter(p => activeInternalIds.includes(p.id));
            
          if (pagesToInclude.length > 0) {
              context = pagesToInclude.map(p => `Page: ${p.title}\nContent: ${p.blocks.map(b=>b.content).join(' ')}`).join('\n---\n');
          }
      } else if (hasContext) {
          context = recentPages.map(p => `Page: ${p.title}\nContent Snippet: ${p.blocks[0]?.content || 'Empty'}`).join('\n---\n');
      }
      
      const response = await generateAIResponse(currentQuery, context, { aiState });
      
      const aiMsg: ChatMessage = { id: crypto.randomUUID(), role: 'ai', content: response };
      const finalMessages = [...newMessages, aiMsg];
      setMessages(finalMessages);
      if(onSaveMessages) onSaveMessages(finalMessages);

    } catch (e: any) {
      setMessages(prev => [...prev, {
          id: crypto.randomUUID(),
          role: 'ai',
          content: `Error: ${e.message || "I encountered an error."}`
      }]);
    } finally {
      setIsAiThinking(false);
    }
  };
  
  const handleCapabilitySelect = (capability: string, thinkingBudget: number, extraContext?: string) => {
      const prompt = `Task: ${capability}. ${thinkingBudget > 0 ? `Use extensive thinking mode (${thinkingBudget} tokens).` : ''} ${extraContext || ''}`;
      if (!chatSessionId && onStartChat) {
        onStartChat(prompt);
      } else {
          setInputValue(prompt);
      }
  };

  const renderHeader = () => (
      <div className={`
          absolute top-0 left-0 right-0 z-20 flex items-start justify-between px-4 pt-6 transition-all duration-500 pointer-events-none
          ${hasInteracted ? 'h-24 bg-gradient-to-b from-[#18181b]/95 to-transparent md:bg-none' : 'h-24 bg-gradient-to-b from-[#1f1f22]/90 to-transparent md:bg-none'}
      `}>
          <div className="flex items-center gap-2 pointer-events-auto">
              {/* Menu Button on Left - New */}
              {!hasInteracted && !onBack && onOpenMobileMenu && (
                  <button 
                      onClick={onOpenMobileMenu}
                      className="p-2 -ml-2 text-zinc-400 hover:text-zinc-200 rounded-lg hover:bg-zinc-800 transition-colors md:hidden group"
                  >
                      <PremiumMenuIcon size={24} className="group-hover:text-zinc-100 transition-colors" />
                  </button>
              )}

              {(hasInteracted || onBack) && (
                  <button 
                      onClick={() => {
                          if (onBack) onBack();
                          else { setHasInteracted(false); setMessages([]); }
                      }}
                      className="flex items-center justify-center w-10 h-10 rounded-full bg-zinc-800/80 backdrop-blur-md border border-zinc-700/50 text-zinc-200 shadow-md hover:bg-zinc-700 transition-all md:hidden"
                  >
                      <ChevronLeft size={22} className="relative -ml-0.5" />
                  </button>
              )}
          </div>
      </div>
  );

  // --- CHAT MODE VIEW ---
  if (hasInteracted) {
      return (
        <div className="flex flex-col h-full w-full bg-[#18181b] relative overflow-hidden">
            {!isCompact && renderHeader()}
            
            <div className="flex-1 overflow-y-auto w-full pt-24 pb-44 px-4 md:px-4 scrollbar-thin scrollbar-thumb-zinc-800">
                <div className="w-full mx-auto space-y-6 md:space-y-8">
                    {messages.map((msg, idx) => (
                        <div key={msg.id} className="group animate-in fade-in slide-in-from-bottom-4 duration-500">
                            {msg.role === 'user' && (
                                <div className="w-full max-w-6xl mx-auto flex justify-end md:justify-end mb-6">
                                    <div className="bg-[#27272a] text-zinc-100 px-5 py-3.5 rounded-2xl rounded-tr-sm max-w-[90%] md:max-w-[85%] text-base md:text-lg leading-relaxed shadow-sm">
                                        {msg.content}
                                    </div>
                                </div>
                            )}

                            {(msg.role === 'ai' || msg.role === 'assistant') && (
                                <div className="w-full max-w-6xl mx-auto group relative md:flex md:gap-6">
                                    {/* DESKTOP ICON (Hidden on Mobile) */}
                                    <div className="hidden md:flex flex-shrink-0 mt-1">
                                        <div className="w-8 h-8 rounded-full bg-white border border-zinc-300 flex items-center justify-center shadow-sm">
                                            <Bot size={18} className="text-black" />
                                        </div>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        {/* Error Handling UI specifically for Ollama CORS */}
                                        {msg.content.includes("OLLAMA_ORIGINS") ? (
                                             <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 space-y-3">
                                                {/* ... (Ollama error UI) ... */}
                                                <div className="flex items-center gap-2 text-red-400 font-medium"><AlertCircle size={18} /><span>Connection Blocked</span></div>
                                            </div>
                                        ) : (
                                            <>
                                                {/* Dynamic View Logic */}
                                                {msg.isDynamicViewOpen && msg.dynamicData ? (
                                                    <DynamicViewRenderer data={msg.dynamicData} />
                                                ) : (
                                                    <EnhancedMarkdown 
                                                        content={msg.content} 
                                                        mobileIcon={
                                                            <div className="w-9 h-9 rounded-full bg-white border border-zinc-300 flex items-center justify-center shadow-sm">
                                                                <Bot size={20} className="text-black" />
                                                            </div>
                                                        }
                                                    />
                                                )}
                                                {msg.isGeneratingDynamic && (
                                                    <div className="mt-4 flex items-center gap-2 text-sm text-blue-400 animate-pulse">
                                                        <LayoutTemplate size={16} />
                                                        Generating Dynamic View...
                                                    </div>
                                                )}
                                            </>
                                        )}

                                        {/* --- Message Action Bar (Copy, Regenerate, Share) --- */}
                                        <div className="flex items-center gap-1 mt-3">
                                            {/* Copy */}
                                            <button 
                                                onClick={() => handleCopy(msg.id, msg.content)}
                                                className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors flex items-center gap-1.5"
                                                title="Copy"
                                            >
                                                {copiedMessageId === msg.id ? <Check size={14} className="text-green-400" /> : <CopyIcon size={14} />}
                                                {copiedMessageId === msg.id && <span className="text-[10px] font-medium text-green-400">Copied</span>}
                                            </button>

                                            {/* Regenerate with Model Selection */}
                                            <div className="relative">
                                                <button 
                                                    onClick={() => setRegenMenuMessageId(regenMenuMessageId === msg.id ? null : msg.id)}
                                                    className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors flex items-center gap-1.5"
                                                    title="Regenerate"
                                                >
                                                    <RefreshCw size={14} />
                                                    <ChevronDown size={10} className="opacity-60"/>
                                                </button>
                                                
                                                {regenMenuMessageId === msg.id && (
                                                    <div className="absolute top-full left-0 mt-1 w-48 bg-[#252526] border border-zinc-700 rounded-lg shadow-xl overflow-hidden z-20 animate-in fade-in zoom-in-95 duration-100">
                                                        <div className="px-2 py-1.5 text-[10px] font-semibold text-zinc-500 uppercase border-b border-zinc-700/50">Regenerate with</div>
                                                        <button 
                                                            onClick={() => handleRegenerate(idx, 'Gemini')} 
                                                            className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs text-zinc-300 hover:bg-zinc-700 hover:text-white"
                                                        >
                                                            <Cpu size={12}/> Gemini 2.0
                                                        </button>
                                                        <button 
                                                            onClick={() => handleRegenerate(idx, 'Ollama')} 
                                                            className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs text-zinc-300 hover:bg-zinc-700 hover:text-white"
                                                        >
                                                            <HardDrive size={12}/> Ollama (Local)
                                                        </button>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Share */}
                                            <button 
                                                onClick={() => handleShare(msg.content)}
                                                className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
                                                title="Share"
                                            >
                                                <Share2 size={14} />
                                            </button>

                                            {/* TTS Button */}
                                            <button 
                                                onClick={() => handleToggleSpeech(msg.id, msg.content)}
                                                className={`p-1.5 rounded-md hover:bg-zinc-800 transition-colors ${speakingMessageId === msg.id ? 'text-blue-400 bg-blue-500/10' : 'text-zinc-500 hover:text-zinc-200'}`}
                                                title={speakingMessageId === msg.id ? "Stop reading" : "Read aloud"}
                                            >
                                                {speakingMessageId === msg.id ? (
                                                    <Square size={14} fill="currentColor" />
                                                ) : (
                                                    <Headphones size={14} />
                                                )}
                                            </button>

                                            {/* NEW: Dynamic View Button */}
                                            <button 
                                                onClick={() => handleToggleDynamicView(msg)}
                                                className={`p-1.5 rounded-md hover:bg-zinc-800 transition-colors ${msg.isDynamicViewOpen ? 'text-blue-400 bg-blue-500/10' : 'text-zinc-500 hover:text-zinc-200'}`}
                                                title="Dynamic View"
                                            >
                                                {msg.isDynamicViewOpen ? <EyeOff size={14} /> : <Eye size={14} />}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                    {isAiThinking && (
                        <div className="flex gap-4 md:gap-6 w-full animate-pulse">
                            <div className="flex-shrink-0 mt-1">
                                <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center">
                                    <Bot size={16} className="text-zinc-500" />
                                </div>
                            </div>
                            <div className="flex-1 space-y-3 pt-2">
                                <div className="h-4 bg-zinc-800 rounded w-3/4"></div>
                                <div className="h-4 bg-zinc-800 rounded w-1/2"></div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} className="h-4" />
                </div>
            </div>

            <div className="hidden md:block absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#18181b] via-[#18181b] to-transparent pt-2 pb-2 px-4 z-50">
                <div className="max-w-6xl mx-auto relative">
                     <DesktopInputBox 
                        inputValue={inputValue}
                        setInputValue={setInputValue}
                        handleAskAI={handleAskAI}
                        textareaRef={textareaRef}
                        allowEdits={allowEdits}
                        setAllowEdits={setAllowEdits}
                        compact={true}
                        onAttach={handleAttach}
                        attachments={attachments}
                        onRemoveAttachment={handleRemoveAttachment}
                        hasContext={hasContext}
                        toggleContext={() => setHasContext(!hasContext)}
                        // New Props
                        selectedModel={selectedModel}
                        onSelectModel={setSelectedModel}
                        activeSources={activeSources}
                        onToggleSource={handleToggleSource}
                        activeInternalIds={activeInternalIds}
                        onToggleInternalId={handleToggleInternalId}
                        aiState={aiState}
                        onOpenLiveMode={onOpenLiveMode}
                        onCapabilitySelect={handleCapabilitySelect}
                        menuPosition="top"
                        integrations={integrations}
                        onOpenSettings={onOpenSettings}
                        pages={pages}
                     />
                </div>
            </div>

            <div className="md:hidden fixed bottom-[85px] left-0 right-0 z-50 flex flex-col items-center pointer-events-none pb-2 bg-gradient-to-t from-[#18181b] via-[#18181b] to-transparent pt-4">
                 <div className="w-[96%] pointer-events-auto">
                    <MobileInputBox 
                        inputValue={inputValue}
                        setInputValue={setInputValue}
                        handleAskAI={handleAskAI}
                        showMobileAttachments={showMobileAttachments}
                        setShowMobileAttachments={setShowMobileAttachments}
                        compact={true}
                        onAttach={handleAttach}
                        attachments={attachments}
                        onRemoveAttachment={handleRemoveAttachment}
                        selectedModel={selectedModel}
                        onSelectModel={setSelectedModel}
                        activeSources={activeSources}
                        onToggleSource={handleToggleSource}
                        activeInternalIds={activeInternalIds}
                        onToggleInternalId={handleToggleInternalId}
                        aiState={aiState}
                        onOpenLiveMode={onOpenLiveMode}
                        onCapabilitySelect={handleCapabilitySelect}
                        integrations={integrations}
                        onOpenSettings={onOpenSettings}
                        pages={pages}
                        isCompact={true} // Force compact in chat
                        allowEdits={allowEdits}
                        setAllowEdits={setAllowEdits}
                    />
                 </div>
            </div>
        </div>
      );
  }

  // --- DASHBOARD MODE VIEW (Standard) ---
  return (
    <div className="flex-1 h-full overflow-y-auto bg-[#18181b] flex flex-col items-center pb-48 md:pb-12 relative">
      <style>{`
        @keyframes ripple {
            0% { transform: scale(1); opacity: 0.5; }
            100% { transform: scale(2); opacity: 0; }
        }
        .animate-ripple {
            animation: ripple 1.5s infinite;
        }
        .animate-spin-slow {
            animation: spin 3s linear infinite;
        }
      `}</style>
      
      {!isCompact && renderHeader()}

      <div className="w-full max-w-5xl px-4 md:px-12 pt-32 md:pt-24 pb-6 md:pb-12 flex flex-col items-center animate-in fade-in duration-500">
        
        <div className="md:hidden w-full flex flex-col items-center justify-center mb-12 mt-12">
            <div className="flex items-center gap-3 animate-in fade-in zoom-in-95 duration-700">
                <Activity size={15} className="text-blue-500" />
                <span className="text-sm text-zinc-400 font-medium tracking-wide">
                    Working on <span className="text-zinc-100">"Q4 Strategy"</span>
                </span>
            </div>
        </div>

        <div className="hidden md:flex items-center gap-3 mb-10 text-zinc-200">
           <div className="p-2 rounded-lg bg-[#2e2e30] border border-zinc-700/50">
             <Bot size={20} className="text-zinc-400 w-5 h-5" />
           </div>
           <h1 className="text-2xl font-light tracking-wide">{greeting}, {userName}</h1>
        </div>

        <div className="hidden md:block w-full relative group z-30">
           <DesktopInputBox 
                inputValue={inputValue}
                setInputValue={setInputValue}
                handleAskAI={handleAskAI}
                textareaRef={textareaRef}
                allowEdits={allowEdits}
                setAllowEdits={setAllowEdits}
                compact={false}
                onAttach={handleAttach}
                attachments={attachments}
                onRemoveAttachment={handleRemoveAttachment}
                hasContext={hasContext}
                toggleContext={() => setHasContext(!hasContext)}
                // New Props
                selectedModel={selectedModel}
                onSelectModel={setSelectedModel}
                activeSources={activeSources}
                onToggleSource={handleToggleSource}
                activeInternalIds={activeInternalIds}
                onToggleInternalId={handleToggleInternalId}
                aiState={aiState}
                onOpenLiveMode={onOpenLiveMode}
                onCapabilitySelect={handleCapabilitySelect}
                menuPosition="bottom"
                integrations={integrations}
                onOpenSettings={onOpenSettings}
                pages={pages}
           />
        </div>
      </div>

      <div className="w-full max-w-5xl px-4 md:px-12 flex flex-col gap-8 md:gap-12 mb-24 mt-12 md:mt-16 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-100">
        
        {/* Mobile events section removed as requested */}
        
        {/* ... (Keep existing dashboard cards) ... */}
         <div className="hidden md:flex flex-col gap-10">
            <section>
                <div className="flex items-center gap-2 mb-5 text-zinc-300 opacity-60">
                    <Calendar size={16} className="text-zinc-400 w-[18px] h-[18px]" />
                    <h2 className="text-lg font-light tracking-wide">Jump back in</h2>
                </div>
                
                <div className="grid grid-cols-4 gap-4">
                    {recentPages.slice(0, 4).map(page => (
                    <div 
                        key={page.id}
                        onClick={() => onNavigate(page.id)}
                        className="group flex flex-col items-start gap-3 p-4 h-[110px] bg-[#1f1f22] border border-zinc-800/60 rounded-2xl hover:bg-[#27272a] hover:border-zinc-600 transition-all cursor-pointer shadow-sm w-full"
                    >
                        <div className="w-8 h-8 rounded-lg bg-zinc-800/50 flex items-center justify-center text-lg group-hover:scale-105 transition-transform border border-white/5">
                            {page.icon || '📄'}
                        </div>
                        
                        <div className="text-left w-full">
                            <div className="text-sm font-medium text-zinc-200 truncate w-full">{page.title}</div>
                            <div className="text-[11px] text-zinc-500 mt-1 flex items-center gap-1">
                                {page.section === 'workspace' ? <Layout size={10}/> : <Lock size={10}/>}
                                {page.section === 'workspace' ? 'Workspace' : 'Private'}
                            </div>
                        </div>
                    </div>
                    ))}
                </div>
            </section>

            <section>
                <div className="flex items-center gap-2 mb-5 text-zinc-300 opacity-60">
                    <Activity size={16} className="text-zinc-400 w-[18px] h-[18px]" />
                    <h2 className="text-lg font-light tracking-wide">Today</h2>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <EventCard title="Engineering Sync" time="10:00 AM • Zoom" color="bg-blue-500" />
                    <EventCard title="Design Review" time="2:00 PM • Room A" color="bg-orange-500" />
                </div>
            </section>
        </div>

      </div>

      <div className="md:hidden fixed bottom-[90px] left-4 right-4 z-50 flex flex-col items-center">
         <MobileInputBox 
            inputValue={inputValue}
            setInputValue={setInputValue}
            handleAskAI={handleAskAI}
            showMobileAttachments={showMobileAttachments}
            setShowMobileAttachments={setShowMobileAttachments}
            compact={false}
            onAttach={handleAttach}
            attachments={attachments}
            onRemoveAttachment={handleRemoveAttachment}
            selectedModel={selectedModel}
            onSelectModel={setSelectedModel}
            activeSources={activeSources}
            onToggleSource={handleToggleSource}
            activeInternalIds={activeInternalIds}
            onToggleInternalId={handleToggleInternalId}
            aiState={aiState}
            onOpenLiveMode={onOpenLiveMode}
            onCapabilitySelect={handleCapabilitySelect}
            integrations={integrations}
            onOpenSettings={onOpenSettings}
            pages={pages}
            isCompact={false} // Force standard in dashboard
            allowEdits={allowEdits}
            setAllowEdits={setAllowEdits}
         />
      </div>
    </div>
  );
};

export default Dashboard;