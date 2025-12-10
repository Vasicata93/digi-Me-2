
import React from 'react';
import { LogOut, User, Settings, Shield, CreditCard, ChevronRight } from 'lucide-react';

interface UserMenuProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  userEmail: string;
  userAvatar?: string;
  onLogout: () => void;
  onOpenSettings: () => void;
}

const UserMenu: React.FC<UserMenuProps> = ({ 
  isOpen, onClose, userName, userEmail, userAvatar, onLogout, onOpenSettings 
}) => {
  if (!isOpen) return null;

  return (
    <>
      <div 
        className="fixed inset-0 bg-black/60 z-[80] backdrop-blur-sm animate-in fade-in duration-200" 
        onClick={onClose}
      />
      <div className="fixed bottom-0 left-0 right-0 z-[90] bg-[#1F1F1F] rounded-t-[24px] pb-8 animate-in slide-in-from-bottom duration-300 shadow-[0_-8px_30px_rgba(0,0,0,0.6)] border-t border-zinc-800">
        
        {/* Drag Handle */}
        <div className="w-12 h-1 bg-zinc-700/50 rounded-full mx-auto mt-3 mb-6" />

        {/* Profile Section - Clean & Simple (Notion Style) */}
        <div className="px-6 mb-6">
           <div className="flex items-center gap-4">
               <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center overflow-hidden border border-zinc-700/50 shrink-0">
                   {userAvatar ? (
                       <img src={userAvatar} alt="User" className="w-full h-full object-cover" />
                   ) : (
                       <span className="text-lg font-medium text-zinc-400">{userName.charAt(0)}</span>
                   )}
               </div>
               <div className="min-w-0">
                   <div className="text-base font-semibold text-zinc-100 truncate">{userName}</div>
                   <div className="text-sm text-zinc-500 truncate">{userEmail}</div>
               </div>
           </div>
        </div>

        {/* Menu Items */}
        <div className="space-y-1 px-3">
            <MenuItem 
                icon={<User size={18} />} 
                label="Account Profile" 
                onClick={() => { onOpenSettings(); onClose(); }}
            />
            <MenuItem 
                icon={<Settings size={18} />} 
                label="App Settings" 
                onClick={() => { onOpenSettings(); onClose(); }}
            />
            <MenuItem 
                icon={<Shield size={18} />} 
                label="Security & Privacy" 
                onClick={() => { onOpenSettings(); onClose(); }}
            />
            <MenuItem 
                icon={<CreditCard size={18} />} 
                label="Subscription" 
                rightElement={
                    <span className="text-[10px] font-bold bg-blue-500 text-white px-2 py-0.5 rounded-full uppercase tracking-wider">UPGRADE</span>
                }
                onClick={() => {}}
            />
        </div>

        {/* Divider */}
        <div className="h-px bg-zinc-800/80 mx-6 my-4"></div>

        {/* Log Out - Simple Red Text */}
        <div className="px-3">
             <button 
                onClick={() => {
                    onClose();
                    setTimeout(onLogout, 300);
                }}
                className="w-full flex items-center gap-3.5 px-3 py-3 rounded-lg active:bg-red-500/10 transition-colors text-left"
            >
                <LogOut size={18} className="text-red-400" />
                <span className="text-sm font-medium text-red-400">Log Out</span>
            </button>
        </div>

      </div>
    </>
  );
};

const MenuItem: React.FC<{ 
    icon: React.ReactNode, 
    label: string, 
    onClick: () => void, 
    rightElement?: React.ReactNode 
}> = ({ icon, label, onClick, rightElement }) => (
    <button 
        onClick={onClick}
        className="w-full flex items-center gap-3.5 px-3 py-3 rounded-lg hover:bg-zinc-800/50 active:bg-zinc-800 transition-colors text-left group"
    >
        <div className="text-zinc-400 group-hover:text-zinc-300 transition-colors shrink-0">{icon}</div>
        <span className="flex-1 text-sm font-medium text-zinc-200">{label}</span>
        {rightElement}
        {!rightElement && <ChevronRight size={14} className="text-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity" />}
    </button>
);

export default UserMenu;
