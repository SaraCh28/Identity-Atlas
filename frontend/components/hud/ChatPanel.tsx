"use client";

import { useEffect, useState, useRef } from "react";
import { useAtlasStore } from "@/store/useAtlasStore";
import { MessageSquare, X, Send, Sparkles, Bot, User, Compass } from "lucide-react";

export function ChatPanel() {
  const {
    chatMessages,
    chatLoading,
    showChatPanel,
    setShowChatPanel,
    loadChatHistory,
    sendChatMessage,
  } = useAtlasStore();

  const [inputMsg, setInputMsg] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (showChatPanel && chatMessages.length === 0) {
      loadChatHistory();
    }
  }, [showChatPanel, chatMessages.length, loadChatHistory]);

  useEffect(() => {
    if (showChatPanel) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, showChatPanel]);

  if (!showChatPanel) return null;

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputMsg.trim() || chatLoading) return;
    const text = inputMsg;
    setInputMsg("");
    await sendChatMessage(text);
  };

  const suggestionPills = [
    "What themes define my tastes?",
    "What should I watch or listen to next?",
    "Explain my music taste breakdown",
  ];

  return (
    <div className="fixed top-20 right-6 bottom-20 w-[380px] sm:w-[420px] glass-panel rounded-3xl border border-gold-500/20 shadow-2xl flex flex-col z-40 overflow-hidden backdrop-blur-xl animate-fade-in">
      
      {/* Panel Header */}
      <div className="p-4 px-5 border-b border-white/10 flex items-center justify-between bg-black/40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gold-500/10 border border-gold-500/30 flex items-center justify-center text-gold-400">
            <Sparkles className="w-4 h-4 animate-pulse-slow" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
              Atlas Intelligence RAG
            </h2>
            <p className="text-[10px] text-zinc-400">Vector-assisted taste synthesis</p>
          </div>
        </div>

        <button
          onClick={() => setShowChatPanel(false)}
          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
        {chatMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-gold-500/10 border border-gold-500/20 flex items-center justify-center text-gold-400 mb-1">
              <Compass className="w-6 h-6 animate-spin-slow" />
            </div>
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider font-mono">
              Ask Atlas Anything
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Ask about your psychographic patterns, cross-medium connections, or personalized recommendations.
            </p>
            
            {/* Suggestions */}
            <div className="w-full pt-4 space-y-2">
              <span className="text-[10px] uppercase font-mono tracking-widest text-zinc-500 block">Suggested queries</span>
              {suggestionPills.map((pill, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setInputMsg(pill);
                    sendChatMessage(pill);
                  }}
                  className="w-full text-left p-2.5 px-3 rounded-xl bg-white/5 border border-white/5 hover:border-gold-500/30 text-xs text-zinc-300 hover:text-gold-300 transition-all cursor-pointer"
                >
                  ✨ {pill}
                </button>
              ))}
            </div>
          </div>
        ) : (
          chatMessages.map((msg: any, idx: number) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={idx}
                className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs ${
                    isUser
                      ? "bg-gold-500 text-black font-bold"
                      : "bg-white/10 text-gold-400 border border-gold-500/20"
                  }`}
                >
                  {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                </div>

                <div
                  className={`max-w-[80%] rounded-2xl p-3.5 text-xs leading-relaxed ${
                    isUser
                      ? "bg-gold-500/20 border border-gold-500/30 text-white rounded-tr-none"
                      : "bg-white/5 border border-white/10 text-zinc-200 rounded-tl-none"
                  }`}
                >
                  {msg.content}

                  {/* RAG Sources Cited */}
                  {!isUser && msg.sources && msg.sources.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-white/10">
                      <span className="text-[9px] uppercase font-mono tracking-widest text-gold-400 block mb-1">
                        Sources Cited
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {msg.sources.map((s: any, sIdx: number) => (
                          <span
                            key={sIdx}
                            className="text-[9px] px-2 py-0.5 rounded-full bg-black/40 border border-gold-500/20 text-zinc-300 font-mono"
                          >
                            {s.name} ({s.type})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        {chatLoading && (
          <div className="flex gap-3 flex-row items-center text-xs text-zinc-400 font-mono">
            <div className="w-7 h-7 rounded-lg bg-white/10 text-gold-400 border border-gold-500/20 flex items-center justify-center">
              <Bot className="w-3.5 h-3.5 animate-pulse" />
            </div>
            <div className="p-3 bg-white/5 rounded-2xl border border-white/10 animate-pulse">
              Synthesizing vector search results...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Box */}
      <form onSubmit={handleSubmit} className="p-3 bg-black/60 border-t border-white/10 flex items-center gap-2">
        <input
          type="text"
          placeholder="Ask Atlas about your taste profile..."
          value={inputMsg}
          onChange={(e) => setInputMsg(e.target.value)}
          disabled={chatLoading}
          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-gold-500/40"
        />
        <button
          type="submit"
          disabled={chatLoading || !inputMsg.trim()}
          className="p-2 rounded-xl bg-gold-500 hover:bg-gold-400 text-black transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
