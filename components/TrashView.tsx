
import React from 'react';
import { Page } from '../types';
import { Trash, RefreshCw, XCircle } from 'lucide-react';

interface TrashViewProps {
  deletedPages: Page[];
  onRestore: (id: string) => void;
  onDeleteForever: (id: string) => void;
}

const TrashView: React.FC<TrashViewProps> = ({ deletedPages, onRestore, onDeleteForever }) => {
  return (
    <div className="flex-1 h-full overflow-y-auto bg-[#18181b] p-12 flex flex-col items-center">
      <div className="w-full max-w-4xl">
        <div className="flex items-center gap-3 mb-8 text-zinc-400">
          <Trash size={24} />
          <h1 className="text-2xl font-semibold text-zinc-200">Trash</h1>
        </div>

        {deletedPages.length === 0 ? (
          <div className="text-center text-zinc-500 mt-20">
            <p>Trash is empty.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2">
            <div className="flex items-center text-xs font-semibold text-zinc-500 border-b border-zinc-800 pb-2 px-4">
              <span className="flex-1">Page Name</span>
              <span className="w-32 text-right">Date Deleted</span>
              <span className="w-40 text-right">Actions</span>
            </div>
            {deletedPages.map(page => (
              <div key={page.id} className="flex items-center justify-between p-4 bg-[#1f1f22] border border-zinc-800 rounded-lg hover:border-zinc-700 transition-colors">
                <div className="flex items-center gap-3 flex-1 overflow-hidden">
                  <span className="text-xl">{page.icon || '📄'}</span>
                  <div className="flex flex-col truncate">
                    <span className="text-sm font-medium text-zinc-200 truncate">{page.title}</span>
                    <span className="text-xs text-zinc-500">Original location: {page.section}</span>
                  </div>
                </div>
                
                <div className="w-32 text-right text-xs text-zinc-500">
                    {page.deletedAt ? new Date(page.deletedAt).toLocaleDateString() : '-'}
                </div>

                <div className="w-40 flex justify-end gap-2">
                  <button 
                    onClick={() => onRestore(page.id)}
                    className="p-1.5 rounded hover:bg-zinc-700 text-blue-400 hover:text-blue-300 transition-colors"
                    title="Restore"
                  >
                    <RefreshCw size={16} />
                  </button>
                  <button 
                    onClick={() => onDeleteForever(page.id)}
                    className="p-1.5 rounded hover:bg-zinc-700 text-red-400 hover:text-red-300 transition-colors"
                    title="Delete Forever"
                  >
                    <XCircle size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TrashView;
