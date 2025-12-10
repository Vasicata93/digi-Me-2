
import React, { useState } from 'react';
import { Page, QuickAccessItem } from '../types';
import { Folder, Lock, FileText, Search, Check, X, Database, Calendar, Layout } from 'lucide-react';

interface MobileQuickAccessSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  pages: Page[];
  onSelect: (item: QuickAccessItem) => void;
  currentSlotLabel: string;
}

const MobileQuickAccessSelector: React.FC<MobileQuickAccessSelectorProps> = ({ 
  isOpen, onClose, pages, onSelect, currentSlotLabel 
}) => {
  const [search, setSearch] = useState('');

  if (!isOpen) return null;

  // Default Views
  const defaultOptions: QuickAccessItem[] = [
      { id: 'projects', label: 'Projects', type: 'view', iconName: 'Folder' },
      { id: 'private', label: 'Private', type: 'view', iconName: 'Lock' },
      { id: 'CALENDAR', label: 'Calendar', type: 'view', iconName: 'Calendar' },
      { id: 'DATABASE', label: 'Database', type: 'view', iconName: 'Database' },
  ];

  // Filter pages
  const pageOptions = pages
      .filter(p => !p.deletedAt && p.title.toLowerCase().includes(search.toLowerCase()))
      .map(p => ({
          id: p.id,
          label: p.title || 'Untitled',
          type: 'page' as const,
          iconName: 'FileText'
      }));

  const allOptions = [...defaultOptions, ...pageOptions];

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
        {/* Backdrop */}
        <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-md animate-in fade-in duration-300"
            onClick={onClose}
        />

        {/* Modal */}
        <div className="relative w-full sm:w-[400px] max-h-[85vh] bg-[#18181b] rounded-t-[32px] sm:rounded-3xl border-t sm:border border-white/10 shadow-2xl flex flex-col animate-in slide-in-from-bottom duration-300">
            
            <div className="flex items-center justify-between p-6 border-b border-white/5">
                <div>
                    <h3 className="text-white font-bold text-lg">Customize Slot</h3>
                    <p className="text-xs text-zinc-500 mt-0.5">Replacing <span className="text-zinc-300">"{currentSlotLabel}"</span></p>
                </div>
                <button 
                    onClick={onClose} 
                    className="p-2 bg-zinc-800/50 hover:bg-zinc-800 rounded-full text-zinc-400 transition-colors"
                >
                    <X size={20} />
                </button>
            </div>

            <div className="p-4 pb-2">
                <div className="relative group">
                    <Search size={18} className="absolute left-3 top-3 text-zinc-500 group-focus-within:text-white transition-colors" />
                    <input 
                        type="text" 
                        placeholder="Search for pages..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full bg-[#202022] border border-zinc-800 rounded-2xl pl-10 pr-4 py-3 text-sm text-zinc-200 outline-none focus:border-zinc-600 transition-colors"
                    />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {allOptions.map((item) => (
                    <button
                        key={item.id}
                        onClick={() => onSelect(item)}
                        className="w-full flex items-center gap-4 p-3 rounded-2xl hover:bg-white/5 active:bg-white/10 transition-colors text-left group"
                    >
                        <div className={`
                            w-12 h-12 rounded-xl flex items-center justify-center border transition-colors
                            ${currentSlotLabel === item.label 
                                ? 'bg-white text-black border-white' 
                                : 'bg-zinc-900 border-zinc-800 text-zinc-500 group-hover:text-zinc-300 group-hover:border-zinc-700'
                            }
                        `}>
                            {item.iconName === 'Folder' ? <Folder size={20}/> : 
                             item.iconName === 'Lock' ? <Lock size={20}/> : 
                             item.iconName === 'Calendar' ? <Calendar size={20}/> : 
                             item.iconName === 'Database' ? <Database size={20}/> : 
                             <FileText size={20}/>}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className={`text-base font-medium truncate ${currentSlotLabel === item.label ? 'text-white' : 'text-zinc-300'}`}>
                                {item.label}
                            </div>
                            <div className="text-[10px] text-zinc-600 font-medium uppercase tracking-wider">{item.type}</div>
                        </div>
                        {currentSlotLabel === item.label && (
                            <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center">
                                <Check size={14} className="text-white" />
                            </div>
                        )}
                    </button>
                ))}
            </div>
        </div>
    </div>
  );
};

export default MobileQuickAccessSelector;
