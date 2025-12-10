
import React, { useRef } from 'react';
import { Home, Star, Folder, Lock, Plus, FileText, Layout, Shield, Database, Calendar } from 'lucide-react';
import { QuickAccessItem } from '../types';

interface MobileBottomBarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onOpenActionSheet: () => void;
  quickAccessItems: QuickAccessItem[];
  onCustomizeSlot: (slotIndex: number) => void;
}

const MobileBottomBar: React.FC<MobileBottomBarProps> = ({ 
  activeTab, 
  onTabChange, 
  onOpenActionSheet,
  quickAccessItems,
  onCustomizeSlot
}) => {
  
  // Helper to render icons dynamically
  const renderIcon = (name: string, isActive: boolean) => {
      const size = 24;
      const strokeWidth = isActive ? 2.5 : 1.5;
      switch(name) {
          case 'Folder': return <Folder size={size} strokeWidth={strokeWidth} />;
          case 'Lock': return <Lock size={size} strokeWidth={strokeWidth} />;
          case 'FileText': return <FileText size={size} strokeWidth={strokeWidth} />;
          case 'Layout': return <Layout size={size} strokeWidth={strokeWidth} />;
          case 'Shield': return <Shield size={size} strokeWidth={strokeWidth} />;
          case 'Database': return <Database size={size} strokeWidth={strokeWidth} />;
          case 'Calendar': return <Calendar size={size} strokeWidth={strokeWidth} />;
          default: return <FileText size={size} strokeWidth={strokeWidth} />;
      }
  };

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 h-[85px] bg-[#0c0c0c] border-t border-white/[0.06] rounded-t-[36px] flex items-center justify-between px-8 z-50 pb-4 shadow-[0_-5px_30px_rgba(0,0,0,0.6)]">
      
      {/* 1. Home (Fixed) */}
      <NavButton 
        icon={<Home size={24} strokeWidth={activeTab === 'home' ? 2.5 : 1.5} />} 
        label="Home" 
        active={activeTab === 'home'} 
        onClick={() => onTabChange('home')} 
      />

      {/* 2. Favorites (Fixed) */}
      <NavButton 
        icon={<Star size={24} strokeWidth={activeTab === 'favorites' ? 2.5 : 1.5} />} 
        label="Favorites" 
        active={activeTab === 'favorites'} 
        onClick={() => onTabChange('favorites')} 
      />
      
      {/* 3. Center Action Button - Updated: Inline & Elegant Glass Style */}
      <div className="flex items-center justify-center">
          <button 
            onClick={onOpenActionSheet}
            className="
              group flex items-center justify-center w-14 h-14 rounded-full 
              bg-white/[0.03] border border-white/[0.06] backdrop-blur-md
              text-zinc-500
              hover:bg-white/[0.06] hover:text-zinc-200 hover:border-white/10
              active:scale-95 transition-all duration-300
            "
          >
            <Plus size={26} strokeWidth={1.5} className="transition-transform duration-300 group-hover:rotate-90 opacity-80 group-hover:opacity-100" />
          </button>
      </div>

      {/* 4. Customizable Slot 1 */}
      <NavButton 
        icon={renderIcon(quickAccessItems[0].iconName || 'Folder', activeTab === quickAccessItems[0].id)} 
        label={quickAccessItems[0].label}
        active={activeTab === quickAccessItems[0].id} 
        onClick={() => onTabChange(quickAccessItems[0].id)}
        onLongPress={() => onCustomizeSlot(0)}
        customizable
      />

      {/* 5. Customizable Slot 2 */}
      <NavButton 
        icon={renderIcon(quickAccessItems[1].iconName || 'Lock', activeTab === quickAccessItems[1].id)} 
        label={quickAccessItems[1].label}
        active={activeTab === quickAccessItems[1].id} 
        onClick={() => onTabChange(quickAccessItems[1].id)} 
        onLongPress={() => onCustomizeSlot(1)}
        customizable
      />

    </div>
  );
};

const NavButton: React.FC<{ 
    icon: React.ReactNode, 
    label: string, 
    active: boolean, 
    onClick: () => void,
    onLongPress?: () => void,
    customizable?: boolean
}> = ({ icon, label, active, onClick, onLongPress, customizable }) => {
    // Use 'any' to avoid NodeJS.Timeout type issues in frontend environment
    const timerRef = useRef<any>(null);
    const isLongPress = useRef(false);

    const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
        isLongPress.current = false;
        timerRef.current = setTimeout(() => {
            isLongPress.current = true;
            if (onLongPress) {
                if (navigator.vibrate) navigator.vibrate(50);
                onLongPress();
            }
        }, 600); 
    };

    const handleTouchEnd = () => {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    };

    const handleClick = (e: React.MouseEvent) => {
        if (!isLongPress.current) {
            onClick();
        }
        isLongPress.current = false;
    };

    return (
        <button 
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onMouseDown={handleTouchStart}
            onMouseUp={handleTouchEnd}
            onMouseLeave={handleTouchEnd}
            onClick={handleClick}
            onContextMenu={(e) => e.preventDefault()}
            className="relative flex flex-col items-center justify-center w-14 h-full gap-1 group select-none touch-none"
        >
            <div className={`transition-all duration-300 ${active ? 'text-white scale-100' : 'text-zinc-600 group-hover:text-zinc-400'}`}>
                {icon}
            </div>
            
            {/* Active Indicator - Subtle Dot */}
            {active && (
                <div className="absolute top-2 right-2 w-1.5 h-1.5 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.8)] animate-in fade-in zoom-in"></div>
            )}
        </button>
    );
};

export default MobileBottomBar;
