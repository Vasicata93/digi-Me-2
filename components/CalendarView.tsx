
import React, { useState } from 'react';
import { Page } from '../types';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon, Clock } from 'lucide-react';

interface CalendarViewProps {
  pages: Page[];
  onNavigate: (id: string) => void;
  onAddPage: (dateTimestamp: number) => void;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const CalendarView: React.FC<CalendarViewProps> = ({ pages, onNavigate, onAddPage }) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  // Helper functions
  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const isToday = (day: number) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    );
  };

  // Rendering logic
  const daysInMonth = getDaysInMonth(currentDate);
  const firstDay = getFirstDayOfMonth(currentDate);
  const totalSlots = Math.ceil((daysInMonth + firstDay) / 7) * 7;
  const days = Array.from({ length: totalSlots }, (_, i) => {
    const dayNumber = i - firstDay + 1;
    return dayNumber > 0 && dayNumber <= daysInMonth ? dayNumber : null;
  });

  // Filter pages for current month view
  const getEventsForDay = (day: number) => {
    if (!day) return [];
    const targetDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const startOfDay = targetDate.setHours(0, 0, 0, 0);
    const endOfDay = targetDate.setHours(23, 59, 59, 999);

    return pages.filter(p => {
        if (!p.scheduledAt || p.deletedAt) return false;
        // Simple range check
        return p.scheduledAt >= startOfDay && p.scheduledAt <= endOfDay;
    });
  };

  return (
    <div className="flex-1 h-full overflow-hidden bg-[#18181b] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-8 py-6 border-b border-zinc-800 bg-[#18181b]">
        <div className="flex items-center gap-4">
            <div className="p-2 rounded-lg bg-red-500/10 text-red-400">
                <CalendarIcon size={24} />
            </div>
            <h1 className="text-3xl font-bold text-zinc-100">
            {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
            </h1>
        </div>
        
        <div className="flex items-center gap-2">
            <button 
                onClick={goToToday}
                className="px-4 py-1.5 rounded-md text-sm font-medium bg-zinc-800 text-zinc-300 hover:bg-zinc-700 transition-colors mr-2"
            >
                Today
            </button>
            <div className="flex items-center bg-zinc-800 rounded-md border border-zinc-700">
                <button 
                    onClick={prevMonth}
                    className="p-1.5 hover:bg-zinc-700 rounded-l-md text-zinc-400 hover:text-zinc-200 transition-colors"
                >
                    <ChevronLeft size={20} />
                </button>
                <div className="w-px h-5 bg-zinc-700"></div>
                <button 
                    onClick={nextMonth}
                    className="p-1.5 hover:bg-zinc-700 rounded-r-md text-zinc-400 hover:text-zinc-200 transition-colors"
                >
                    <ChevronRight size={20} />
                </button>
            </div>
        </div>
      </div>

      {/* Grid Header */}
      <div className="grid grid-cols-7 border-b border-zinc-800 bg-[#1f1f22]">
        {DAYS.map(day => (
            <div key={day} className="py-2 text-center text-xs font-semibold text-zinc-500 uppercase tracking-wide">
                {day}
            </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="flex-1 grid grid-cols-7 grid-rows-5 md:grid-rows-auto auto-rows-fr bg-[#18181b]">
        {days.map((day, idx) => {
            const isDayToday = day ? isToday(day) : false;
            const events = day ? getEventsForDay(day) : [];

            return (
                <div 
                    key={idx}
                    onClick={() => {
                        if (day) {
                            const dateToCreate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
                            onAddPage(dateToCreate.getTime());
                        }
                    }}
                    className={`
                        min-h-[100px] border-b border-r border-zinc-800/50 p-2 relative group transition-colors
                        ${day ? 'hover:bg-zinc-800/20 cursor-pointer' : 'bg-zinc-900/30'}
                    `}
                >
                    {/* Date Number */}
                    {day && (
                        <div className="flex justify-between items-start mb-2">
                             <div className={`
                                w-7 h-7 flex items-center justify-center rounded-full text-sm font-medium
                                ${isDayToday ? 'bg-red-500 text-white shadow-lg shadow-red-500/20' : 'text-zinc-400'}
                            `}>
                                {day}
                            </div>
                            
                            {/* Hover Add Button */}
                            <button 
                                className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-zinc-700 text-zinc-500 hover:text-zinc-300 transition-all"
                                title="Add page"
                            >
                                <Plus size={14} />
                            </button>
                        </div>
                    )}

                    {/* Events List */}
                    <div className="space-y-1.5">
                        {events.map(event => (
                            <div 
                                key={event.id}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onNavigate(event.id);
                                }}
                                className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700/50 rounded flex items-center gap-2 cursor-pointer shadow-sm transition-all hover:scale-[1.02]"
                            >
                                <span className="text-xs">{event.icon || '📄'}</span>
                                <span className="text-xs text-zinc-300 truncate font-medium">{event.title}</span>
                                {event.scheduledAt && new Date(event.scheduledAt).getHours() !== 0 && (
                                     <span className="ml-auto text-[10px] text-zinc-500 flex items-center gap-0.5">
                                         <Clock size={8} />
                                         {new Date(event.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute:'2-digit' })}
                                     </span>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            );
        })}
      </div>
    </div>
  );
};

export default CalendarView;
