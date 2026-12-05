import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  Mic,
  MicOff,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { SUGGESTED_AI_QUESTIONS } from '../data/biharData';
import { FarmerProfile } from '../lib/offlineStore';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

interface FarmingAssistantViewProps {
  profile: FarmerProfile;
  isOnline: boolean;
  aiConfigured: boolean | null;
}

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

const CHAT_STORAGE_KEY = 'kisanmitra_chat_history_v1';

export const FarmingAssistantView: React.FC<FarmingAssistantViewProps> = ({
  profile,
  isOnline,
  aiConfigured,
}) => {
  const [language, setLanguage] = useState<'en' | 'hi'>(profile.preferredLanguage);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = window.localStorage.getItem(CHAT_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as ChatMessage[];
    } catch {
      // ignore
    }
    return [
      {
        id: 'welcome-1',
        role: 'assistant',
        text: `Namaste! I am KisanMitra AI. Ask me in simple English or Hindi about ${profile.primaryCrop}, soil care, irrigation, pest prevention, harvesting, or selling in ${profile.district}, Bihar.`,
        timestamp: new Date().toISOString(),
      },
    ];
  });

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition
    );
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    try {
      window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // ignore
    }
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    return () => {
      if (ttsSupported) {
        window.speechSynthesis.cancel();
      }
      recognitionRef.current?.stop();
    };
  }, [ttsSupported]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    if (!isOnline) {
      setError('You are offline. Live AI answers require an internet connection, though your past chat history remains readable here.');
      return;
    }

    setError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextMessages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          crop: profile.primaryCrop,
          district: profile.district,
          soilType: profile.soilType,
          language,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.message || 'Unable to get a response from KisanMitra AI.');
        return;
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        timestamp: data.answeredAt || new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setError('Network error reaching the AI assistant. Please retry when connected.');
    } finally {
      setLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    if (!speechSupported) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const SpeechCtor = ((window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as new () => SpeechRecognitionLike;
    const recognition = new SpeechCtor();
    recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => {
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const toggleReadAloud = (msg: ChatMessage) => {
    if (!ttsSupported) return;
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(msg.text.replace(/[*#•]/g, ''));
    utterance.lang = /[\u0900-\u097F]/.test(msg.text) ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.95;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  const clearHistory = () => {
    if (ttsSupported) window.speechSynthesis.cancel();
    setSpeakingId(null);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        text: `Chat cleared. Ask anything about seeds, fertilizers, irrigation, pests, storage, or selling ${profile.primaryCrop} in ${profile.district}.`,
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#2E8B57]">
            Conversational Agri-Advisor · {profile.district} · {profile.primaryCrop.split('(')[0].trim()}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#123D2A]">
            AI Farming Assistant
          </h1>
        </div>

        <div className="flex items-center gap-3 self-start">
          <div className="flex items-center gap-1 p-1 bg-white border border-[#E4DFD3] rounded-xl">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                language === 'en' ? 'bg-[#123D2A] text-white' : 'text-[#4F6056]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                language === 'hi' ? 'bg-[#123D2A] text-white' : 'text-[#4F6056]'
              }`}
            >
              हिन्दी
            </button>
          </div>

          <button
            type="button"
            onClick={clearHistory}
            aria-label="Clear chat history"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#E4DFD3] bg-white text-[#5C6E63] hover:text-red-700 hover:bg-red-50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {(!isOnline || aiConfigured === false) && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <WifiOff className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-amber-950">
            {!isOnline
              ? 'You are offline. Previous answers remain saved below; reconnect to ask new AI questions.'
              : 'GEMINI_API_KEY is not configured on the server. Configure the API key in server environment variables to enable live AI replies.'}
          </p>
        </div>
      )}

      {/* Suggested Questions */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#5C6E63]">Suggested Questions (Tap to Ask)</p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_AI_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              disabled={loading || !isOnline}
              className="text-left min-h-[40px] rounded-xl border border-[#D8D2C3] bg-white px-3.5 py-2 text-xs font-medium text-[#17231C] hover:border-[#2E8B57] hover:bg-[#F8F6EF] disabled:opacity-50 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Thread */}
      <div className="bg-white border border-[#E4DFD3] rounded-2xl flex flex-col h-[520px]">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#123D2A] text-white'
                    : 'bg-[#F8F6EF] border border-[#E4DFD3] text-[#17231C]'
                }`}
              >
                {msg.text}
              </div>

              <div className="mt-1.5 flex items-center gap-3 text-[11px] text-[#6B7B71] px-1">
                <span>
                  {msg.role === 'user' ? 'You' : 'KisanMitra AI'} ·{' '}
                  {new Date(msg.timestamp).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                {msg.role === 'assistant' && ttsSupported && (
                  <button
                    type="button"
                    onClick={() => toggleReadAloud(msg)}
                    className="inline-flex items-center gap-1 font-semibold text-[#2E8B57] hover:text-[#123D2A]"
                  >
                    {speakingId === msg.id ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5" /> Stop Reading
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" /> Listen
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-[#4F6056]">
              <Loader2 className="w-4 h-4 animate-spin text-[#2E8B57]" />
              <span>Preparing practical farming advice...</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {error && (
          <div className="mx-4 mb-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-3 sm:p-4 border-t border-[#E4DFD3] flex items-center gap-2"
        >
          {speechSupported && (
            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label={listening ? 'Stop voice input' : 'Speak your question'}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors shrink-0 ${
                listening
                  ? 'bg-red-600 border-red-600 text-white'
                  : 'border-[#D8D2C3] bg-[#F8F6EF] text-[#123D2A] hover:bg-[#EFECE1]'
              }`}
            >
              {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
          )}

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={1500}
            placeholder={
              language === 'hi'
                ? 'अपना खेती से जुड़ा सवाल लिखें या माइक दबाकर बोलें...'
                : 'Ask about seeds, irrigation, yellow leaves, fertilizers, or selling...'
            }
            className="flex-1 min-h-[44px] rounded-xl border border-[#D8D2C3] bg-[#F8F6EF] px-4 text-sm text-[#17231C] placeholder:text-[#738379] focus:outline-none focus:ring-2 focus:ring-[#2E8B57]"
          />

          <button
            type="submit"
            disabled={loading || !input.trim() || !isOnline}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#123D2A] px-4 text-sm font-semibold text-white hover:bg-[#0E2F20] disabled:opacity-50 transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>

      <p className="text-xs text-[#5C6E63]">
        Advisory Notice: Always verify pesticide and fertilizer dosages on product labels or with
        your local Krishi Vigyan Kendra (KVK) before field application.
      </p>
    </div>
  );
};
