
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  X, Mic, Pause, User, AlignLeft, Volume2, VolumeX, ChevronDown, Settings2
} from 'lucide-react';
import { AIState, SettingsState } from '../types';
import { generateAIResponse } from '../services/geminiService';
import { voiceService } from '../services/voiceService';

interface LiveViewProps {
  aiState: AIState;
  settings: SettingsState;
  onBack: () => void;
  layoutMode?: 'full' | 'split';
}

// --- 3D PARTICLE ORB COMPONENT ---
const ParticleOrb = ({ status }: { status: 'idle' | 'listening' | 'thinking' | 'speaking' | 'denied' | 'not-found' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.width = canvas.offsetWidth;
    let height = canvas.height = canvas.offsetHeight;
    
    const GLOBE_RADIUS = width < 300 ? 80 : 120;
    const DOT_RADIUS = 1.5;
    const DOT_COUNT = 600;
    const PERSPECTIVE = width * 0.8;
    
    const COLORS = {
        idle: 'rgba(100, 200, 255,',
        listening: 'rgba(255, 100, 200,',
        thinking: 'rgba(255, 200, 50,',
        speaking: 'rgba(50, 255, 150,',
        error: 'rgba(255, 50, 50,'
    };

    const points: any[] = [];
    const phi = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < DOT_COUNT; i++) {
        const y = 1 - (i / (DOT_COUNT - 1)) * 2;
        const radius = Math.sqrt(1 - y * y);
        const theta = phi * i;
        const x = Math.cos(theta) * radius;
        const z = Math.sin(theta) * radius;
        
        points.push({
            x: x * GLOBE_RADIUS,
            y: y * GLOBE_RADIUS,
            z: z * GLOBE_RADIUS,
            opacity: Math.random(),
            speedOffset: Math.random() * 0.5 + 0.5
        });
    }

    let rotationX = 0;
    let rotationY = 0;
    let animationFrameId: number;

    const render = (time: number) => {
        ctx.clearRect(0, 0, width, height);
        
        let baseSpeed = 0.002;
        let pulseSpeed = 0.001;
        let colorBase = COLORS.idle;

        if (status === 'listening') {
             baseSpeed = 0.003;
             colorBase = COLORS.listening;
        } else if (status === 'thinking') {
             baseSpeed = 0.015; 
             colorBase = COLORS.thinking;
        } else if (status === 'speaking') {
             baseSpeed = 0.005;
             pulseSpeed = 0.005; 
             colorBase = COLORS.speaking;
        }

        rotationY += baseSpeed;
        rotationX += baseSpeed * 0.5;

        const pulse = 1 + Math.sin(time * pulseSpeed) * 0.05;

        points.forEach(point => {
            let x1 = point.x * Math.cos(rotationY) - point.z * Math.sin(rotationY);
            let z1 = point.z * Math.cos(rotationY) + point.x * Math.sin(rotationY);
            
            let y2 = point.y * Math.cos(rotationX) - z1 * Math.sin(rotationX);
            let z2 = z1 * Math.cos(rotationX) + point.y * Math.sin(rotationX);
            
            if (status === 'speaking' || status === 'listening') {
                 x1 *= pulse;
                 y2 *= pulse;
                 z2 *= pulse;
            }

            const scale = PERSPECTIVE / (PERSPECTIVE + z2);
            const x2D = x1 * scale + width / 2;
            const y2D = y2 * scale + height / 2;

            const alpha = Math.max(0.1, (scale - 0.5) * 1.5);
            
            ctx.beginPath();
            ctx.arc(x2D, y2D, DOT_RADIUS * scale, 0, Math.PI * 2);
            ctx.fillStyle = `${colorBase} ${alpha})`;
            ctx.fill();
        });

        animationFrameId = requestAnimationFrame(render);
    };

    render(0);

    const handleResize = () => {
        if(canvas) {
            width = canvas.width = canvas.offsetWidth;
            height = canvas.height = canvas.offsetHeight;
        }
    };
    window.addEventListener('resize', handleResize);

    return () => {
        cancelAnimationFrame(animationFrameId);
        window.removeEventListener('resize', handleResize);
    };
  }, [status]);

  return <canvas ref={canvasRef} className="w-full h-full absolute inset-0 z-0" />;
};

// --- SYNCHRONIZED TEXT COMPONENT ---
const SyncedText = ({ text, spokenCharIndex }: { text: string, spokenCharIndex: number }) => {
    const words = useMemo(() => {
        const parts = text.split(/(\s+)/); 
        return parts;
    }, [text]);

    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (containerRef.current) {
             containerRef.current.scrollTop = containerRef.current.scrollHeight;
        }
    }, [text]);

    let runningCharCount = 0;

    return (
        <div 
            ref={containerRef}
            className="w-full h-full px-6 flex flex-col items-center overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-700 py-4"
        >
            <div className="text-xl md:text-2xl font-normal leading-snug tracking-tight text-center transition-all duration-300">
                {words.map((part, i) => {
                    const start = runningCharCount;
                    const end = runningCharCount + part.length;
                    runningCharCount = end;
                    
                    const isSpoken = end <= spokenCharIndex;
                    const isCurrent = spokenCharIndex >= start && spokenCharIndex < end;

                    if (part.trim() === '') return <span key={i}>{part}</span>;

                    return (
                        <span 
                            key={i} 
                            className={`
                                inline-block transition-all duration-200
                                ${isCurrent 
                                    ? 'text-white font-bold scale-105 opacity-100 blur-0 shadow-[0_0_20px_rgba(255,255,255,0.4)]' 
                                    : isSpoken 
                                        ? 'text-zinc-400 font-normal scale-100 opacity-80 blur-0' 
                                        : 'opacity-0 blur-sm translate-y-4'
                                }
                            `}
                        >
                            {part}
                        </span>
                    );
                })}
            </div>
        </div>
    );
};

const LiveView: React.FC<LiveViewProps> = ({ aiState, settings, onBack, layoutMode = 'full' }) => {
  const [status, setStatus] = useState<'idle' | 'listening' | 'thinking' | 'speaking' | 'denied' | 'not-found'>('listening');
  const [transcript, setTranscript] = useState('');
  const [aiResponseText, setAiResponseText] = useState('');
  const [spokenCharIndex, setSpokenCharIndex] = useState(0);
  const [showTextMode, setShowTextMode] = useState(false);
  const [showAvatar, setShowAvatar] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  // Initialize Voice Service
  useEffect(() => {
      voiceService.init({
          onStatusChange: (s) => setStatus(s as any),
          onTranscript: (text, isFinal) => {
              setTranscript(text);
              if (isFinal) handleFinalInput(text);
          },
          onBoundary: (idx) => setSpokenCharIndex(idx),
          onError: (err) => console.error(err)
      }, settings.aiIdentity.voice);

      // Start automatically
      voiceService.startListening();

      return () => {
          voiceService.stopSpeaking();
          voiceService.stopListening();
      };
  }, []);

  const handleFinalInput = async (query: string) => {
      setStatus('thinking');
      setAiResponseText('');
      setSpokenCharIndex(0);

      try {
          let systemContext = "";
          if (settings.aiIdentity) {
              const { role, language } = settings.aiIdentity.personality;
              systemContext = `You are a ${role || 'helpful assistant'}. ${language ? `Speak in ${language}.` : ''} Keep answers concise and conversational.`;
          }

          const response = await generateAIResponse(query, systemContext, { aiState, settings });
          setAiResponseText(response);
          
          if (!isMuted) {
             voiceService.speak(response);
          } else {
             // If muted, just simulate the completion state to allow listening again
             setSpokenCharIndex(response.length);
             setStatus('listening');
             setTimeout(() => voiceService.startListening(), 1000);
          }
      } catch (e) {
          setStatus('listening');
          setTranscript("Error processing request.");
          voiceService.startListening();
      }
  };

  const handleMicToggle = () => {
      if (status === 'listening') {
          voiceService.stopListening();
          setStatus('idle');
      } else {
          voiceService.startListening();
      }
  };

  const isSplit = layoutMode === 'split';

  return (
    <div className="relative w-full h-full bg-[#050505] overflow-hidden flex flex-col font-sans select-none">
        
        {/* --- VISUALIZER --- */}
        <div className={`relative transition-all duration-500 ease-in-out ${isSplit ? 'h-1/2 border-b border-zinc-800' : 'h-full flex-1'}`}>
             
             <div className="absolute inset-0">
                 {showAvatar ? (
                     <div className="w-full h-full relative animate-in fade-in duration-1000 overflow-hidden">
                         {settings.aiIdentity.avatar.imageUrl ? (
                             <img 
                                 src={settings.aiIdentity.avatar.imageUrl} 
                                 alt="Avatar" 
                                 className={`w-full h-full object-cover transition-transform duration-[20s] ease-linear scale-105 ${status === 'speaking' ? 'scale-110' : ''}`}
                             />
                         ) : (
                             <div className="w-full h-full bg-gradient-to-br from-indigo-900 to-black flex items-center justify-center">
                                 <User size={isSplit ? 64 : 120} className="text-white/20" />
                             </div>
                         )}
                         <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-transparent"></div>
                         {status === 'speaking' && <div className="absolute inset-0 bg-purple-500/10 mix-blend-overlay animate-pulse"></div>}
                     </div>
                 ) : (
                     <div className={`w-full h-full ${showTextMode && !isSplit ? 'opacity-30 blur-sm scale-95' : 'opacity-100'}`}>
                        <ParticleOrb status={status} />
                     </div>
                 )}
             </div>

             {/* Header Controls */}
             <div className="absolute top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-4">
                <button 
                    onClick={() => setShowTextMode(!showTextMode)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full border backdrop-blur-md transition-all ${showTextMode ? 'bg-white/10 text-white' : 'bg-black/20 text-zinc-500'}`}
                >
                    <AlignLeft size={16} />
                    {!isSplit && <span className="text-xs font-medium">{showTextMode ? 'Visuals' : 'Text'}</span>}
                </button>

                <div className="flex items-center gap-2">
                    <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${status === 'speaking' ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-zinc-800/50 text-zinc-500 border-zinc-700/50'}`}>
                        {status}
                    </div>
                </div>

                <button 
                    onClick={() => setShowAvatar(!showAvatar)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full border backdrop-blur-md transition-all ${showAvatar ? 'bg-purple-500/20 text-purple-200' : 'bg-black/20 text-zinc-500'}`}
                >
                    <User size={16} />
                    {!isSplit && <span className="text-xs font-medium">{showAvatar ? 'Active' : 'Avatar'}</span>}
                </button>
            </div>
            
            {/* Live Transcript (Input) */}
            {!showTextMode && !isSplit && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-6">
                    {transcript && <p className="text-2xl text-white/90 font-light text-center drop-shadow-lg animate-in fade-in slide-in-from-bottom-2">"{transcript}"</p>}
                    {!transcript && !showAvatar && (
                         <div className="mt-32 px-4 py-1.5 rounded-full bg-black/20 border border-white/5 backdrop-blur-sm text-xs text-zinc-400 font-medium uppercase tracking-widest animate-pulse">
                             {status === 'thinking' ? 'Processing...' : status === 'speaking' ? 'Speaking...' : 'Listening...'}
                         </div>
                    )}
                </div>
            )}
        </div>

        {/* --- TEXT OUTPUT --- */}
        <div className={`
            relative flex flex-col items-center justify-center
            ${isSplit ? 'h-1/2 bg-[#121212]' : showTextMode ? 'absolute inset-0 z-20' : 'hidden'}
        `}>
             <div className="w-full h-full flex items-center justify-center">
                 {aiResponseText ? (
                    <SyncedText text={aiResponseText} spokenCharIndex={spokenCharIndex} />
                 ) : (
                    <div className="text-zinc-500 text-lg font-light flex flex-col items-center gap-4">
                         {status === 'thinking' ? <span>Thinking...</span> : <span>Waiting for input...</span>}
                    </div>
                 )}
             </div>
        </div>

        {/* --- BOTTOM CONTROLS --- */}
        <div className={`
            absolute bottom-0 left-0 right-0 z-50 flex items-center justify-center gap-6 pb-6 pt-12 bg-gradient-to-t from-[#050505] to-transparent
            ${isSplit ? 'pb-4 pt-4' : ''} 
        `}>
             <button onClick={() => { setIsMuted(!isMuted); voiceService.stopSpeaking(); }} className={`p-3 rounded-full border backdrop-blur-md transition-all ${isMuted ? 'bg-red-500/10 text-red-400' : 'bg-zinc-800/50 text-zinc-400'}`}>
                {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>

            <button 
                onClick={handleMicToggle}
                className={`w-16 h-16 rounded-full flex items-center justify-center transition-all shadow-xl active:scale-95 ${
                    status === 'listening' ? 'bg-pink-500 text-white animate-pulse shadow-[0_0_30px_rgba(236,72,153,0.4)]' : 
                    status === 'speaking' ? 'bg-emerald-400 text-black shadow-[0_0_30px_rgba(52,211,153,0.4)]' :
                    status === 'thinking' ? 'bg-amber-400 text-black animate-bounce' : 
                    'bg-white text-black'
                }`}
            >
                {status === 'listening' ? <Mic size={28} /> : 
                 status === 'speaking' ? <Volume2 size={28} /> :
                 status === 'idle' ? <Mic size={28} /> :
                 <Pause size={28} fill="currentColor" />}
            </button>
            
            {!isSplit && (
                <button onClick={() => { voiceService.stopSpeaking(); voiceService.stopListening(); onBack(); }} className="p-3 rounded-full bg-zinc-800/50 border border-white/5 text-zinc-400 hover:text-white backdrop-blur-md">
                    <ChevronDown size={18} />
                </button>
            )}
        </div>
    </div>
  );
};

export default LiveView;
