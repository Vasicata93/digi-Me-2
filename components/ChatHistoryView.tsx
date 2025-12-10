
import React from 'react';
import { MessageSquare, Trash } from 'lucide-react';

interface ChatSession {
  id: string;
  title: string;
  initialQuery?: string;
  messages: any[];
}

interface ChatHistoryViewProps {
  sessions: ChatSession[];
  onNavigate: (id: string) => void;
  onDeleteSession: (id: string) => void;
}

const ChatHistoryView: React.FC<ChatHistoryViewProps> = ({ sessions, onNavigate, onDeleteSession }) => {
  return (
    <div className="flex-1 h-full overflow-y-auto bg-[#18181b] p-8 flex flex-col items-center">
      <div className="w-full max-w-4xl">
        <div className="flex items-center gap-3 mb-8 text-zinc-400">
          <MessageSquare size={24} />
          <h1 className="text-2xl font-semibold text-zinc-200">Conversation History</h1>
        </div>

        {sessions.length === 0 ? (
          <div className="text-center text-zinc-500 mt-20">
            <p>No conversations yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2">
            {sessions.slice().reverse().map(session => (
              <div 
                key={session.id} 
                onClick={() => onNavigate(session.id)}
                className="flex items-center justify-between p-4 bg-[#1f1f22] border border-zinc-800 rounded-lg hover:border-zinc-700 hover:bg-zinc-800/50 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 flex-1 overflow-hidden">
                  <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400 shrink-0">
                    <MessageSquare size={20} />
                  </div>
                  <div className="flex flex-col truncate">
                    <span className="text-sm font-medium text-zinc-200 truncate">{session.title || 'Untitled Conversation'}</span>
                    <span className="text-xs text-zinc-500 flex items-center gap-1">
                        {session.messages.length} messages
                    </span>
                  </div>
                </div>
                
                <button 
                  onClick={(e) => { e.stopPropagation(); onDeleteSession(session.id); }}
                  className="p-2 rounded hover:bg-zinc-700 text-zinc-500 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                  title="Delete"
                >
                  <Trash size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatHistoryView;
