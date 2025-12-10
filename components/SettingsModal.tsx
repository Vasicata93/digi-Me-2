
import React, { useState, useRef, useEffect } from 'react';
import { 
  X, User, Moon, Sun, Monitor, Globe, Shield, 
  Cpu, HardDrive, Key, LogOut, ChevronRight, Check,
  CreditCard, Bell, Smartphone, Menu, ExternalLink, Save,
  RefreshCw, Cloud, Download, AlertCircle, Eye, EyeOff, Loader2,
  Search, Wifi, Zap, Server, ChevronDown, Activity, Laptop, Trash2, Languages, Type,
  Network, Plug, Link as LinkIcon, Calendar, Mail, Github, MessageSquare, Database,
  Fingerprint, UserCog, Mic, Image as ImageIcon, Sparkles, Smile
} from 'lucide-react';
import { AIState, SettingsState, AIEngine, ModelTier, Page, IntegrationProvider, Integration } from '../types';
import { simulateModelDownload } from '../services/geminiService';
import { authenticateService, AVAILABLE_INTEGRATIONS } from '../services/integrationService';

interface SettingsModalProps {
  onClose: () => void;
  aiState: AIState;
  setAiState: React.Dispatch<React.SetStateAction<AIState>>;
  settings: SettingsState;
  setSettings: React.Dispatch<React.SetStateAction<SettingsState>>;
  pages: Page[];
}

type TabId = 'profile' | 'account' | 'appearance' | 'integrations' | 'ai' | 'notifications' | 'data' | 'ai_identity';

// --- Local Model Data ---
const AVAILABLE_QUANTIZED_MODELS = [
    { id: 'phi-3-mini-4k-instruct', name: 'Phi-3 Mini', params: '3.8B', size: '2.3 GB', desc: 'Microsoft. High reasoning, low resource.' },
    { id: 'meta-llama-3-8b-instruct', name: 'Llama 3', params: '8B', size: '4.7 GB', desc: 'Meta. The standard for local 8B models.' },
    { id: 'gemma-2b-it', name: 'Gemma 2B', params: '2B', size: '1.4 GB', desc: 'Google. Ultra-lightweight, fast.' },
    { id: 'mistral-7b-instruct-v0.3', name: 'Mistral 7B', params: '7B', size: '4.1 GB', desc: 'Mistral AI. Balanced performance.' },
];

// --- Reusable UI Components ---

const SectionTitle = ({ children, className = '' }: { children?: React.ReactNode, className?: string }) => (
  <h3 className={`text-[11px] font-semibold text-zinc-500 uppercase tracking-wider px-3 mb-2 mt-6 first:mt-2 select-none ${className}`}>
    {children}
  </h3>
);

const SettingRow = ({ label, desc, children, className = '', danger }: { label: string, desc?: string, children?: React.ReactNode, className?: string, danger?: boolean }) => (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between py-3 px-1 border-b border-zinc-800/50 last:border-0 ${className}`}>
        <div className="flex-1 pr-4">
            <div className={`text-sm font-medium ${danger ? 'text-red-400' : 'text-zinc-200'}`}>{label}</div>
            {desc && <div className="text-xs text-zinc-500 mt-0.5 leading-relaxed">{desc}</div>}
        </div>
        <div className="flex-shrink-0 flex items-center mt-3 sm:mt-0">
            {children}
        </div>
    </div>
);

const Toggle = ({ checked, onChange }: { checked: boolean, onChange: (val: boolean) => void }) => (
    <button 
        onClick={() => onChange(!checked)}
        className={`w-9 h-5 rounded-full relative transition-colors duration-200 ${checked ? 'bg-blue-600' : 'bg-zinc-700'}`}
    >
        <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform duration-200 shadow-sm ${checked ? 'left-[18px]' : 'left-0.5'}`}></div>
    </button>
);

const Input = ({ value, onChange, type = "text", placeholder, className = "" }: any) => (
    <input 
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`bg-[#202020] border border-zinc-700 rounded px-3 py-1.5 text-sm text-zinc-200 focus:border-blue-500 focus:outline-none transition-colors placeholder-zinc-600 ${className}`}
    />
);

const SettingsModal: React.FC<SettingsModalProps> = ({ onClose, aiState, setAiState, settings, setSettings, pages }) => {
  const [activeTab, setActiveTab] = useState<TabId>('profile'); 
  // Ensure default open state on mobile is true (showing menu)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(window.innerWidth < 768); 
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // -- Functionality States --
  const [passwordMode, setPasswordMode] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'checking' | 'connected' | 'failed' | 'idle'>('idle');
  const [discoveryLog, setDiscoveryLog] = useState<string[]>([]);
  const [processingIntegration, setProcessingIntegration] = useState<string | null>(null);
  
  // -- Handlers --

  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false); // On mobile, clicking a tab hides menu and shows content
  };

  const getTabLabel = (id: TabId) => {
      switch(id) {
          case 'profile': return 'My Profile';
          case 'account': return 'Security';
          case 'appearance': return 'Appearance';
          case 'integrations': return 'Integrations';
          case 'notifications': return 'Notifications';
          case 'data': return 'Data & Storage';
          case 'ai_identity': return 'AI Identity';
          case 'ai': return 'Models & Engines';
          default: return id;
      }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
           setSettings(prev => ({ 
               ...prev, 
               profile: { ...prev.profile, avatarUrl: ev.target?.result as string }
           }));
        };
        reader.readAsDataURL(file);
    }
  };

  // --- Integration Logic ---
  const toggleIntegration = async (provider: IntegrationProvider) => {
      const integration = settings.integrations.find(i => i.id === provider);
      const isConnected = integration?.isConnected;

      if (isConnected) {
          // Disconnect
          if (confirm(`Disconnect ${integration?.name}? This will revoke access.`)) {
              setSettings(s => ({
                  ...s,
                  integrations: s.integrations.map(i => i.id === provider ? { ...i, isConnected: false } : i)
              }));
          }
      } else {
          // Connect
          setProcessingIntegration(provider);
          const success = await authenticateService(provider);
          setProcessingIntegration(null);
          
          if (success) {
              setSettings(s => ({
                  ...s,
                  integrations: s.integrations.map(i => i.id === provider ? { ...i, isConnected: true, connectedAt: Date.now() } : i)
              }));
          } else {
              alert("Connection failed. Pop-up might have been blocked.");
          }
      }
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

  // --- Auto Discovery Logic (AI) ---
  const checkConnection = async (url: string) => {
      setConnectionStatus('checking');
      setDiscoveryLog([]);
      try {
          const controller = new AbortController();
          setTimeout(() => controller.abort(), 2000);
          const res = await fetch(url, { signal: controller.signal }).catch(() => { throw new Error("Failed"); });
          
          if (res.ok || res.status === 200) {
               setConnectionStatus('connected');
          } else {
               throw new Error("Invalid Status");
          }
      } catch (e) {
          setConnectionStatus('failed');
      }
  };

  const handleDownloadModel = async (modelId: string) => {
      setAiState(prev => ({
        ...prev,
        localModels: [...prev.localModels.filter(m => m.id !== modelId), {
            id: modelId,
            name: AVAILABLE_QUANTIZED_MODELS.find(m => m.id === modelId)?.name || modelId,
            description: '',
            tier: ModelTier.BASIC,
            parameterCount: '7B',
            quantization: '4-bit',
            sizeBytes: 0,
            ramUsage: '',
            isInstalled: false,
            isDownloading: true,
            downloadProgress: 0
        }]
      }));
  
      await simulateModelDownload(modelId, (progress) => {
        setAiState(prev => ({
          ...prev,
          localModels: prev.localModels.map(m => m.id === modelId ? { ...m, downloadProgress: progress } : m)
        }));
      });
  
      setAiState(prev => ({
        ...prev,
        localModels: prev.localModels.map(m => m.id === modelId ? { ...m, isDownloading: false, isInstalled: true, downloadProgress: 100 } : m)
      }));
  };

  const handleExportData = () => {
      const dataStr = JSON.stringify({ settings, pages, aiState }, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', `uilder_backup_${new Date().toISOString().slice(0,10)}.json`);
      linkElement.click();
  };

  const clearCache = () => {
      if(window.confirm("Are you sure you want to clear local cache? This might log you out.")) {
          localStorage.clear();
          window.location.reload();
      }
  };

  // --- Sidebar Component ---
  const SidebarItem = ({ id, icon, label }: { id: TabId, icon: React.ReactNode, label: string }) => (
    <button
      onClick={() => handleTabChange(id)}
      className={`w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-sm transition-colors mb-0.5
        ${activeTab === id 
          ? 'bg-[#373737] text-zinc-100 font-medium' 
          : 'text-zinc-400 hover:bg-[#2f2f2f] hover:text-zinc-300'
        }
      `}
    >
      <span className="opacity-80">{icon}</span>
      <span>{label}</span>
      <ChevronRight className="md:hidden ml-auto opacity-50" size={16} />
    </button>
  );

  // --- AI Provider Card Component ---
  const ProviderCard = ({ 
      id, title, desc, icon, active, onClick, children 
  }: { 
      id: AIEngine, title: string, desc: string, icon: React.ReactNode, active: boolean, onClick: () => void, children?: React.ReactNode 
  }) => (
      <div 
        className={`border rounded-lg mb-3 transition-all ${active ? 'bg-[#202020] border-blue-500/50 shadow-md' : 'bg-transparent border-zinc-800 hover:border-zinc-700'}`}
      >
          <div 
            onClick={onClick}
            className="flex items-start gap-3 p-4 cursor-pointer"
          >
              <div className={`mt-0.5 ${active ? 'text-blue-400' : 'text-zinc-500'}`}>{icon}</div>
              <div className="flex-1">
                  <div className="flex items-center justify-between">
                      <div className={`text-sm font-medium ${active ? 'text-zinc-100' : 'text-zinc-400'}`}>{title}</div>
                      <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${active ? 'border-blue-500 bg-blue-500' : 'border-zinc-600'}`}>
                          {active && <Check size={10} className="text-white" />}
                      </div>
                  </div>
                  <div className="text-xs text-zinc-500 mt-1">{desc}</div>
              </div>
          </div>
          {active && children && (
              <div className="px-4 pb-4 pt-0 animate-in slide-in-from-top-2 duration-200">
                  <div className="h-px bg-zinc-800 mb-4"></div>
                  {children}
              </div>
          )}
      </div>
  );

  return (
    <div className="fixed inset-0 bg-black/70 z-[100] flex items-center justify-center animate-in fade-in duration-200 backdrop-blur-sm p-0">
      <div className="w-full h-full md:w-[900px] md:h-[85vh] md:max-h-[700px] bg-[#191919] md:rounded-xl shadow-2xl flex flex-col md:flex-row overflow-hidden border-0 md:border md:border-zinc-800 relative font-sans">
        
        {/* --- LEFT SIDEBAR --- */}
        <div className={`
            flex-shrink-0 w-full md:w-60 bg-[#202020] border-r border-zinc-800 flex flex-col
            ${isMobileMenuOpen ? 'block' : 'hidden md:flex'}
        `}>
            {/* Header / User Select */}
            <div className="p-4 mb-2">
                <div className="flex items-center gap-3 px-2 py-2 rounded hover:bg-[#2f2f2f] cursor-pointer transition-colors group select-none">
                    <div className="w-8 h-8 rounded bg-zinc-700 overflow-hidden flex items-center justify-center text-xs border border-zinc-600 group-hover:border-zinc-500 text-zinc-300">
                        {settings.profile.avatarUrl ? <img src={settings.profile.avatarUrl} className="w-full h-full object-cover"/> : settings.profile.fullName.charAt(0)}
                    </div>
                    <div className="text-sm font-medium text-zinc-200 truncate flex-1">{settings.profile.fullName}</div>
                    <ChevronDown size={14} className="text-zinc-500" />
                </div>
            </div>

            {/* Menu Items - RESTRUCTURED */}
            <div className="flex-1 overflow-y-auto px-2 pb-4 scrollbar-thin scrollbar-thumb-zinc-700">
                
                {/* 1. User & Account Section */}
                <SectionTitle>User</SectionTitle>
                <SidebarItem id="profile" icon={<User size={16}/>} label="My Profile" />
                <SidebarItem id="account" icon={<Shield size={16}/>} label="Security" />
                <SidebarItem id="notifications" icon={<Bell size={16}/>} label="Notifications" />

                {/* 2. Workspace & App Section */}
                <SectionTitle>Workspace</SectionTitle>
                <SidebarItem id="appearance" icon={<Monitor size={16}/>} label="Appearance" />
                <SidebarItem id="integrations" icon={<Plug size={16}/>} label="Integrations" />
                <SidebarItem id="data" icon={<Database size={16}/>} label="Data & Storage" />
                
                {/* 3. Intelligence Section */}
                <SectionTitle>Intelligence</SectionTitle>
                <SidebarItem id="ai_identity" icon={<Fingerprint size={16}/>} label="AI Identity" />
                <SidebarItem id="ai" icon={<Cpu size={16}/>} label="Models & Engines" />
            </div>

            <div className="md:hidden p-4 border-t border-zinc-800">
                <button onClick={onClose} className="w-full py-3 bg-zinc-800 rounded-lg text-zinc-300 font-medium border border-zinc-700">
                    Done
                </button>
            </div>
        </div>

        {/* --- RIGHT CONTENT --- */}
        <div className={`
            flex-1 bg-[#191919] flex flex-col min-h-0 relative
            ${!isMobileMenuOpen ? 'block' : 'hidden md:flex'}
        `}>
            {/* Desktop Close */}
            <button 
                onClick={onClose} 
                className="hidden md:flex absolute top-4 right-4 text-zinc-500 hover:text-zinc-200 transition-colors z-50 p-2 hover:bg-zinc-800 rounded-lg"
            >
                <X size={20} strokeWidth={2} />
            </button>

            {/* Mobile Header */}
            <div className="md:hidden flex items-center gap-2 p-4 border-b border-zinc-800 bg-[#191919]">
                <button onClick={() => setIsMobileMenuOpen(true)} className="text-zinc-400 p-1">
                    <ChevronRight size={20} className="rotate-180" />
                </button>
                <span className="font-semibold text-zinc-200 capitalize">{getTabLabel(activeTab)}</span>
            </div>

            {/* Content Scroll Area */}
            <div className="flex-1 overflow-y-auto p-6 md:px-12 md:py-10 scrollbar-thin scrollbar-thumb-zinc-800">
                
                {/* === AI IDENTITY TAB === */}
                {activeTab === 'ai_identity' && (
                    <AIIdentityView settings={settings} setSettings={setSettings} />
                )}

                {/* 1. MY PROFILE */}
                {activeTab === 'profile' && (
                    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 max-w-2xl">
                        <h2 className="text-xl font-bold text-white mb-1">My Profile</h2>
                        <p className="text-sm text-zinc-500 mb-8 pb-4 border-b border-zinc-800">Manage your personal information and how others see you.</p>
                        
                        <div className="flex items-start gap-6 mb-8">
                             <div 
                                onClick={() => avatarInputRef.current?.click()}
                                className="group relative w-24 h-24 rounded-full bg-zinc-800 flex items-center justify-center overflow-hidden cursor-pointer hover:ring-2 hover:ring-zinc-600 transition-all border border-zinc-700"
                             >
                                 {settings.profile.avatarUrl ? (
                                     <img src={settings.profile.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                                 ) : (
                                     <span className="text-3xl text-zinc-500 font-medium">{settings.profile.fullName.charAt(0)}</span>
                                 )}
                                 <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                     <div className="text-xs text-white font-medium">Change</div>
                                 </div>
                                 <input ref={avatarInputRef} type="file" className="hidden" accept="image/*" onChange={handleAvatarUpload} />
                             </div>
                             <div className="flex-1 pt-2">
                                 <div className="text-sm font-medium text-zinc-300 mb-1">Profile Photo</div>
                                 <p className="text-xs text-zinc-500 leading-relaxed">Recommended 400x400px. Supports JPG, PNG.</p>
                             </div>
                        </div>

                        <SectionTitle>Personal Information</SectionTitle>
                        <SettingRow label="Preferred Name">
                            <Input 
                                value={settings.profile.fullName} 
                                onChange={(e: any) => setSettings(s => ({...s, profile: {...s.profile, fullName: e.target.value}}))}
                                className="w-64"
                            />
                        </SettingRow>
                        <SettingRow label="Role / Job Title" desc="Visible in team workspace">
                             <Input 
                                value={settings.profile.role} 
                                onChange={(e: any) => setSettings(s => ({...s, profile: {...s.profile, role: e.target.value}}))}
                                className="w-64"
                                placeholder="e.g. Designer"
                            />
                        </SettingRow>
                        <SettingRow label="Email" desc="Contact support to change email">
                             <span className="text-sm text-zinc-400 font-mono px-3 py-1.5 bg-[#202020] rounded border border-zinc-800">{settings.profile.email}</span>
                        </SettingRow>
                    </div>
                )}

                {/* INTEGRATIONS TAB */}
                {activeTab === 'integrations' && (
                    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 max-w-2xl">
                        <div className="flex items-center gap-3 mb-1">
                             <h2 className="text-xl font-bold text-white">Integrations</h2>
                             <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-[10px] font-bold tracking-wide border border-blue-500/20">BETA</span>
                        </div>
                        <p className="text-sm text-zinc-500 mb-8 pb-4 border-b border-zinc-800">
                            Connect external tools to enable AI actions like "Create Event" or "Send Email".
                        </p>

                        <div className="grid grid-cols-1 gap-4">
                            {settings.integrations.map((integration) => (
                                <div key={integration.id} className="flex items-start gap-4 p-4 bg-[#202020] border border-zinc-800 rounded-xl hover:border-zinc-700 transition-colors">
                                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${integration.isConnected ? 'bg-blue-500/10 text-blue-400' : 'bg-zinc-800 text-zinc-500'}`}>
                                        {getIntegrationIcon(integration.icon)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between mb-1">
                                            <div className="font-medium text-zinc-200">{integration.name}</div>
                                            {integration.isConnected && (
                                                <div className="flex items-center gap-1.5 text-[10px] font-medium text-green-500 bg-green-500/10 px-2 py-0.5 rounded-full border border-green-500/20">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                                                    CONNECTED
                                                </div>
                                            )}
                                        </div>
                                        <p className="text-xs text-zinc-500 mb-3">{integration.description}</p>
                                        
                                        <button 
                                            onClick={() => toggleIntegration(integration.id)}
                                            disabled={processingIntegration === integration.id}
                                            className={`
                                                px-3 py-1.5 rounded text-xs font-medium transition-all flex items-center gap-2
                                                ${integration.isConnected 
                                                    ? 'bg-zinc-800 text-zinc-400 hover:text-red-400 hover:bg-zinc-700' 
                                                    : 'bg-white text-black hover:bg-zinc-200 shadow-lg shadow-white/5'
                                                }
                                            `}
                                        >
                                            {processingIntegration === integration.id ? (
                                                <><Loader2 size={12} className="animate-spin" /> Connecting...</>
                                            ) : integration.isConnected ? (
                                                "Disconnect"
                                            ) : (
                                                "Connect"
                                            )}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* 2. SECURITY (ACCOUNT) */}
                {activeTab === 'account' && (
                    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 max-w-2xl">
                        <h2 className="text-xl font-bold text-white mb-1">Security</h2>
                        <p className="text-sm text-zinc-500 mb-8 pb-4 border-b border-zinc-800">Manage your password and security preferences.</p>

                        <SectionTitle>Login & Recovery</SectionTitle>
                        
                        {!passwordMode ? (
                            <SettingRow label="Password" desc="Last updated 3 months ago">
                                <button 
                                    onClick={() => setPasswordMode(true)}
                                    className="px-3 py-1.5 rounded border border-zinc-700 hover:bg-zinc-800 text-xs font-medium text-zinc-300 transition-colors"
                                >
                                    Change password
                                </button>
                            </SettingRow>
                        ) : (
                            <div className="bg-[#202020] border border-zinc-800 rounded-lg p-4 mb-4">
                                <h4 className="text-sm font-medium text-zinc-200 mb-4">Set a new password</h4>
                                <div className="space-y-3">
                                    <Input type="password" placeholder="Current password" className="w-full" />
                                    <Input type="password" placeholder="New password" className="w-full" />
                                    <Input type="password" placeholder="Confirm new password" className="w-full" />
                                    <div className="flex gap-2 mt-2">
                                        <button onClick={() => setPasswordMode(false)} className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded text-xs font-medium">Update</button>
                                        <button onClick={() => setPasswordMode(false)} className="px-3 py-1.5 text-zinc-400 hover:text-zinc-200 text-xs">Cancel</button>
                                    </div>
                                </div>
                            </div>
                        )}

                        <SettingRow label="2-Step Verification" desc="Add an additional layer of security">
                            <Toggle checked={settings.twoFactorEnabled} onChange={(v) => setSettings(s => ({...s, twoFactorEnabled: v}))} />
                        </SettingRow>

                        <SectionTitle>Active Sessions</SectionTitle>
                        <div className="space-y-2 mb-6">
                            <div className="flex items-center gap-4 p-3 rounded-lg bg-[#202020] border border-zinc-800/50">
                                <Laptop size={20} className="text-zinc-500" />
                                <div className="flex-1">
                                    <div className="text-sm text-zinc-200 font-medium">MacBook Pro <span className="text-green-500 text-[10px] ml-2 border border-green-500/30 bg-green-500/10 px-1.5 rounded-full font-bold">CURRENT</span></div>
                                    <div className="text-xs text-zinc-500">Bucharest, RO • Chrome</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-4 p-3 rounded-lg border border-zinc-800/30">
                                <Smartphone size={20} className="text-zinc-500" />
                                <div className="flex-1">
                                    <div className="text-sm text-zinc-300">iPhone 15 Pro</div>
                                    <div className="text-xs text-zinc-500">Bucharest, RO • App</div>
                                </div>
                                <button className="text-xs text-red-400 hover:text-red-300 border border-red-500/20 px-2 py-1 rounded hover:bg-red-500/10 transition-colors">Revoke</button>
                            </div>
                        </div>

                        <SectionTitle className="text-red-400/80">Danger Zone</SectionTitle>
                        <SettingRow label="Delete Account" desc="Permanently remove your account and all of its contents" danger>
                             <button className="px-3 py-1.5 rounded border border-red-500/30 hover:bg-red-500/10 text-xs font-medium text-red-400 transition-colors">
                                Delete my account
                            </button>
                        </SettingRow>
                    </div>
                )}

                {/* 3. APPEARANCE */}
                {activeTab === 'appearance' && (
                    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 max-w-2xl">
                        <h2 className="text-xl font-bold text-white mb-1">Appearance</h2>
                        <p className="text-sm text-zinc-500 mb-8 pb-4 border-b border-zinc-800">Customize the look and feel of your workspace.</p>

                        <SectionTitle>Theme Preferences</SectionTitle>
                        <div className="grid grid-cols-3 gap-3 mb-6">
                            {['Light', 'Dark', 'System'].map((t) => (
                                <button 
                                    key={t}
                                    onClick={() => setSettings(s => ({...s, theme: t.toLowerCase() as any}))}
                                    className={`
                                        flex flex-col items-center gap-2 p-3 rounded-lg border transition-all
                                        ${settings.theme === t.toLowerCase() 
                                            ? 'bg-blue-500/10 border-blue-500 text-blue-400 shadow-sm' 
                                            : 'bg-[#202020] border-zinc-800 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                                        }
                                    `}
                                >
                                    {t === 'Light' ? <Sun size={20} /> : t === 'Dark' ? <Moon size={20} /> : <Monitor size={20} />}
                                    <span className="text-xs font-medium">{t}</span>
                                </button>
                            ))}
                        </div>

                        <SectionTitle>Typography & Interface</SectionTitle>
                        <SettingRow label="Font Size" desc="Adjust text size across the application">
                             <div className="flex bg-[#202020] rounded-lg p-1 border border-zinc-800">
                                {['Small', 'Medium', 'Large'].map((s) => {
                                    const isActive = settings.fontSize === s.toLowerCase();
                                    return (
                                        <button 
                                            key={s}
                                            onClick={() => setSettings(st => ({...st, fontSize: s.toLowerCase() as any}))}
                                            className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                                                isActive 
                                                ? 'bg-zinc-600 text-white shadow-sm' 
                                                : 'text-zinc-500 hover:text-zinc-300'
                                            }`}
                                        >
                                            <span style={{ fontSize: s === 'Small' ? '12px' : s === 'Large' ? '16px' : '14px' }}>Aa</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </SettingRow>
                        
                        <SettingRow label="Language" desc="Change the UI language">
                            <button className="flex items-center gap-2 text-sm text-zinc-300 bg-[#202020] border border-zinc-800 px-3 py-1.5 rounded hover:bg-zinc-800 transition-colors">
                                <Globe size={14} /> English <ChevronDown size={12} className="opacity-50" />
                            </button>
                        </SettingRow>
                    </div>
                )}

                {/* 4. NOTIFICATIONS */}
                {activeTab === 'notifications' && (
                    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 max-w-2xl">
                        <h2 className="text-xl font-bold text-white mb-1">Notifications</h2>
                        <p className="text-sm text-zinc-500 mb-8 pb-4 border-b border-zinc-800">Choose what you want to be notified about.</p>

                        <SectionTitle>Email Notifications</SectionTitle>
                        <SettingRow label="Security Alerts" desc="Critical security updates and login attempts">
                             <Toggle checked={settings.notifications.emailSecurity} onChange={(v) => setSettings(s => ({...s, notifications: {...s.notifications, emailSecurity: v}}))} />
                        </SettingRow>
                        <SettingRow label="Marketing & Updates" desc="Feature announcements and tips">
                             <Toggle checked={settings.notifications.emailMarketing} onChange={(v) => setSettings(s => ({...s, notifications: {...s.notifications, emailMarketing: v}}))} />
                        </SettingRow>

                        <SectionTitle>Push Notifications</SectionTitle>
                        <SettingRow label="Desktop Push" desc="Receive notifications on your desktop">
                             <Toggle checked={settings.notifications.pushUpdates} onChange={(v) => setSettings(s => ({...s, notifications: {...s.notifications, pushUpdates: v}}))} />
                        </SettingRow>
                        <SettingRow label="Task Reminders" desc="Get notified when a task is due">
                             <Toggle checked={true} onChange={() => {}} />
                        </SettingRow>
                    </div>
                )}

                {/* 5. AI & MODELS (RESTRUCTURED) */}
                {activeTab === 'ai' && (
                    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 max-w-3xl">
                        <div className="flex items-center justify-between mb-1">
                            <h2 className="text-xl font-bold text-white">Models & Engines</h2>
                            {connectionStatus === 'checking' && <div className="text-xs text-blue-400 flex items-center gap-1"><Loader2 size={12} className="animate-spin"/> Checking...</div>}
                            {connectionStatus === 'connected' && <div className="text-xs text-green-400 flex items-center gap-1"><Check size={12}/> Connected</div>}
                        </div>
                        <p className="text-sm text-zinc-500 mb-8 pb-4 border-b border-zinc-800">Manage connections to Cloud and Local intelligence providers.</p>

                        {/* --- Cloud Providers Section --- */}
                        <SectionTitle>Cloud Providers</SectionTitle>
                        
                        <ProviderCard 
                            id={AIEngine.GEMINI}
                            title="Google Gemini"
                            desc="Fast, multimodal cloud model. Requires API Key."
                            icon={<Cpu size={20}/>}
                            active={aiState.activeEngine === AIEngine.GEMINI}
                            onClick={() => setAiState(s => ({ ...s, activeEngine: AIEngine.GEMINI }))}
                        >
                             <div className="space-y-3">
                                <label className="text-xs font-medium text-zinc-400 block mb-1">API Key</label>
                                <div className="flex gap-2">
                                    <Input 
                                        type="password" 
                                        placeholder="AIzaSy..." 
                                        value={aiState.geminiKey || ''} 
                                        onChange={(e:any) => setAiState(s=>({...s, geminiKey: e.target.value}))} 
                                        className="flex-1" 
                                    />
                                    <button className="px-3 py-1.5 bg-zinc-800 text-zinc-400 rounded text-xs border border-zinc-700 hover:text-white">Verify</button>
                                </div>
                                <div className="text-[10px] text-zinc-500">
                                    {!process.env.API_KEY && !aiState.geminiKey && <span className="text-yellow-500">Warning: No API Key detected.</span>}
                                    {process.env.API_KEY && <span className="text-green-500">System API Key detected.</span>}
                                </div>
                             </div>
                        </ProviderCard>

                        <ProviderCard 
                            id={AIEngine.OPEN_ROUTER}
                            title="OpenRouter"
                            desc="Aggregator for Claude, GPT-4, Llama 3 via API."
                            icon={<Network size={20}/>}
                            active={aiState.activeEngine === AIEngine.OPEN_ROUTER}
                            onClick={() => setAiState(s => ({ ...s, activeEngine: AIEngine.OPEN_ROUTER }))}
                        >
                            <div className="space-y-3">
                                <label className="text-xs font-medium text-zinc-400 block mb-1">OpenRouter Key</label>
                                <Input 
                                    type="password" 
                                    placeholder="sk-or-..." 
                                    value={aiState.openRouterKey || ''} 
                                    onChange={(e:any) => setAiState(s=>({...s, openRouterKey: e.target.value}))} 
                                    className="w-full" 
                                />
                            </div>
                        </ProviderCard>

                         {/* --- Local Providers Section --- */}
                        <SectionTitle>Local Inference</SectionTitle>

                        <ProviderCard 
                            id={AIEngine.OLLAMA}
                            title="Ollama"
                            desc="Run Llama 3, Phi-3, and Mistral locally."
                            icon={<HardDrive size={20}/>}
                            active={aiState.activeEngine === AIEngine.OLLAMA}
                            onClick={() => setAiState(s => ({ ...s, activeEngine: AIEngine.OLLAMA }))}
                        >
                            <div className="space-y-3">
                                <label className="text-xs font-medium text-zinc-400 block mb-1">Connection URL</label>
                                <div className="flex gap-2">
                                    <Input 
                                        value={aiState.ollamaUrl || 'http://127.0.0.1:11434'}
                                        onChange={(e:any) => setAiState(s => ({...s, ollamaUrl: e.target.value}))}
                                        className="flex-1 font-mono text-xs"
                                    />
                                    <button 
                                        onClick={() => checkConnection(aiState.ollamaUrl || 'http://127.0.0.1:11434')} 
                                        className="flex items-center gap-2 px-3 bg-blue-600 hover:bg-blue-500 text-white rounded text-xs font-medium transition-colors"
                                    >
                                        <RefreshCw size={12}/> Check
                                    </button>
                                </div>
                                {connectionStatus === 'failed' && (
                                     <div className="text-[10px] text-red-400 flex items-center gap-1">
                                         <AlertCircle size={10} /> Connection failed. Ensure Ollama is running and CORS is configured.
                                     </div>
                                )}
                            </div>
                        </ProviderCard>

                        <ProviderCard 
                            id={AIEngine.LM_STUDIO}
                            title="LM Studio"
                            desc="GUI for local LLMs. Standard port 1234."
                            icon={<Server size={20}/>}
                            active={aiState.activeEngine === AIEngine.LM_STUDIO}
                            onClick={() => setAiState(s => ({ ...s, activeEngine: AIEngine.LM_STUDIO }))}
                        >
                            <div className="space-y-3">
                                <label className="text-xs font-medium text-zinc-400 block mb-1">Base URL</label>
                                <Input 
                                    value={aiState.ollamaUrl || 'http://127.0.0.1:1234'} // Using same field for simplicity in this mock
                                    onChange={(e:any) => setAiState(s => ({...s, ollamaUrl: e.target.value}))}
                                    className="w-full font-mono text-xs"
                                    placeholder="http://127.0.0.1:1234"
                                />
                            </div>
                        </ProviderCard>

                        {/* --- Model Library (Always Visible) --- */}
                        <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="flex items-center justify-between mb-4">
                                <SectionTitle className="mt-0">Local Model Library</SectionTitle>
                                <button className="text-xs text-blue-400 hover:text-blue-300">Browse Registry</button>
                            </div>
                            
                            <div className="border border-zinc-800 rounded-lg overflow-hidden bg-[#1f1f22]">
                                <div className="grid grid-cols-12 gap-2 px-4 py-2 bg-[#252526] border-b border-zinc-800 text-[10px] uppercase font-semibold text-zinc-500">
                                    <div className="col-span-6">Model Name</div>
                                    <div className="col-span-3">Size</div>
                                    <div className="col-span-3 text-right">Action</div>
                                </div>
                                <div className="divide-y divide-zinc-800/50">
                                    {AVAILABLE_QUANTIZED_MODELS.map(model => {
                                        const installed = aiState.localModels.find(m => m.id === model.id);
                                        return (
                                            <div key={model.id} className="grid grid-cols-12 gap-2 px-4 py-3 items-center hover:bg-[#252525] transition-colors">
                                                <div className="col-span-6">
                                                    <div className="text-sm font-medium text-zinc-200">{model.name}</div>
                                                    <div className="text-[10px] text-zinc-500">{model.desc}</div>
                                                </div>
                                                <div className="col-span-3 text-xs text-zinc-500 font-mono">{model.size}</div>
                                                <div className="col-span-3 text-right">
                                                    {installed?.isInstalled ? (
                                                        <div className="flex items-center justify-end gap-1 text-[10px] text-green-500 font-medium bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded-full w-fit ml-auto">
                                                            <Check size={10} /> Installed
                                                        </div>
                                                    ) : installed?.isDownloading ? (
                                                            <div className="text-[10px] text-blue-400 font-medium flex items-center justify-end gap-2">
                                                                <Loader2 size={10} className="animate-spin"/>
                                                                {Math.round(installed.downloadProgress || 0)}%
                                                            </div>
                                                    ) : (
                                                        <button 
                                                            onClick={() => handleDownloadModel(model.id)} 
                                                            className="text-xs bg-zinc-800 border border-zinc-700 px-3 py-1.5 rounded hover:bg-zinc-700 hover:text-white text-zinc-300 transition-colors"
                                                        >
                                                            Download
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* 6. DATA & CONNECTIONS */}
                {activeTab === 'data' && (
                    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 max-w-2xl">
                        <h2 className="text-xl font-bold text-white mb-1">Data & Storage</h2>
                        <p className="text-sm text-zinc-500 mb-8 pb-4 border-b border-zinc-800">Manage your data exports and storage.</p>

                        <SectionTitle>Storage Usage</SectionTitle>
                        <div className="bg-[#202020] border border-zinc-800 rounded-lg p-4 mb-6">
                            <div className="flex justify-between text-xs text-zinc-400 mb-2 font-medium">
                                <span>120 MB Used</span>
                                <span>5 GB Total</span>
                            </div>
                            <div className="w-full h-2 bg-zinc-700 rounded-full overflow-hidden">
                                <div className="h-full bg-blue-600 w-[2%] rounded-full"></div>
                            </div>
                        </div>

                        <SectionTitle>Export Workspace</SectionTitle>
                        <SettingRow label="Export as JSON" desc="Full backup of all pages and settings">
                            <button onClick={handleExportData} className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium rounded border border-zinc-700 transition-colors">
                                <Download size={14} /> Export Backup
                            </button>
                        </SettingRow>
                        <SettingRow label="Export as Markdown" desc="Download pages as .md files (Coming soon)">
                            <button disabled className="px-3 py-1.5 bg-zinc-800/30 text-zinc-600 text-xs font-medium rounded border border-zinc-800 cursor-not-allowed">
                                Export
                            </button>
                        </SettingRow>

                        <SectionTitle className="text-red-400/80">Danger Zone</SectionTitle>
                        <SettingRow label="Clear Local Cache" desc="Removes temporary files and images" danger>
                            <button onClick={clearCache} className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-medium rounded border border-red-500/20 transition-colors">
                                Clear Cache
                            </button>
                        </SettingRow>
                    </div>
                )}

            </div>
        </div>
      </div>
    </div>
  );
};

// --- NEW COMPONENT: AI Identity View ---
const AIIdentityView: React.FC<{ settings: SettingsState; setSettings: React.Dispatch<React.SetStateAction<SettingsState>> }> = ({ settings, setSettings }) => {
    const [subTab, setSubTab] = useState<'profile' | 'personality' | 'avatar' | 'voice'>('profile');
    const { aiIdentity } = settings;
    const fileInputRef = useRef<HTMLInputElement>(null);
    const audioInputRef = useRef<HTMLInputElement>(null);

    const updateProfile = (key: keyof typeof aiIdentity.profile, value: string) => {
        setSettings(s => ({
            ...s,
            aiIdentity: { ...s.aiIdentity, profile: { ...s.aiIdentity.profile, [key]: value } }
        }));
    };

    const updatePersonality = (key: keyof typeof aiIdentity.personality, value: any) => {
         setSettings(s => ({
            ...s,
            aiIdentity: { ...s.aiIdentity, personality: { ...s.aiIdentity.personality, [key]: value } }
        }));
    };

    const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                setSettings(s => ({
                    ...s,
                    aiIdentity: { ...s.aiIdentity, avatar: { ...s.aiIdentity.avatar, enabled: true, imageUrl: ev.target?.result as string } }
                }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleVoiceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
         const file = e.target.files?.[0];
         if(file) {
            // Mock Upload
            alert("Voice sample uploaded. Processing cloning...");
             setSettings(s => ({
                ...s,
                aiIdentity: { ...s.aiIdentity, voice: { ...s.aiIdentity.voice, enabled: true, voiceId: 'cloned-voice-123' } }
            }));
         }
    };

    return (
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 max-w-3xl h-full flex flex-col">
            <div className="mb-6">
                <div className="flex items-center gap-3 mb-1">
                    <h2 className="text-xl font-bold text-white">AI Identity</h2>
                    <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 text-[10px] font-bold tracking-wide border border-purple-500/20">NEW</span>
                </div>
                <p className="text-sm text-zinc-500">Configure your personal digital avatar and how the AI interacts with you.</p>
            </div>

            {/* Sub-Tabs */}
            <div className="flex items-center gap-1 border-b border-zinc-800 mb-6 overflow-x-auto no-scrollbar">
                {[
                    { id: 'profile', label: 'Personal Profile', icon: <UserCog size={14}/> },
                    { id: 'personality', label: 'Personality & Style', icon: <Sparkles size={14}/> },
                    { id: 'avatar', label: 'Digital Avatar', icon: <ImageIcon size={14}/> },
                    { id: 'voice', label: 'Voice Clone', icon: <Mic size={14}/> },
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setSubTab(tab.id as any)}
                        className={`
                            flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap
                            ${subTab === tab.id ? 'border-purple-500 text-purple-400' : 'border-transparent text-zinc-500 hover:text-zinc-300'}
                        `}
                    >
                        {tab.icon}
                        {tab.label}
                    </button>
                ))}
            </div>

            <div className="flex-1 overflow-y-auto pb-10">
                {/* 1. PERSONAL PROFILE */}
                {subTab === 'profile' && (
                    <div className="space-y-6 animate-in fade-in">
                        <div className="p-4 bg-purple-500/5 border border-purple-500/20 rounded-lg text-xs text-purple-300">
                            This data is used as a persistent context for the AI. It helps the AI understand who you are, what you're working on, and how you learn best.
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-medium text-zinc-400 mb-1.5 block">Bio & Professional Context</label>
                                <textarea 
                                    value={aiIdentity.profile.bio}
                                    onChange={(e) => updateProfile('bio', e.target.value)}
                                    placeholder="I am a software engineer based in London. I work on fintech products..."
                                    className="w-full h-24 bg-[#202020] border border-zinc-800 rounded-lg p-3 text-sm text-zinc-200 outline-none focus:border-purple-500/50 resize-none"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-zinc-400 mb-1.5 block">Current Goals</label>
                                <textarea 
                                    value={aiIdentity.profile.goals}
                                    onChange={(e) => updateProfile('goals', e.target.value)}
                                    placeholder="- Launch my startup by Q4&#10;- Learn Rust programming&#10;- Improve public speaking"
                                    className="w-full h-24 bg-[#202020] border border-zinc-800 rounded-lg p-3 text-sm text-zinc-200 outline-none focus:border-purple-500/50 resize-none"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-medium text-zinc-400 mb-1.5 block">Learning Style</label>
                                    <select 
                                        value={aiIdentity.profile.learningStyle}
                                        onChange={(e) => updateProfile('learningStyle', e.target.value)}
                                        className="w-full bg-[#202020] border border-zinc-800 rounded-lg p-2.5 text-sm text-zinc-200 outline-none focus:border-purple-500/50"
                                    >
                                        <option value="Visual">Visual (Images, Diagrams)</option>
                                        <option value="Auditory">Auditory (Explanation, Voice)</option>
                                        <option value="Kinesthetic">Kinesthetic (Examples, Code)</option>
                                        <option value="Reading/Writing">Text-based (Detailed docs)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-xs font-medium text-zinc-400 mb-1.5 block">Main Interests</label>
                                    <Input 
                                        value={aiIdentity.profile.topics}
                                        onChange={(e: any) => updateProfile('topics', e.target.value)}
                                        placeholder="AI, Crypto, Design..."
                                        className="w-full py-2.5"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* 2. PERSONALITY & STYLE */}
                {subTab === 'personality' && (
                    <div className="space-y-6 animate-in fade-in">
                         <SectionTitle className="mt-0">Archetype</SectionTitle>
                         <div className="grid grid-cols-3 gap-3">
                            {['assistant', 'coach', 'friend', 'skeptic', 'wizard'].map((role) => (
                                <button
                                    key={role}
                                    onClick={() => updatePersonality('role', role)}
                                    className={`
                                        flex flex-col items-center gap-2 p-4 rounded-lg border transition-all
                                        ${aiIdentity.personality.role === role 
                                            ? 'bg-purple-500/10 border-purple-500 text-purple-400' 
                                            : 'bg-[#202020] border-zinc-800 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                                        }
                                    `}
                                >
                                    <span className="capitalize font-medium">{role}</span>
                                    <span className="text-[10px] text-center opacity-60">
                                        {role === 'assistant' ? 'Helpful & Professional' : 
                                         role === 'coach' ? 'Encouraging & Direct' :
                                         role === 'skeptic' ? 'Critical & Analytical' :
                                         role === 'wizard' ? 'Creative & Magical' : 'Casual & Supportive'}
                                    </span>
                                </button>
                            ))}
                         </div>

                         <SectionTitle>Tone & Delivery</SectionTitle>
                         <div className="space-y-6 bg-[#202020] border border-zinc-800 rounded-xl p-5">
                            <div>
                                <div className="flex justify-between mb-2">
                                    <span className="text-xs font-medium text-zinc-400">Tone</span>
                                    <span className="text-xs text-zinc-500">{aiIdentity.personality.tone < 50 ? 'Serious' : 'Fun'}</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="0" max="100" 
                                    value={aiIdentity.personality.tone} 
                                    onChange={(e) => updatePersonality('tone', parseInt(e.target.value))}
                                    className="w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                                />
                                <div className="flex justify-between mt-1 text-[10px] text-zinc-600">
                                    <span>Professional</span>
                                    <span>Casual</span>
                                </div>
                            </div>

                            <div>
                                <div className="flex justify-between mb-2">
                                    <span className="text-xs font-medium text-zinc-400">Verbosity</span>
                                    <span className="text-xs text-zinc-500">{aiIdentity.personality.verbosity < 50 ? 'Concise' : 'Detailed'}</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="0" max="100" 
                                    value={aiIdentity.personality.verbosity} 
                                    onChange={(e) => updatePersonality('verbosity', parseInt(e.target.value))}
                                    className="w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                                />
                                <div className="flex justify-between mt-1 text-[10px] text-zinc-600">
                                    <span>Brief</span>
                                    <span>Comprehensive</span>
                                </div>
                            </div>

                            <div className="flex items-center justify-between pt-2">
                                <span className="text-sm text-zinc-300">Use Emojis</span>
                                <Toggle checked={aiIdentity.personality.emojiUsage} onChange={(v) => updatePersonality('emojiUsage', v)} />
                            </div>
                         </div>
                    </div>
                )}

                {/* 3. DIGITAL AVATAR */}
                {subTab === 'avatar' && (
                    <div className="space-y-6 animate-in fade-in">
                        <div className="flex flex-col items-center justify-center p-8 bg-[#202020] border border-zinc-800 rounded-xl">
                             <div className="w-32 h-32 rounded-full bg-zinc-800 border-2 border-zinc-700 flex items-center justify-center overflow-hidden mb-4 relative group">
                                 {aiIdentity.avatar.imageUrl ? (
                                     <img src={aiIdentity.avatar.imageUrl} className="w-full h-full object-cover" />
                                 ) : (
                                     <UserCog size={48} className="text-zinc-600" />
                                 )}
                                 
                                 <div 
                                    onClick={() => fileInputRef.current?.click()}
                                    className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                                 >
                                     <span className="text-xs text-white font-medium">Upload</span>
                                 </div>
                             </div>
                             
                             <div className="flex gap-3">
                                <button 
                                    onClick={() => fileInputRef.current?.click()}
                                    className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-xs font-medium transition-colors border border-zinc-700"
                                >
                                    Upload Image
                                </button>
                                <button className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-medium transition-colors flex items-center gap-2">
                                    <Sparkles size={14} /> Generate AI Avatar
                                </button>
                             </div>
                             <input ref={fileInputRef} type="file" className="hidden" accept="image/*" onChange={handleAvatarUpload} />
                        </div>

                        <SectionTitle>Avatar Style</SectionTitle>
                        <div className="grid grid-cols-2 gap-4">
                             {['2d', '3d', 'realistic', 'pixel'].map((style) => (
                                 <div 
                                    key={style}
                                    onClick={() => setSettings(s => ({...s, aiIdentity: {...s.aiIdentity, avatar: {...s.aiIdentity.avatar, style: style as any}}}))}
                                    className={`
                                        p-3 rounded-lg border cursor-pointer transition-all flex items-center gap-3
                                        ${aiIdentity.avatar.style === style ? 'bg-purple-500/10 border-purple-500' : 'bg-[#202020] border-zinc-800 hover:border-zinc-700'}
                                    `}
                                 >
                                     <div className="w-8 h-8 rounded bg-zinc-800 flex items-center justify-center text-xs text-zinc-500 uppercase">{style.substring(0,2)}</div>
                                     <span className="text-sm text-zinc-300 capitalize">{style}</span>
                                     {aiIdentity.avatar.style === style && <Check size={14} className="ml-auto text-purple-400" />}
                                 </div>
                             ))}
                        </div>
                    </div>
                )}

                {/* 4. VOICE CLONE */}
                {subTab === 'voice' && (
                    <div className="space-y-6 animate-in fade-in">
                        <div className="flex items-center justify-between p-4 bg-gradient-to-r from-purple-900/20 to-blue-900/20 border border-purple-500/20 rounded-xl">
                             <div>
                                 <h4 className="text-sm font-bold text-white mb-1">Voice Cloning</h4>
                                 <p className="text-xs text-zinc-400">Clone your voice for AI responses. Requires ~1 min sample.</p>
                             </div>
                             <Toggle 
                                checked={aiIdentity.voice.enabled} 
                                onChange={(v) => setSettings(s => ({...s, aiIdentity: {...s.aiIdentity, voice: {...s.aiIdentity.voice, enabled: v}}}))} 
                             />
                        </div>

                        {aiIdentity.voice.enabled && (
                            <div className="space-y-6 animate-in slide-in-from-top-2">
                                <div className="bg-[#202020] border border-zinc-800 rounded-xl p-6 text-center border-dashed">
                                    <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center mx-auto mb-4 text-zinc-500">
                                        <Mic size={24} />
                                    </div>
                                    <h5 className="text-sm font-medium text-zinc-200 mb-2">Record or Upload Sample</h5>
                                    <p className="text-xs text-zinc-500 mb-6 max-w-xs mx-auto">Please read a paragraph of text clearly. The AI will learn your intonation and cadence.</p>
                                    
                                    <div className="flex justify-center gap-3">
                                        <button className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg text-xs font-medium transition-colors border border-red-500/20 flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div> Record
                                        </button>
                                        <button 
                                            onClick={() => audioInputRef.current?.click()}
                                            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-xs font-medium transition-colors border border-zinc-700"
                                        >
                                            Upload File
                                        </button>
                                    </div>
                                    <input ref={audioInputRef} type="file" accept="audio/*" className="hidden" onChange={handleVoiceUpload} />
                                    
                                    {aiIdentity.voice.voiceId && (
                                        <div className="mt-4 pt-4 border-t border-zinc-800 flex items-center justify-center gap-2 text-green-400 text-xs font-medium">
                                            <Check size={12} /> Voice Cloned Successfully
                                        </div>
                                    )}
                                </div>

                                <SectionTitle>Voice Settings</SectionTitle>
                                <div className="space-y-4">
                                     <SettingRow label="Auto-Detect Language" desc="Switch voice based on language (RO/EN/DE)">
                                         <Toggle checked={aiIdentity.voice.autoDetectLanguage} onChange={(v) => setSettings(s => ({...s, aiIdentity: {...s.aiIdentity, voice: {...s.aiIdentity.voice, autoDetectLanguage: v}}}))} />
                                     </SettingRow>

                                     <div>
                                        <div className="flex justify-between mb-2">
                                            <span className="text-xs font-medium text-zinc-400">Speed (Rate)</span>
                                            <span className="text-xs text-zinc-500">{aiIdentity.voice.stability}%</span>
                                        </div>
                                        <input 
                                            type="range" 
                                            min="0" max="100" 
                                            value={aiIdentity.voice.stability} 
                                            onChange={(e) => setSettings(s => ({...s, aiIdentity: {...s.aiIdentity, voice: {...s.aiIdentity.voice, stability: parseInt(e.target.value)}}}) )}
                                            className="w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <div className="flex justify-between mb-2">
                                            <span className="text-xs font-medium text-zinc-400">Pitch</span>
                                            <span className="text-xs text-zinc-500">{aiIdentity.voice.similarityBoost}%</span>
                                        </div>
                                        <input 
                                            type="range" 
                                            min="0" max="100" 
                                            value={aiIdentity.voice.similarityBoost} 
                                            onChange={(e) => setSettings(s => ({...s, aiIdentity: {...s.aiIdentity, voice: {...s.aiIdentity.voice, similarityBoost: parseInt(e.target.value)}}}) )}
                                            className="w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                                        />
                                    </div>
                                     <div>
                                        <div className="flex justify-between mb-2">
                                            <span className="text-xs font-medium text-zinc-400">Volume</span>
                                            <span className="text-xs text-zinc-500">{aiIdentity.voice.volume || 100}%</span>
                                        </div>
                                        <input 
                                            type="range" 
                                            min="0" max="100" 
                                            value={aiIdentity.voice.volume || 100} 
                                            onChange={(e) => setSettings(s => ({...s, aiIdentity: {...s.aiIdentity, voice: {...s.aiIdentity.voice, volume: parseInt(e.target.value)}}}) )}
                                            className="w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default SettingsModal;
