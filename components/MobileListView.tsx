
import React from 'react';
import { Page } from '../types';
import { ChevronRight, FileText } from 'lucide-react';

interface MobileListViewProps {
  title: string;
  pages: Page[];
  onNavigate: (id: string) => void;
}

const MobileListView: React.FC<MobileListViewProps> = ({ title, pages, onNavigate }) => {
  return (
    <div className="flex-1 bg-[#121212] p-3 overflow-y-auto pb-24 h-full">
      <h1 className="text-xl font-bold text-white mb-4 px-1">{title}</h1>
      <div className="space-y-2">
        {pages.length === 0 ? (
          <div className="text-zinc-500 text-center py-10 text-sm">No pages found.</div>
        ) : (
          pages.map(page => (
            <div 
              key={page.id}
              onClick={() => onNavigate(page.id)}
              className="flex items-center justify-between p-3 bg-[#1f1f22] border border-zinc-800/50 rounded-xl active:bg-zinc-800 transition-colors shadow-sm"
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="w-9 h-9 flex-shrink-0 bg-zinc-800/50 rounded-lg flex items-center justify-center text-lg border border-zinc-700/30">
                    {page.icon || <FileText size={16} className="text-zinc-500" />}
                </div>
                <div className="min-w-0">
                  <div className="text-zinc-200 text-sm font-medium truncate">{page.title || 'Untitled'}</div>
                  <div className="text-[10px] text-zinc-500">{new Date(page.updatedAt).toLocaleDateString()}</div>
                </div>
              </div>
              <ChevronRight size={16} className="text-zinc-600 flex-shrink-0" />
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default MobileListView;
