
import React, { useState, useRef } from 'react';
import { MediaItem, MediaType } from '../types';
import { 
  Database, Search, Upload, Filter, Grid, List, 
  Image as ImageIcon, FileText, Video, Link as LinkIcon, 
  MoreVertical, Download, Trash, ExternalLink, Plus
} from 'lucide-react';

interface DatabaseViewProps {
  items: MediaItem[];
  onAddItem: (item: MediaItem) => void;
  onDeleteItem: (id: string) => void;
}

const DatabaseView: React.FC<DatabaseViewProps> = ({ items, onAddItem, onDeleteItem }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<MediaType | 'all'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === 'all' || item.type === activeTab;
    return matchesSearch && matchesTab;
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      Array.from(files).forEach((file: File) => {
        const type = file.type.startsWith('image/') ? MediaType.IMAGE 
                   : file.type.startsWith('video/') ? MediaType.VIDEO
                   : MediaType.DOCUMENT;
        
        const newItem: MediaItem = {
            id: crypto.randomUUID(),
            type,
            name: file.name,
            size: (file.size / 1024 / 1024).toFixed(2) + ' MB',
            dateAdded: Date.now(),
            url: URL.createObjectURL(file) // For demo purposes
        };
        onAddItem(newItem);
      });
    }
  };

  const handleAddLink = () => {
      const url = prompt("Enter URL:");
      if (url) {
          const newItem: MediaItem = {
              id: crypto.randomUUID(),
              type: MediaType.LINK,
              name: url.replace(/^https?:\/\//, ''),
              url: url,
              dateAdded: Date.now(),
              size: '-'
          };
          onAddItem(newItem);
      }
  }

  const TabButton = ({ type, label, icon }: { type: MediaType | 'all', label: string, icon: React.ReactNode }) => (
      <button 
        onClick={() => setActiveTab(type)}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTab === type 
            ? 'bg-zinc-800 text-white shadow-sm' 
            : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
        }`}
      >
          {icon}
          <span className="hidden md:inline">{label}</span>
      </button>
  );

  return (
    <div className="flex-1 h-full overflow-hidden bg-[#18181b] flex flex-col">
       {/* Header */}
       <div className="flex flex-col md:flex-row md:items-center justify-between px-6 py-6 border-b border-zinc-800 gap-4">
           <div className="flex items-center gap-4">
               <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400">
                   <Database size={24} />
               </div>
               <div>
                   <h1 className="text-2xl font-bold text-zinc-100">Database</h1>
                   <p className="text-sm text-zinc-500">Manage assets, documents and links.</p>
               </div>
           </div>

           <div className="flex items-center gap-3">
               <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-blue-500/20"
               >
                   <Upload size={16} />
                   <span>Upload</span>
               </button>
               <input 
                  type="file" 
                  multiple 
                  ref={fileInputRef} 
                  className="hidden" 
                  onChange={handleFileUpload} 
               />
               
               <button 
                  onClick={handleAddLink}
                  className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-sm font-medium transition-colors border border-zinc-700"
               >
                   <Plus size={16} />
                   <span>Add Link</span>
               </button>
           </div>
       </div>

       {/* Toolbar */}
       <div className="flex flex-col md:flex-row md:items-center justify-between px-6 py-3 border-b border-zinc-800/50 gap-4 bg-[#1f1f22]">
           {/* Tabs */}
           <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                <TabButton type="all" label="All" icon={<Grid size={16}/>} />
                <TabButton type={MediaType.IMAGE} label="Images" icon={<ImageIcon size={16}/>} />
                <TabButton type={MediaType.VIDEO} label="Videos" icon={<Video size={16}/>} />
                <TabButton type={MediaType.DOCUMENT} label="Documents" icon={<FileText size={16}/>} />
                <TabButton type={MediaType.LINK} label="Links" icon={<LinkIcon size={16}/>} />
           </div>

           {/* Search & View Toggle */}
           <div className="flex items-center gap-3">
               <div className="relative group">
                   <Search size={16} className="absolute left-3 top-2.5 text-zinc-500 group-focus-within:text-zinc-300" />
                   <input 
                      type="text" 
                      placeholder="Search..." 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full md:w-64 bg-zinc-900 border border-zinc-700 rounded-lg pl-9 pr-4 py-2 text-sm text-zinc-200 outline-none focus:border-zinc-500 transition-colors"
                   />
               </div>
               
               <div className="flex items-center bg-zinc-900 rounded-lg border border-zinc-700 p-1">
                   <button 
                      onClick={() => setViewMode('grid')}
                      className={`p-1.5 rounded ${viewMode === 'grid' ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                   >
                       <Grid size={16} />
                   </button>
                   <button 
                      onClick={() => setViewMode('list')}
                      className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                   >
                       <List size={16} />
                   </button>
               </div>
           </div>
       </div>

       {/* Content Area */}
       <div className="flex-1 overflow-y-auto p-6">
           {filteredItems.length === 0 ? (
               <div className="flex flex-col items-center justify-center h-64 text-zinc-500">
                   <div className="w-16 h-16 rounded-2xl bg-zinc-800/50 flex items-center justify-center mb-4">
                       <Database size={32} className="opacity-50" />
                   </div>
                   <p className="text-lg font-medium">No items found</p>
                   <p className="text-sm">Upload files or add links to get started.</p>
               </div>
           ) : viewMode === 'grid' ? (
               <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                   {filteredItems.map(item => (
                       <div key={item.id} className="group relative bg-[#1f1f22] border border-zinc-800 rounded-xl overflow-hidden hover:border-zinc-600 transition-all hover:shadow-lg">
                           {/* Preview Area */}
                           <div className="aspect-square bg-zinc-900 flex items-center justify-center relative overflow-hidden">
                               {item.type === MediaType.IMAGE ? (
                                   <img src={item.url} alt={item.name} className="w-full h-full object-cover" />
                               ) : item.type === MediaType.VIDEO ? (
                                   <div className="relative w-full h-full flex items-center justify-center bg-black">
                                       <Video size={32} className="text-zinc-600" />
                                       <div className="absolute inset-0 bg-black/20"></div>
                                   </div>
                               ) : (
                                   <div className="text-zinc-700">
                                       {item.type === MediaType.DOCUMENT ? <FileText size={48} /> : <LinkIcon size={48} />}
                                   </div>
                               )}
                               
                               {/* Hover Actions */}
                               <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                   <button 
                                      onClick={() => onDeleteItem(item.id)}
                                      className="p-2 bg-red-500/20 hover:bg-red-500 text-red-400 hover:text-white rounded-full transition-colors"
                                   >
                                       <Trash size={16} />
                                   </button>
                                   <a 
                                      href={item.url} 
                                      target="_blank" 
                                      rel="noreferrer"
                                      className="p-2 bg-white/10 hover:bg-white text-white hover:text-black rounded-full transition-colors"
                                   >
                                       {item.type === MediaType.LINK ? <ExternalLink size={16}/> : <Download size={16} />}
                                   </a>
                               </div>
                           </div>
                           
                           {/* Info */}
                           <div className="p-3">
                               <div className="font-medium text-sm text-zinc-200 truncate" title={item.name}>{item.name}</div>
                               <div className="flex items-center justify-between mt-1 text-[10px] text-zinc-500">
                                   <span className="uppercase">{item.type}</span>
                                   <span>{item.size}</span>
                               </div>
                           </div>
                       </div>
                   ))}
               </div>
           ) : (
               <div className="flex flex-col gap-1">
                   <div className="flex items-center px-4 py-2 text-xs font-semibold text-zinc-500 uppercase">
                       <div className="flex-1">Name</div>
                       <div className="w-32">Type</div>
                       <div className="w-32">Size</div>
                       <div className="w-32">Date Added</div>
                       <div className="w-16"></div>
                   </div>
                   {filteredItems.map(item => (
                       <div key={item.id} className="group flex items-center px-4 py-3 bg-[#1f1f22] border border-zinc-800/50 rounded-lg hover:bg-zinc-800 transition-colors">
                            <div className="flex-1 flex items-center gap-3 overflow-hidden">
                                <div className="w-8 h-8 rounded bg-zinc-900 flex items-center justify-center text-zinc-500 flex-shrink-0">
                                    {item.type === MediaType.IMAGE ? <ImageIcon size={16}/> : 
                                     item.type === MediaType.VIDEO ? <Video size={16}/> : 
                                     item.type === MediaType.LINK ? <LinkIcon size={16}/> : <FileText size={16}/>}
                                </div>
                                <span className="text-sm font-medium text-zinc-200 truncate">{item.name}</span>
                            </div>
                            <div className="w-32 text-xs text-zinc-500 capitalize">{item.type}</div>
                            <div className="w-32 text-xs text-zinc-500">{item.size}</div>
                            <div className="w-32 text-xs text-zinc-500">{new Date(item.dateAdded).toLocaleDateString()}</div>
                            <div className="w-16 flex justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => onDeleteItem(item.id)} className="p-1.5 hover:bg-red-500/20 text-zinc-500 hover:text-red-400 rounded">
                                    <Trash size={14} />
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

export default DatabaseView;
