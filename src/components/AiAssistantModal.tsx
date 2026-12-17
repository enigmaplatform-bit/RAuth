import React, { useState } from 'react';
import {
  Sparkles,
  Send,
  X,
  Bot,
  User,
  Loader2,
  Copy,
  Check,
  Flame,
  Film,
  Radio,
  Lightbulb
} from 'lucide-react';
import { ThemeConfig, VideoPost } from '../types';

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ThemeConfig;
  currentPost?: VideoPost | null;
}

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  simulated?: boolean;
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  config,
  currentPost
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: `Hello! I'm **Rauth AI**, powered by Gemini. Ask me anything about ${
        currentPost ? `"${currentPost.title}"` : 'trending videos, live streaming strategies, or gaming tutorials'
      }.`,
      timestamp: 'Just now'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSend = async (customPrompt?: string) => {
    const promptToSend = customPrompt || input.trim();
    if (!promptToSend || loading) return;

    const userMessage: Message = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: promptToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!customPrompt) setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/gemini/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptToSend,
          videoTitle: currentPost?.title,
          creatorName: currentPost?.author.name,
          context: currentPost
            ? {
                title: currentPost.title,
                creator: currentPost.author.name,
                category: currentPost.category,
                description: currentPost.description
              }
            : undefined
        })
      });

      const data = await res.json();
      const aiMessage: Message = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: data.text || data.fallbackText || 'I could not generate an answer right now.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        simulated: data.simulated
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (err: any) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: 'Rauth AI is experiencing high traffic. Please try asking again shortly!',
          timestamp: 'Just now'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />

      {/* Modal Card */}
      <div className="relative w-full max-w-lg bg-[#141416] border border-[#2d2d35] rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[600px] z-10 animate-[fadeIn_0.2s_ease-out]">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#1b1b20] border-b border-[#2d2d35] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#FF6A39] to-amber-500 flex items-center justify-center text-white shadow-md">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-bold text-white">Ask Rauth AI</h3>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-600/30 text-blue-400 font-bold border border-blue-500/30">
                  Gemini 3.7
                </span>
              </div>
              <p className="text-[11px] text-gray-400">Intelligent video & stream companion</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Suggested Quick Prompts */}
        <div className="px-4 py-2 bg-[#121214] border-b border-white/5 flex items-center gap-2 overflow-x-auto scrollbar-none">
          <span className="text-[11px] text-gray-400 shrink-0 flex items-center gap-1 font-medium">
            <Lightbulb className="w-3 h-3 text-amber-400" /> Ideas:
          </span>
          <button
            onClick={() => handleSend('Summarize the key highlights and takeaways from this video')}
            className="px-2.5 py-1 rounded-full bg-[#202025] hover:bg-[#2c2c34] text-[11px] text-gray-300 hover:text-white border border-white/5 shrink-0 transition-colors"
          >
            Summarize video
          </button>
          <button
            onClick={() => handleSend('What are the top strategies used by the creator in this stream?')}
            className="px-2.5 py-1 rounded-full bg-[#202025] hover:bg-[#2c2c34] text-[11px] text-gray-300 hover:text-white border border-white/5 shrink-0 transition-colors"
          >
            Stream strategy
          </button>
          <button
            onClick={() => handleSend('Explain the tech stack or game mechanics featured here')}
            className="px-2.5 py-1 rounded-full bg-[#202025] hover:bg-[#2c2c34] text-[11px] text-gray-300 hover:text-white border border-white/5 shrink-0 transition-colors"
          >
            Explain mechanics
          </button>
        </div>

        {/* Chat History */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3.5">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex items-start gap-2.5 ${m.sender === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs ${
                  m.sender === 'user'
                    ? 'bg-[#FF6A39] text-white'
                    : 'bg-[#222228] text-amber-400 border border-white/10'
                }`}
              >
                {m.sender === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
              </div>

              <div
                className={`relative max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed group ${
                  m.sender === 'user'
                    ? 'bg-[#FF6A39] text-white rounded-tr-xs'
                    : 'bg-[#1e1e24] text-gray-200 border border-white/10 rounded-tl-xs'
                }`}
              >
                <div className="whitespace-pre-wrap">{m.text}</div>

                <div className="mt-1.5 flex items-center justify-between text-[10px] text-gray-400">
                  <span>{m.timestamp}</span>
                  {m.sender === 'ai' && (
                    <button
                      onClick={() => handleCopy(m.id, m.text)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity ml-2 text-gray-400 hover:text-white flex items-center gap-1"
                    >
                      {copiedId === m.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-gray-400 text-xs p-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#FF6A39]" />
              <span>Rauth AI is thinking...</span>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-3 bg-[#18181b] border-t border-[#2d2d35] flex items-center gap-2"
        >
          <input
            type="text"
            placeholder="Ask about this video, timestamps, coding or gaming..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            className="flex-1 bg-[#222228] text-white text-xs px-3.5 py-2.5 rounded-xl border border-[#333] outline-none focus:border-[#FF6A39]"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="w-9 h-9 rounded-xl bg-[#FF6A39] hover:bg-[#ff7e54] disabled:opacity-40 text-white flex items-center justify-center transition-colors shrink-0 shadow"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
