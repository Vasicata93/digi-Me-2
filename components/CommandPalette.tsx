import React, { useState, useEffect, useRef } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import { Page } from '../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  pages: Page[];
  onNavigate: (id: string) => void;
}

const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, pages, onNavigate }) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredPages = pages.filter(p => 
    !p.deletedAt && p.title.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 5);

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-start justify-center pt-[20vh]" onClick={onClose}>
      <div 
        className="w-full max-w-lg bg-[#1f1f22] border border-zinc-700 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 mx-4"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-700">
          <Search size={20} className="text-zinc-400" />
          <input 
            ref={inputRef}
            type="text" 
            placeholder="Search pages..." 
            className="flex-1 bg-transparent outline-none text-zinc-200 placeholder-zinc-500 h-8"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <button onClick={onClose} className="text-xs px-2 py-1 bg-zinc-800 rounded text-zinc-400 hover:text-white">ESC</button>
        </div>
        
        <div className="max-h-[300px] overflow-y-auto p-2">
          {filteredPages.length > 0 ? (
            filteredPages.map(page => (
              <div 
                key={page.id}
                onClick={() => { onNavigate(page.id); onClose(); }}
                className="flex items-center justify-between p-3 hover:bg-zinc-800 rounded-lg cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg">{page.icon || '📄'}</span>
                  <div>
                     <div className="text-sm text-zinc-200 font-medium group-hover:text-blue-400 transition-colors">{page.title}</div>
                     <div className="text-xs text-zinc-500 capitalize">{page.section}</div>
                  </div>
                </div>
                <ArrowRight size={14} className="text-zinc-500 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            ))
          ) : (
             <div className="p-4 text-center text-zinc-500 text-sm">
                No results found.
             </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;