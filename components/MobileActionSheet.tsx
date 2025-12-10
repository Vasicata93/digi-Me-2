
import React from 'react';
import { FileText, CheckSquare, Mic, PenTool, Camera, ShoppingCart } from 'lucide-react';

interface MobileActionSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onAction: (action: string) => void;
}

const MobileActionSheet: React.FC<MobileActionSheetProps> = ({ isOpen, onClose, onAction }) => {
  if (!isOpen) return null;

  return (
    <>
      <div 
        className="fixed inset-0 bg-black/60 z-[60] backdrop-blur-sm animate-in fade-in duration-300" 
        onClick={onClose}
      />
      <div className="fixed bottom-0 left-0 right-0 z-[70] bg-[#121212]/95 backdrop-blur-3xl rounded-t-[32px] border-t border-white/10 p-6 pb-12 animate-in slide-in-from-bottom duration-300 shadow-2xl">
        {/* Drag Handle */}
        <div className="w-12 h-1.5 bg-zinc-700/50 rounded-full mx-auto mb-8" />
        
        <div className="grid grid-cols-2 gap-3 md:gap-4">
          <ActionButton 
            icon={<FileText size={24} className="text-white" />} 
            label="New Page" 
            desc="Start writing"
            gradient="from-blue-500 to-blue-600"
            onClick={() => onAction('new_page')} 
          />
          <ActionButton 
            icon={<CheckSquare size={24} className="text-white" />} 
            label="To-Do" 
            desc="Quick task"
            gradient="from-emerald-500 to-emerald-600"
            onClick={() => onAction('todo')} 
          />
          <ActionButton 
            icon={<Camera size={24} className="text-white" />} 
            label="Camera" 
            desc="Take photo"
            gradient="from-pink-500 to-rose-500"
            onClick={() => onAction('camera')} 
          />
          <ActionButton 
            icon={<ShoppingCart size={24} className="text-white" />} 
            label="Shopping" 
            desc="Grocery list"
            gradient="from-yellow-500 to-amber-600"
            onClick={() => onAction('shopping')} 
          />
          <ActionButton 
            icon={<Mic size={24} className="text-white" />} 
            label="Audio Note" 
            desc="Record voice"
            gradient="from-orange-500 to-red-500"
            onClick={() => onAction('audio')} 
          />
          <ActionButton 
            icon={<PenTool size={24} className="text-white" />} 
            label="Sketch" 
            desc="Draw details"
            gradient="from-violet-500 to-purple-600"
            onClick={() => onAction('sketch')} 
          />
        </div>
      </div>
    </>
  );
};

const ActionButton: React.FC<{ 
  icon: React.ReactNode, 
  label: string, 
  desc: string, 
  gradient: string,
  onClick: () => void 
}> = ({ icon, label, desc, gradient, onClick }) => (
  <button 
    onClick={onClick}
    className="group relative flex flex-col items-start p-4 bg-[#1c1c1e] rounded-3xl border border-white/5 active:scale-[0.98] transition-all duration-200 overflow-hidden hover:bg-[#252527] hover:border-white/10 hover:shadow-lg hover:shadow-black/20 w-full text-left"
  >
     {/* Hover Glow */}
    <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-300`} />
    
    <div className={`mb-3 p-3 rounded-2xl bg-gradient-to-br ${gradient} shadow-lg shadow-black/20 group-hover:scale-105 transition-transform duration-300 ring-1 ring-white/10`}>
        {icon}
    </div>
    
    <div className="relative z-10">
        <div className="text-[15px] font-bold text-zinc-100 mb-0.5 tracking-tight">{label}</div>
        <div className="text-[11px] font-medium text-zinc-500">{desc}</div>
    </div>
  </button>
);

export default MobileActionSheet;
