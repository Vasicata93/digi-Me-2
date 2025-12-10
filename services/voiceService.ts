import { AIVoice } from '../types';

// --- Types ---
type VoiceStatus = 'idle' | 'listening' | 'thinking' | 'speaking' | 'denied';

interface VoiceConfig {
    onStatusChange: (status: VoiceStatus) => void;
    onTranscript: (text: string, isFinal: boolean) => void;
    onBoundary?: (charIndex: number) => void;
    onError?: (error: string) => void;
}

// --- Constants ---
const LANG_PATTERNS = {
    ro: /\b(și|este|sunt|pentru|care|nu|da|ce|unde|când|bună|ziua|mulțumesc)\b/i,
    de: /\b(der|die|das|und|ist|nicht|ja|nein|hallo|danke|bitte|wir|sind)\b/i,
    en: /\b(the|and|is|are|not|yes|no|hello|thanks|please|what|where)\b/i,
};

// --- Service Class ---
class VoiceService {
    private recognition: any | null = null;
    private synthesis: SpeechSynthesis = window.speechSynthesis;
    private config: VoiceConfig | null = null;
    private isListening = false;
    private voiceSettings: AIVoice | null = null;

    // --- Initialization ---
    init(config: VoiceConfig, voiceSettings: AIVoice) {
        this.config = config;
        this.voiceSettings = voiceSettings;

        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            this.recognition.continuous = false; // We want to stop after a sentence to process, or keep false for dictation bursts
            this.recognition.interimResults = true;
            this.recognition.maxAlternatives = 1;
            // Default to browser lang, but we handle multi-lang output
            this.recognition.lang = navigator.language || 'en-US';

            this.recognition.onstart = () => {
                this.isListening = true;
                this.stopSpeaking(); // Stop AI if user starts speaking (Interruption Handling)
                this.config?.onStatusChange('listening');
            };

            this.recognition.onresult = (event: any) => {
                let interimTranscript = '';
                let finalTranscript = '';

                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript;
                    } else {
                        interimTranscript += event.results[i][0].transcript;
                    }
                }

                if (finalTranscript) {
                    this.config?.onTranscript(finalTranscript, true);
                    // For dictation, we might want to keep listening, but standard behavior implies a pause stops it.
                    // The component handles restart if needed.
                    this.stopListening();
                } else if (interimTranscript) {
                    this.config?.onTranscript(interimTranscript, false);
                }
            };

            this.recognition.onerror = (event: any) => {
                console.error("ASR Error:", event.error);
                if (event.error === 'not-allowed') {
                    this.config?.onStatusChange('denied');
                } else {
                    this.config?.onError?.(event.error);
                }
                this.isListening = false;
            };

            this.recognition.onend = () => {
                this.isListening = false;
                this.config?.onStatusChange('idle');
            };
        }
    }

    // --- Speech Recognition Control ---
    startListening(languageCode?: string) {
        if (!this.recognition) return;
        
        // Map simple codes to full locales
        const langMap: Record<string, string> = {
            'RO': 'ro-RO',
            'EN': 'en-US',
            'DE': 'de-DE'
        };
        
        // Set language based on input or fallback
        if (languageCode) {
            this.recognition.lang = langMap[languageCode] || languageCode;
        }

        try {
            this.stopSpeaking(); // Ensure silence
            this.recognition.start();
        } catch (e) {
            // Already started
        }
    }

    stopListening() {
        if (!this.recognition) return;
        this.recognition.stop();
        this.isListening = false;
    }

    // --- Text to Speech (Premium Logic) ---
    async speak(text: string, forceLanguage?: string) {
        if (!text) return;

        this.stopSpeaking(); // Cancel current
        this.config?.onStatusChange('speaking');

        const detectedLang = forceLanguage || this.detectLanguage(text);
        const voice = this.getBestVoice(detectedLang);

        const utterance = new SpeechSynthesisUtterance(text);
        if (voice) utterance.voice = voice;
        
        // Map settings to utterance
        // Stability -> Rate (0.8 - 1.2)
        // Similarity -> Pitch (0.9 - 1.1)
        const rate = 0.8 + ((this.voiceSettings?.stability || 50) / 100) * 0.4;
        const pitch = 0.9 + ((this.voiceSettings?.similarityBoost || 50) / 100) * 0.2;
        const volume = (this.voiceSettings?.volume || 100) / 100;

        utterance.rate = rate;
        utterance.pitch = pitch;
        utterance.volume = volume;

        utterance.onboundary = (event) => {
             this.config?.onBoundary?.(event.charIndex + event.charLength);
        };

        utterance.onend = () => {
            this.config?.onStatusChange('idle'); 
        };

        this.synthesis.speak(utterance);
    }

    stopSpeaking() {
        if (this.synthesis.speaking || this.synthesis.pending) {
            this.synthesis.cancel();
        }
    }

    // --- Heuristic Helpers ---

    private detectLanguage(text: string): string {
        if (LANG_PATTERNS.ro.test(text)) return 'ro-RO';
        if (LANG_PATTERNS.de.test(text)) return 'de-DE';
        // Default fallbacks
        return 'en-US';
    }

    private getBestVoice(langCode: string): SpeechSynthesisVoice | null {
        const voices = this.synthesis.getVoices();
        
        // Filter by lang
        const langVoices = voices.filter(v => v.lang.startsWith(langCode.split('-')[0]));

        if (langVoices.length === 0) return null;

        // 1. Premium / Google / Microsoft
        const premium = langVoices.find(v => v.name.includes("Google") || v.name.includes("Premium") || v.name.includes("Natural"));
        if (premium) return premium;

        // 2. Default
        const def = langVoices.find(v => v.default);
        if (def) return def;

        return langVoices[0];
    }
}

export const voiceService = new VoiceService();