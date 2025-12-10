
import React, { useState, useRef, useEffect } from 'react';
import { Page, Block, BlockType, AIState } from '../types';
import { 
  Plus, GripVertical, Image as ImageIcon, CheckSquare, Type, 
  Trash, Heading1, Heading2, Heading3, List, Code, Check,
  Bot, Table, Database, Link as LinkIcon, Calendar, MapPin, BarChart3, 
  PieChart, GripHorizontal, Activity, Divide, FileText, ArrowUpRight,
  Video, File, PlayCircle, Download, Quote, Info, ArrowUp, ArrowDown,
  Upload, Globe, X, RefreshCw
} from 'lucide-react';
import { generateAIResponse } from '../services/geminiService';

interface EditorProps {
  page: Page;
  pages: Page[];
  onUpdatePage: (updatedPage: Page) => void;
  onNavigate: (id: string) => void;
  onCreateSubPage: (parentId: string) => string; // Returns new page ID
}

const Editor: React.FC<EditorProps> = ({ page, pages, onUpdatePage, onNavigate, onCreateSubPage }) => {
  const [title, setTitle] = useState(page.title);
  const [blocks, setBlocks] = useState<Block[]>(page.blocks);
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);
  
  // UX State: Focus Management
  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);

  // UX State: Drag and Drop
  const [draggedBlockIndex, setDraggedBlockIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  
  // Menu State for Slash Command
  const [activeMenuIndex, setActiveMenuIndex] = useState<number | null>(null);
  
  // File Input Ref for Cover
  const coverInputRef = useRef<HTMLInputElement>(null);

  // Debounce updates
  useEffect(() => {
    const timer = setTimeout(() => {
      onUpdatePage({
        ...page,
        title,
        blocks,
        updatedAt: Date.now()
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [title, blocks]);

  const updateBlock = (id: string, updates: Partial<Block>) => {
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b));
  };

  const addBlock = (index: number, type: BlockType = BlockType.TEXT, props: any = {}, openMenu: boolean = false) => {
      const newBlockId = crypto.randomUUID();
      const newBlock: Block = {
        id: newBlockId,
        type,
        content: '',
        props
      };
      const newBlocks = [...blocks];
      newBlocks.splice(index + 1, 0, newBlock);
      setBlocks(newBlocks);
      
      // Auto-focus the new block
      setFocusedBlockId(newBlockId);

      if (openMenu) {
          setActiveMenuIndex(index + 1);
      }
  };

  const deleteBlock = (index: number) => {
      if (blocks.length <= 0) return; 
      
      const prevBlock = blocks[index - 1];
      setBlocks(prev => prev.filter((_, i) => i !== index));

      // Focus previous block if exists
      if (prevBlock) {
          setFocusedBlockId(prevBlock.id);
      }
  };

  const moveBlock = (index: number, direction: 'up' | 'down') => {
      if ((direction === 'up' && index === 0) || (direction === 'down' && index === blocks.length - 1)) return;
      const newBlocks = [...blocks];
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      [newBlocks[index], newBlocks[targetIndex]] = [newBlocks[targetIndex], newBlocks[index]];
      setBlocks(newBlocks);
  };

  // --- Drag and Drop Handlers ---

  const handleDragStart = (index: number) => {
    setDraggedBlockIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault(); // Necessary to allow dropping
    if (draggedBlockIndex === index) return;
    setDragOverIndex(index);
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedBlockIndex === null) return;

    const newBlocks = [...blocks];
    const [draggedItem] = newBlocks.splice(draggedBlockIndex, 1);
    newBlocks.splice(targetIndex, 0, draggedItem);
    
    setBlocks(newBlocks);
    setDraggedBlockIndex(null);
    setDragOverIndex(null);
  };

  // --- Cover & Icon Logic ---

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
            if (ev.target?.result) {
                onUpdatePage({ ...page, coverImage: ev.target.result as string });
            }
        };
        reader.readAsDataURL(file);
    }
  };

  const handleRandomCover = () => {
    const gradients = [
        'linear-gradient(to right, #ff7e5f, #feb47b)',
        'linear-gradient(to right, #6a11cb, #2575fc)',
        'linear-gradient(to right, #00c6ff, #0072ff)',
        'linear-gradient(to right, #f83600, #f9d423)',
        'linear-gradient(to right, #4facfe, #00f2fe)'
    ];
    const random = gradients[Math.floor(Math.random() * gradients.length)];
    onUpdatePage({ ...page, coverImage: random });
  };

  // --- Block Menu Logic ---

  const handleMenuSelect = (type: BlockType) => {
      // Data initialization for complex blocks
      let initialProps = {};
      
      if (type === BlockType.TABLE) {
          initialProps = { tableData: [['Header 1', 'Header 2'], ['Cell 1', 'Cell 2']] };
      }

      // If replacing a block (e.g. from slash command on an empty block)
      if (activeMenuIndex !== null && blocks[activeMenuIndex]?.content === '/') {
          const currentBlock = blocks[activeMenuIndex];
          
          if (type === BlockType.PAGE_LINK) {
              const newPageId = onCreateSubPage(page.id);
              updateBlock(currentBlock.id, { type, content: '', props: { pageId: newPageId } });
          } else {
             // Reset content from '/' to empty string
             updateBlock(currentBlock.id, { type, content: '', props: initialProps });
          }
          // Restore focus to this block after type change
          setFocusedBlockId(currentBlock.id);
      } 
      // Adding new block (fallback)
      else {
           if (type === BlockType.PAGE_LINK) {
              const newPageId = onCreateSubPage(page.id);
              addBlock(blocks.length - 1, type, { pageId: newPageId });
          } else {
              addBlock(blocks.length - 1, type, initialProps);
          }
      }
      setActiveMenuIndex(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number, id: string) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      // Continue list logic
      const currentType = blocks[index].type;
      const nextType = (currentType === BlockType.CHECKBOX || currentType === BlockType.BULLET_LIST) ? currentType : BlockType.TEXT;
      addBlock(index, nextType);
    }
    if (e.key === 'Backspace' && blocks[index].content === '' && blocks.length > 0) {
      e.preventDefault();
      deleteBlock(index);
    }
    if (e.key === 'ArrowUp' && index > 0) {
        setFocusedBlockId(blocks[index - 1].id);
    }
    if (e.key === 'ArrowDown' && index < blocks.length - 1) {
        setFocusedBlockId(blocks[index + 1].id);
    }
  };

  return (
    <div className="flex-1 h-full overflow-y-auto bg-zinc-900 dark:bg-zinc-900 pb-48">
      {/* Cover Image */}
      <div 
        className="h-48 relative group w-full transition-all"
        style={{ background: page.coverImage || 'linear-gradient(to right, #27272a, #3f3f46)' }}
      >
         {page.coverImage?.startsWith('data:') && (
            <img src={page.coverImage} alt="Cover" className="w-full h-full object-cover" />
         )}
         <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-colors"></div>
         
         <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
            <button 
                onClick={handleRandomCover}
                className="bg-black/50 hover:bg-black/70 text-white text-xs px-3 py-1.5 rounded backdrop-blur-md transition-colors"
            >
                Random Cover
            </button>
            <button 
                onClick={() => coverInputRef.current?.click()}
                className="bg-black/50 hover:bg-black/70 text-white text-xs px-3 py-1.5 rounded backdrop-blur-md transition-colors"
            >
                Upload
            </button>
            <input 
                ref={coverInputRef} 
                type="file" 
                accept="image/*" 
                className="hidden" 
                onChange={handleCoverUpload} 
            />
         </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 md:px-12 -mt-12">
        {/* Icon Picker */}
        <div className="relative z-20 mb-8 w-24">
            <div 
                onClick={() => setIsIconPickerOpen(!isIconPickerOpen)}
                className="w-24 h-24 text-6xl bg-zinc-900 rounded-full flex items-center justify-center shadow-xl cursor-pointer hover:bg-zinc-800 transition-colors select-none border-4 border-zinc-900"
            >
                {page.icon || '📄'}
            </div>
            
            {isIconPickerOpen && (
                <div className="absolute top-28 left-0 bg-zinc-800 border border-zinc-700 rounded-lg shadow-xl p-2 w-64 grid grid-cols-6 gap-2 h-48 overflow-y-auto">
                    {['📄','🚀','📈','📉','📊','📅','✅','🤖','🏠','🔥','💡','🎉','📝','📚','🎨','🎮','🏆','🌍','🍕','🚗'].map(emoji => (
                        <div 
                            key={emoji}
                            onClick={() => {
                                onUpdatePage({...page, icon: emoji});
                                setIsIconPickerOpen(false);
                            }}
                            className="text-2xl cursor-pointer hover:bg-zinc-700 rounded p-1 flex items-center justify-center"
                        >
                            {emoji}
                        </div>
                    ))}
                </div>
            )}
        </div>

        {/* Title */}
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Untitled"
          className="w-full bg-transparent text-4xl font-bold text-zinc-100 placeholder-zinc-600 outline-none mb-8"
          autoFocus={!title || title === 'Untitled'} // Auto focus if new
        />

        {/* Blocks */}
        <div className="space-y-1 relative">
          {blocks.map((block, index) => {
            const isDragged = draggedBlockIndex === index;
            const isOver = dragOverIndex === index;
            const movingDown = draggedBlockIndex !== null && draggedBlockIndex < index;
            const movingUp = draggedBlockIndex !== null && draggedBlockIndex > index;

            return (
              <div 
                  key={block.id}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDrop={(e) => handleDrop(e, index)}
                  className="transition-all duration-300"
              >
                  {/* Drop Indicators */}
                  <div className={`transition-all duration-500 pointer-events-none overflow-hidden ${isOver && movingUp ? 'h-6 opacity-100 mb-2' : 'h-0 opacity-0'}`}>
                      <div className="h-full w-full flex items-center justify-center">
                         <div className="w-full h-[2px] bg-gradient-to-r from-transparent via-blue-500/50 to-transparent shadow-[0_0_15px_rgba(59,130,246,0.6)] rounded-full"></div>
                      </div>
                  </div>

                  <div 
                     className={`
                        relative group transition-all duration-500 ease-[cubic-bezier(0.25,0.1,0.25,1)]
                        ${isDragged ? 'opacity-30 scale-[0.98] blur-[1px] grayscale' : 'opacity-100'} 
                        ${isOver && !isDragged ? 'scale-[1.01] z-10' : 'scale-100'}
                     `}
                  >
                      {activeMenuIndex === index && (
                          <div className="absolute top-8 left-0 z-50">
                              <BlockMenu onSelect={handleMenuSelect} onClose={() => setActiveMenuIndex(null)} />
                          </div>
                      )}
                      
                      <BlockItem 
                        block={block} 
                        allBlocks={blocks}
                        pages={pages}
                        autoFocus={focusedBlockId === block.id}
                        isFocused={focusedBlockId === block.id}
                        onFocus={() => setFocusedBlockId(block.id)}
                        onUpdate={(updates) => {
                            updateBlock(block.id, updates);
                            if (updates.content === '/') {
                                setActiveMenuIndex(index);
                            } else if (activeMenuIndex === index && updates.content !== '/') {
                                setActiveMenuIndex(null);
                            }
                        }}
                        onUpdatePage={onUpdatePage}
                        onDelete={() => deleteBlock(index)}
                        onMoveUp={() => moveBlock(index, 'up')}
                        onMoveDown={() => moveBlock(index, 'down')}
                        onKeyDown={(e) => handleKeyDown(e, index, block.id)}
                        onNavigate={onNavigate}
                        onDragStart={() => handleDragStart(index)}
                        onAdd={() => addBlock(index, BlockType.TEXT, {}, true)}
                      />
                  </div>

                   <div className={`transition-all duration-500 pointer-events-none overflow-hidden ${isOver && movingDown ? 'h-6 opacity-100 mt-2' : 'h-0 opacity-0'}`}>
                      <div className="h-full w-full flex items-center justify-center">
                          <div className="w-full h-[2px] bg-gradient-to-r from-transparent via-blue-500/50 to-transparent shadow-[0_0_15px_rgba(59,130,246,0.6)] rounded-full"></div>
                      </div>
                  </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Click Area to Append */}
        <div 
            className="mt-4 pb-48 cursor-text min-h-[200px]"
            onClick={(e) => {
                // Prevent bubbling if clicking on something inside
                if(e.target !== e.currentTarget) return;
                
                const lastBlock = blocks[blocks.length - 1];
                if (lastBlock && lastBlock.type === BlockType.TEXT && !lastBlock.content) {
                    setFocusedBlockId(lastBlock.id);
                } else {
                    addBlock(blocks.length - 1);
                }
            }}
        >
        </div>
      </div>
    </div>
  );
};

// --- Block Menu Component ---
const BlockMenu: React.FC<{ onSelect: (type: BlockType) => void, onClose: () => void }> = ({ onSelect, onClose }) => {
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                onClose();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);

    const categories = [
        {
            title: "Suggested",
            items: [
                { type: BlockType.AI_SUMMARY, label: "AI Summary", icon: <Bot size={16} />, desc: "Summarize page content.", badge: "Beta" },
                { type: BlockType.PAGE_LINK, label: "Page", icon: <FileText size={16} />, desc: "Embed a sub-page." },
                { type: BlockType.TEXT, label: "Text", icon: <Type size={16} />, desc: "Start writing with plain text." },
                { type: BlockType.TABLE, label: "Table view", icon: <Table size={16} />, desc: "Simple table." },
            ]
        },
        {
            title: "Basic blocks",
            items: [
                { type: BlockType.CHECKBOX, label: "To-do list", icon: <CheckSquare size={16} />, desc: "Track tasks." },
                { type: BlockType.HEADING_1, label: "Heading 1", icon: <Heading1 size={16} />, desc: "Big section heading." },
                { type: BlockType.HEADING_2, label: "Heading 2", icon: <Heading2 size={16} />, desc: "Medium section heading." },
                { type: BlockType.HEADING_3, label: "Heading 3", icon: <Heading3 size={16} />, desc: "Small section heading." },
                { type: BlockType.QUOTE, label: "Quote", icon: <Quote size={16} />, desc: "Capture a quote." },
                { type: BlockType.CALLOUT, label: "Callout", icon: <Info size={16} />, desc: "Make text stand out." },
                { type: BlockType.DIVIDER, label: "Divider", icon: <Divide size={16} />, desc: "Visually separate content." },
            ]
        },
        {
            title: "Media",
            items: [
                { type: BlockType.IMAGE, label: "Image", icon: <ImageIcon size={16} />, desc: "Upload or embed image." },
                { type: BlockType.VIDEO, label: "Video", icon: <Video size={16} />, desc: "Embed YouTube or upload." },
                { type: BlockType.FILE, label: "File", icon: <File size={16} />, desc: "Upload a file." },
                { type: BlockType.PDF, label: "PDF", icon: <FileText size={16} />, desc: "Embed a PDF." },
            ]
        },
        {
            title: "Embeds",
            items: [
                { type: BlockType.MAP, label: "Map", icon: <MapPin size={16} />, desc: "Google Maps embed." },
            ]
        }
    ];

    return (
        <div ref={menuRef} className="w-[300px] max-h-[400px] overflow-y-auto bg-[#252526] border border-zinc-700 rounded-lg shadow-2xl z-50 p-2 text-zinc-200 animate-in fade-in zoom-in-95 duration-100">
             {categories.map((cat, idx) => (
                 <div key={idx} className="mb-3">
                     <div className="text-[10px] font-semibold text-zinc-500 uppercase px-2 mb-1">{cat.title}</div>
                     {cat.items.map(item => (
                         <div 
                            key={item.type}
                            onClick={() => onSelect(item.type)}
                            className="flex items-center gap-3 p-2 hover:bg-zinc-700/50 rounded cursor-pointer transition-colors"
                         >
                            <div className="w-8 h-8 rounded border border-zinc-700 bg-zinc-800 flex items-center justify-center text-zinc-400">
                                {item.icon}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <div className="text-sm font-medium truncate">{item.label}</div>
                                    {/* @ts-ignore */}
                                    {item.badge && <span className="text-[10px] bg-blue-500/20 text-blue-300 px-1.5 rounded">{item.badge}</span>}
                                </div>
                                <div className="text-[10px] text-zinc-500 line-clamp-1">{item.desc}</div>
                            </div>
                         </div>
                     ))}
                 </div>
             ))}
        </div>
    );
};

const MediaBlockWrapper: React.FC<{
    block: Block;
    onUpdate: (updates: Partial<Block>) => void;
}> = ({ block, onUpdate }) => {
    const [activeTab, setActiveTab] = useState<'upload' | 'embed'>('upload');
    const [embedUrl, setEmbedUrl] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);

    const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                if(ev.target?.result) {
                    onUpdate({ 
                        content: ev.target.result as string,
                        props: { ...block.props, name: file.name, size: (file.size/1024/1024).toFixed(2) + 'MB' }
                    });
                }
            };
            reader.readAsDataURL(file);
        }
    };

    const handleEmbed = () => {
        if(embedUrl) {
            onUpdate({ content: embedUrl });
        }
    };

    if (!block.content) {
        return (
            <div className="bg-zinc-800/30 border border-zinc-700 rounded-lg p-4 my-2">
                <div className="flex gap-4 border-b border-zinc-700 pb-2 mb-4">
                     <button 
                        onClick={() => setActiveTab('upload')}
                        className={`text-sm font-medium pb-2 -mb-2.5 border-b-2 transition-colors ${activeTab === 'upload' ? 'border-blue-500 text-blue-400' : 'border-transparent text-zinc-400 hover:text-zinc-200'}`}
                     >
                        Upload
                     </button>
                     <button 
                        onClick={() => setActiveTab('embed')}
                        className={`text-sm font-medium pb-2 -mb-2.5 border-b-2 transition-colors ${activeTab === 'embed' ? 'border-blue-500 text-blue-400' : 'border-transparent text-zinc-400 hover:text-zinc-200'}`}
                     >
                        Embed Link
                     </button>
                </div>

                {activeTab === 'upload' ? (
                    <div 
                        onClick={() => inputRef.current?.click()}
                        className="border-2 border-dashed border-zinc-700 hover:border-zinc-500 rounded-lg p-8 flex flex-col items-center justify-center cursor-pointer transition-colors bg-zinc-800/20"
                    >
                        <Upload size={24} className="text-zinc-500 mb-2"/>
                        <span className="text-sm text-zinc-400 font-medium">Click to upload {block.type === BlockType.IMAGE ? 'image' : block.type === BlockType.VIDEO ? 'video' : 'file'}</span>
                        <input ref={inputRef} type="file" className="hidden" onChange={handleUpload} accept={block.type === BlockType.IMAGE ? 'image/*' : block.type === BlockType.VIDEO ? 'video/*' : block.type === BlockType.PDF ? 'application/pdf' : '*/*'} />
                    </div>
                ) : (
                    <div className="flex gap-2">
                        <input 
                            type="text" 
                            placeholder={`Paste ${block.type} link...`}
                            value={embedUrl}
                            onChange={(e) => setEmbedUrl(e.target.value)}
                            className="flex-1 bg-zinc-900 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-200 outline-none focus:border-blue-500"
                        />
                        <button 
                            onClick={handleEmbed}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded text-sm font-medium"
                        >
                            Embed
                        </button>
                    </div>
                )}
            </div>
        )
    }

    return (
        <div className="relative group my-2">
            {block.type === BlockType.IMAGE && (
                <img src={block.content} alt="Block Content" className="max-w-full rounded-lg border border-zinc-800" />
            )}

            {block.type === BlockType.VIDEO && (
                <div className="rounded-lg overflow-hidden bg-black aspect-video flex items-center justify-center">
                    {block.content.startsWith('data:') ? (
                         <video src={block.content} controls className="w-full h-full" />
                    ) : (
                        <iframe src={block.content.replace('watch?v=', 'embed/')} className="w-full h-full" allowFullScreen />
                    )}
                </div>
            )}

            {block.type === BlockType.PDF && (
                <div className="h-[500px] bg-zinc-800 border border-zinc-700 rounded-lg overflow-hidden">
                    <embed src={block.content} type="application/pdf" className="w-full h-full" />
                </div>
            )}

            {block.type === BlockType.FILE && (
                <div className="flex items-center gap-4 p-3 bg-zinc-800/50 border border-zinc-700 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer" onClick={() => window.open(block.content, '_blank')}>
                    <div className="w-10 h-10 bg-zinc-700 rounded flex items-center justify-center text-zinc-400">
                        <File size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-zinc-200 truncate">{block.props?.name || 'Untitled File'}</div>
                        <div className="text-xs text-zinc-500">{block.props?.size || 'Unknown size'}</div>
                    </div>
                    <Download size={16} className="text-zinc-500" />
                </div>
            )}
            
            <input 
                type="text" 
                placeholder="Write a caption..." 
                className="w-full bg-transparent text-xs text-zinc-500 text-center mt-1 outline-none placeholder-zinc-700"
                value={block.props?.caption || ''}
                onChange={(e) => onUpdate({ props: { ...block.props, caption: e.target.value } })}
            />
        </div>
    );
}

const TableBlock: React.FC<{ block: Block, onUpdate: (u: Partial<Block>) => void }> = ({ block, onUpdate }) => {
    const data: string[][] = block.props?.tableData || [['Header 1', 'Header 2'], ['Cell 1', 'Cell 2']];

    const updateCell = (rowIndex: number, colIndex: number, value: string) => {
        const newData = [...data];
        newData[rowIndex] = [...newData[rowIndex]];
        newData[rowIndex][colIndex] = value;
        onUpdate({ props: { ...block.props, tableData: newData } });
    };

    const addColumn = () => {
        const newData = data.map(row => [...row, '']);
        onUpdate({ props: { ...block.props, tableData: newData } });
    };

    const addRow = () => {
        const newRow = new Array(data[0].length).fill('');
        onUpdate({ props: { ...block.props, tableData: [...data, newRow] } });
    };

    return (
        <div className="my-4 overflow-x-auto">
            <div className="inline-block border border-zinc-700 rounded-lg overflow-hidden">
                <table className="border-collapse text-sm text-zinc-300">
                    <thead>
                        <tr>
                            {data[0].map((cell, idx) => (
                                <th key={idx} className="bg-zinc-800 border-b border-zinc-700 p-0 min-w-[120px]">
                                     <input 
                                        value={cell} 
                                        onChange={(e) => updateCell(0, idx, e.target.value)}
                                        className="w-full bg-transparent px-3 py-2 outline-none font-semibold"
                                     />
                                </th>
                            ))}
                            <th className="bg-zinc-800 border-b border-zinc-700 w-8 cursor-pointer hover:bg-zinc-700 text-zinc-500 flex items-center justify-center" onClick={addColumn}>
                                <Plus size={14} />
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.slice(1).map((row, rIdx) => (
                            <tr key={rIdx} className="border-b border-zinc-700/50 last:border-0">
                                {row.map((cell, cIdx) => (
                                    <td key={cIdx} className="border-r border-zinc-700/50 last:border-0 p-0">
                                         <input 
                                            value={cell} 
                                            onChange={(e) => updateCell(rIdx + 1, cIdx, e.target.value)}
                                            className="w-full bg-transparent px-3 py-2 outline-none"
                                         />
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
                <button onClick={addRow} className="w-full py-1 text-xs text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300 transition-colors border-t border-zinc-700">
                    + New Row
                </button>
            </div>
        </div>
    );
};

const AiSummaryBlock: React.FC<{ block: Block, allBlocks: Block[], onUpdate: (u: Partial<Block>) => void }> = ({ block, allBlocks, onUpdate }) => {
    const [loading, setLoading] = useState(false);

    const handleGenerate = async () => {
        setLoading(true);
        try {
            const pageContent = allBlocks.filter(b => b.id !== block.id && b.type === BlockType.TEXT).map(b => b.content).join('\n');
            const summary = await generateAIResponse("Summarize the following content concisely:", pageContent); 
            onUpdate({ content: summary });
        } catch (e) {
            onUpdate({ content: "Failed to generate summary." });
        } finally {
            setLoading(false);
        }
    };

    if (block.content) {
        return (
            <div className="my-4 p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                <div className="flex items-center gap-2 mb-2 text-purple-400 text-xs font-semibold uppercase tracking-wider">
                    <Bot size={14} /> AI Summary
                </div>
                <div className="text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">
                    {block.content}
                </div>
                <div className="mt-3 flex justify-end">
                    <button onClick={handleGenerate} className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1">
                        <RefreshCw size={12} /> Regenerate
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="my-4">
             <button 
                onClick={handleGenerate}
                disabled={loading}
                className="flex items-center gap-3 px-4 py-3 bg-zinc-800/50 border border-zinc-700 hover:border-purple-500/50 hover:bg-zinc-800 rounded-lg w-full transition-all group"
             >
                 <div className="w-8 h-8 rounded bg-purple-500/20 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform">
                     {loading ? <RefreshCw size={16} className="animate-spin"/> : <Bot size={18} />}
                 </div>
                 <div className="text-left">
                     <div className="text-sm font-medium text-zinc-200">
                         {loading ? 'Generating summary...' : 'Generate AI Summary'}
                     </div>
                     {!loading && <div className="text-xs text-zinc-500">Summarize the content of this page</div>}
                 </div>
             </button>
        </div>
    );
};

const MapBlock: React.FC<{ block: Block, onUpdate: (u: Partial<Block>) => void }> = ({ block, onUpdate }) => {
    const [address, setAddress] = useState('');

    const handleEmbed = () => {
        if(address) onUpdate({ content: `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed` });
    };

    if (!block.content) {
        return (
            <div className="flex gap-2 my-2 p-4 bg-zinc-800/30 border border-zinc-700 rounded-lg">
                <div className="flex-shrink-0 mt-2 text-zinc-500"><MapPin size={20} /></div>
                <div className="flex-1">
                    <input 
                        type="text" 
                        placeholder="Enter a location..." 
                        className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-200 outline-none focus:border-blue-500 mb-2"
                        value={address}
                        onChange={e => setAddress(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleEmbed()}
                    />
                    <button 
                        onClick={handleEmbed}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded text-xs font-medium"
                    >
                        Embed Map
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="my-2 rounded-lg overflow-hidden border border-zinc-800 h-[300px] relative group">
            <iframe 
                width="100%" 
                height="100%" 
                frameBorder="0" 
                style={{border:0}} 
                src={block.content} 
                allowFullScreen
            ></iframe>
            <button 
                onClick={() => onUpdate({ content: '' })}
                className="absolute top-2 right-2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity"
            >
                <X size={14} />
            </button>
        </div>
    );
}

// --- Block Item Rendering ---

const BlockItem: React.FC<{ 
  block: Block; 
  allBlocks: Block[];
  pages?: Page[];
  onUpdate: (updates: Partial<Block>) => void;
  onUpdatePage?: (updatedPage: Page) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onNavigate: (id: string) => void;
  onDragStart: () => void;
  autoFocus?: boolean;
  isFocused?: boolean;
  onFocus?: () => void;
  onAdd: () => void;
}> = ({ block, allBlocks, pages, onUpdate, onUpdatePage, onDelete, onMoveUp, onMoveDown, onKeyDown, onNavigate, onDragStart, autoFocus, isFocused, onFocus, onAdd }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    if (isMenuOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMenuOpen]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [block.content, block.type]);

  useEffect(() => {
    if (autoFocus && textareaRef.current) {
        setTimeout(() => {
            textareaRef.current?.focus();
        }, 10);
    }
  }, [autoFocus]);

  const commonProps = { 
    isMenuOpen, setIsOpen: setIsMenuOpen, menuRef, block, onDelete, onMoveUp, onMoveDown, onDragStart, onAdd, 
    isFocused 
  };

  // --- Dispatch to Complex Renderers ---
  switch (block.type) {
    case BlockType.IMAGE:
    case BlockType.VIDEO:
    case BlockType.PDF:
    case BlockType.FILE:
        return (
            <Wrapper {...commonProps}>
                <MediaBlockWrapper block={block} onUpdate={onUpdate} />
            </Wrapper>
        );
    case BlockType.TABLE:
        return (
            <Wrapper {...commonProps}>
                <TableBlock block={block} onUpdate={onUpdate} />
            </Wrapper>
        );
    case BlockType.AI_SUMMARY:
        return (
            <Wrapper {...commonProps}>
                <AiSummaryBlock block={block} allBlocks={allBlocks} onUpdate={onUpdate} />
            </Wrapper>
        );
     case BlockType.MAP:
        return (
            <Wrapper {...commonProps}>
                <MapBlock block={block} onUpdate={onUpdate} />
            </Wrapper>
        );
  }

  // --- Standard Renderers (Text, Heading, etc.) ---
  if (block.type === BlockType.QUOTE) {
      return (
          <Wrapper {...commonProps}>
              <div className="flex gap-4 pl-2 border-l-4 border-zinc-600 my-2">
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    value={block.content}
                    onChange={(e) => onUpdate({ content: e.target.value })}
                    onKeyDown={onKeyDown}
                    onFocus={onFocus}
                    placeholder="Empty quote"
                    className="w-full bg-transparent text-lg italic text-zinc-300 placeholder-zinc-600 outline-none resize-none overflow-hidden"
                  />
              </div>
          </Wrapper>
      );
  }

  if (block.type === BlockType.CALLOUT) {
      return (
          <Wrapper {...commonProps}>
              <div className="flex gap-3 p-4 bg-zinc-800/40 border border-zinc-700/50 rounded-lg my-2">
                  <div className="mt-1">
                      <Info size={20} className="text-zinc-400" />
                  </div>
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    value={block.content}
                    onChange={(e) => onUpdate({ content: e.target.value })}
                    onKeyDown={onKeyDown}
                    onFocus={onFocus}
                    placeholder="Type something..."
                    className="w-full bg-transparent text-zinc-200 placeholder-zinc-500 outline-none resize-none overflow-hidden"
                  />
              </div>
          </Wrapper>
      );
  }

  if (block.type === BlockType.PAGE_LINK) {
      const linkedPage = pages?.find(p => p.id === block.props?.pageId);
      const pageTitle = (linkedPage?.title && linkedPage.title.trim().length > 0) ? linkedPage.title : 'Untitled';

      return (
          <Wrapper {...commonProps}>
              <div 
                  onClick={(e) => {
                      e.stopPropagation();
                      if(block.props?.pageId) onNavigate(block.props.pageId);
                  }}
                  className="flex items-center gap-2 py-1 px-2 -ml-2 rounded-md hover:bg-zinc-800 transition-colors cursor-pointer group/link select-none w-fit max-w-full"
              >
                  <div className="w-5 h-5 flex items-center justify-center text-zinc-400 group-hover/link:text-zinc-300 shrink-0">
                      {linkedPage?.icon ? (
                          <span className="text-lg leading-none">{linkedPage.icon}</span>
                      ) : (
                          <FileText size={18} />
                      )}
                  </div>
                  
                  <span className="text-zinc-200 font-medium border-b border-zinc-700/0 group-hover/link:border-zinc-500 transition-all truncate">
                      {pageTitle}
                  </span>
                  
                  <ArrowUpRight size={14} className="text-zinc-600 opacity-0 group-hover/link:opacity-100 transition-opacity ml-1" />
              </div>
          </Wrapper>
      )
  }

  if (block.type === BlockType.DIVIDER) {
    return (
        <Wrapper {...commonProps}>
             <div className="w-full h-px bg-zinc-700 my-4"></div>
        </Wrapper>
    );
  }

  // Fallback / Text Inputs
  let inputStyles = "text-base text-zinc-300";
  let wrapperClasses = "py-1";
  let prefix = null;
  
  // Conditional placeholder: Only show if block is focused and text is empty
  let placeholder = isFocused ? "Type '/' for commands" : "";

  switch (block.type) {
    case BlockType.HEADING_1:
      inputStyles = "text-3xl font-bold text-zinc-100 mb-2";
      wrapperClasses = "mt-6 py-1";
      placeholder = "Heading 1";
      break;
    case BlockType.HEADING_2:
        inputStyles = "text-2xl font-bold text-zinc-100 mb-2";
        wrapperClasses = "mt-4 py-1";
        placeholder = "Heading 2";
        break;
    case BlockType.HEADING_3:
        inputStyles = "text-xl font-bold text-zinc-100 mb-1";
        wrapperClasses = "mt-2 py-1";
        placeholder = "Heading 3";
        break;
    case BlockType.CHECKBOX:
        inputStyles = `text-base ${block.checked ? 'text-zinc-500 line-through' : 'text-zinc-300'}`;
        placeholder = "To-do";
        prefix = (
            <div 
                onClick={() => onUpdate({ checked: !block.checked })}
                className={`flex-shrink-0 w-4 h-4 mr-3 mt-1 rounded border cursor-pointer flex items-center justify-center transition-colors ${block.checked ? 'bg-blue-600 border-blue-600' : 'border-zinc-600 hover:border-zinc-400'}`}
            >
                {block.checked && <CheckSquare size={12} className="text-white" />}
            </div>
        );
        break;
    case BlockType.BULLET_LIST:
        inputStyles = "text-base text-zinc-300";
        placeholder = "List item";
        prefix = <div className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-zinc-400 mr-3 mt-2.5"></div>;
        break;
     case BlockType.CODE:
        inputStyles = "font-mono text-sm text-zinc-300 bg-zinc-800/50 p-2 rounded border border-zinc-700";
        placeholder = "Code snippet";
        break;
  }

  return (
    <div className={`group relative flex items-start -ml-6 pl-6 pr-12 md:-ml-12 md:pl-12 md:pr-0 ${wrapperClasses}`}>
        {/* Handle (Left Gutter) */}
        <BlockHandle {...commonProps} />

        {/* Block Content */}
        <div className="flex-1 flex items-start">
            {prefix}
            <textarea
                ref={textareaRef}
                rows={1}
                value={block.content}
                onChange={(e) => onUpdate({ content: e.target.value })}
                onKeyDown={onKeyDown}
                onFocus={onFocus}
                placeholder={placeholder}
                className={`block-input w-full bg-transparent outline-none resize-none overflow-hidden ${inputStyles}`}
            />
        </div>
    </div>
  );
}

// Wrapper for complex blocks to share the handle logic
const Wrapper: React.FC<{
    children: React.ReactNode;
    isMenuOpen: boolean;
    setIsOpen: (v: boolean) => void;
    menuRef: React.RefObject<HTMLDivElement | null>;
    block: Block;
    onDelete: () => void;
    onMoveUp: () => void;
    onMoveDown: () => void;
    onDragStart: () => void;
    onAdd: () => void;
    isFocused?: boolean;
}> = ({ children, isMenuOpen, setIsOpen, menuRef, block, onDelete, onMoveUp, onMoveDown, onDragStart, onAdd, isFocused }) => (
    <div className="group relative flex items-start -ml-6 pl-6 pr-12 md:-ml-12 md:pl-12 md:pr-0 py-2">
        <BlockHandle 
            isMenuOpen={isMenuOpen} 
            setIsOpen={setIsOpen} 
            menuRef={menuRef} 
            block={block} 
            onDelete={onDelete}
            onMoveUp={onMoveUp}
            onMoveDown={onMoveDown}
            onDragStart={onDragStart}
            onAdd={onAdd}
            isFocused={isFocused}
        />
        <div className="flex-1 min-w-0">
            {children}
        </div>
    </div>
);

const BlockHandle: React.FC<{
    isMenuOpen: boolean;
    setIsOpen: (v: boolean) => void;
    menuRef: React.RefObject<HTMLDivElement | null>;
    block: Block;
    onDelete: () => void;
    onMoveUp: () => void;
    onMoveDown: () => void;
    onDragStart: () => void;
    onAdd: () => void;
    isFocused?: boolean;
}> = ({ isMenuOpen, setIsOpen, menuRef, block, onDelete, onMoveUp, onMoveDown, onDragStart, onAdd, isFocused }) => (
    <div 
        className={`absolute right-2 md:right-auto md:left-[-28px] top-1.5 z-20 flex items-center justify-end gap-0.5 transition-opacity duration-200 
        ${isFocused ? 'opacity-100' : 'opacity-0 md:opacity-0 md:group-hover:opacity-100'}`}
    >
        {/* Add Button */}
        <button 
            onClick={(e) => { e.stopPropagation(); onAdd(); }}
            className="p-0.5 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 rounded transition-colors"
            title="Click to add block"
        >
            <Plus size={18} />
        </button>

        {/* Drag Handle */}
        <div 
            className="flex items-center justify-center cursor-grab active:cursor-grabbing text-zinc-500 hover:text-zinc-300 p-0.5 rounded hover:bg-zinc-800 transition-colors"
            draggable
            onDragStart={(e) => {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setDragImage(new Image(), 0, 0); 
                onDragStart();
            }}
        >
            <button 
                onClick={(e) => { e.stopPropagation(); setIsOpen(!isMenuOpen); }}
                onMouseDown={(e) => e.stopPropagation()} 
            >
                <GripVertical size={18} />
            </button>
            
            {isMenuOpen && (
                <div 
                    ref={menuRef} 
                    className="absolute right-0 md:left-0 md:right-auto top-8 w-40 bg-zinc-900 border border-zinc-700 rounded-lg shadow-xl z-50 overflow-hidden flex flex-col p-1 cursor-default"
                    onMouseDown={(e) => e.stopPropagation()}
                >
                    <div className="px-2 py-1.5 text-[10px] font-semibold text-zinc-500 uppercase">Actions</div>
                    
                    <div onClick={onMoveUp} className="flex items-center gap-2 px-2 py-1.5 text-sm text-zinc-300 hover:bg-zinc-800 rounded cursor-pointer">
                        <ArrowUp size={14} /> <span>Move Up</span>
                    </div>
                    <div onClick={onMoveDown} className="flex items-center gap-2 px-2 py-1.5 text-sm text-zinc-300 hover:bg-zinc-800 rounded cursor-pointer">
                        <ArrowDown size={14} /> <span>Move Down</span>
                    </div>
                    
                    <div className="h-px bg-zinc-800 my-1"></div>
                    
                    <div 
                        onClick={onDelete}
                        className="flex items-center gap-2 px-2 py-1.5 text-sm text-red-400 hover:bg-zinc-800 rounded cursor-pointer"
                    >
                        <Trash size={14}/>
                        <span>Delete</span>
                    </div>
                </div>
            )}
        </div>
    </div>
);

export default Editor;
