/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { create, all } from 'mathjs';
import { GoogleGenAI } from "@google/genai";
import { 
  Calculator, 
  MessageSquare, 
  History, 
  Settings, 
  Delete, 
  ChevronRight, 
  Sparkles,
  RotateCcw,
  X,
  Send
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

const math = create(all);

interface HistoryItem {
  expression: string;
  result: string;
  timestamp: number;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export default function App() {
  const [display, setDisplay] = useState('0');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [aiInput, setAiInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'calc' | 'history'>('calc');
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  const handleNumber = (num: string) => {
    setDisplay(prev => prev === '0' ? num : prev + num);
  };

  const handleOperator = (op: string) => {
    setDisplay(prev => prev + op);
  };

  const clearDisplay = () => {
    setDisplay('0');
  };

  const deleteLast = () => {
    setDisplay(prev => prev.length > 1 ? prev.slice(0, -1) : '0');
  };

  const calculate = () => {
    try {
      const result = math.evaluate(display);
      const formattedResult = result.toString();
      setHistory(prev => [{
        expression: display,
        result: formattedResult,
        timestamp: Date.now()
      }, ...prev].slice(0, 50));
      setDisplay(formattedResult);
    } catch (error) {
      setDisplay('Error');
      setTimeout(() => setDisplay('0'), 1500);
    }
  };

  const handleAiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;

    const userMsg = aiInput;
    setAiInput('');
    setChatMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsAiLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: userMsg,
        config: {
          systemInstruction: "You are a mathematical assistant integrated into a scientific calculator. Help users solve math problems, explain concepts, or perform complex calculations. Keep responses concise and use markdown for math notation.",
        },
      });

      const text = response.text || "I'm sorry, I couldn't process that.";
      setChatMessages(prev => [...prev, { role: 'assistant', content: text }]);
    } catch (error) {
      setChatMessages(prev => [...prev, { role: 'assistant', content: "Error connecting to AI. Please check your API key." }]);
    } finally {
      setIsAiLoading(false);
    }
  };

  const buttons = [
    { label: 'C', action: clearDisplay, className: 'text-red-500 font-bold' },
    { label: '(', action: () => handleOperator('(') },
    { label: ')', action: () => handleOperator(')') },
    { label: '/', action: () => handleOperator('/'), className: 'text-emerald-500' },
    
    { label: 'sin', action: () => handleOperator('sin(') },
    { label: '7', action: () => handleNumber('7') },
    { label: '8', action: () => handleNumber('8') },
    { label: '9', action: () => handleNumber('9') },
    { label: '*', action: () => handleOperator('*'), className: 'text-emerald-500' },
    
    { label: 'cos', action: () => handleOperator('cos(') },
    { label: '4', action: () => handleNumber('4') },
    { label: '5', action: () => handleNumber('5') },
    { label: '6', action: () => handleNumber('6') },
    { label: '-', action: () => handleOperator('-'), className: 'text-emerald-500' },
    
    { label: 'tan', action: () => handleOperator('tan(') },
    { label: '1', action: () => handleNumber('1') },
    { label: '2', action: () => handleNumber('2') },
    { label: '3', action: () => handleNumber('3') },
    { label: '+', action: () => handleOperator('+'), className: 'text-emerald-500' },
    
    { label: 'log', action: () => handleOperator('log10(') },
    { label: '0', action: () => handleNumber('0') },
    { label: '.', action: () => handleNumber('.') },
    { label: 'DEL', action: deleteLast, className: 'text-orange-500' },
    { label: '=', action: calculate, className: 'bg-emerald-600 text-white row-span-1' },
  ];

  const scientificButtons = [
    { label: 'π', action: () => handleNumber('pi') },
    { label: 'e', action: () => handleNumber('e') },
    { label: '^', action: () => handleOperator('^') },
    { label: '√', action: () => handleOperator('sqrt(') },
    { label: '!', action: () => handleOperator('!') },
  ];

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0]">
      {/* Header */}
      <header className="border-b border-[#141414] p-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5" />
          <h1 className="font-serif italic text-lg tracking-tight">AI Scientific Calculator</h1>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => setIsAiOpen(!isAiOpen)}
            className={cn(
              "flex items-center gap-2 px-3 py-1 border border-[#141414] text-xs uppercase tracking-widest transition-all",
              isAiOpen ? "bg-[#141414] text-[#E4E3E0]" : "hover:bg-[#141414] hover:text-[#E4E3E0]"
            )}
          >
            <Sparkles className="w-3 h-3" />
            AI Assistant
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-8 h-[calc(100vh-80px)]">
        {/* Calculator Section */}
        <section className="lg:col-span-7 flex flex-col gap-4 h-full">
          {/* Display */}
          <div className="bg-white border border-[#141414] p-6 flex flex-col justify-end items-end min-h-[160px] shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
            <div className="text-xs font-mono opacity-50 mb-2 uppercase tracking-widest">Current Expression</div>
            <div className="text-4xl font-mono break-all text-right w-full overflow-x-auto whitespace-nowrap scrollbar-hide">
              {display}
            </div>
          </div>

          {/* Controls */}
          <div className="flex-1 grid grid-cols-5 gap-2">
            {/* Scientific Sidebar */}
            <div className="col-span-1 flex flex-col gap-2">
              {scientificButtons.map((btn) => (
                <button
                  key={btn.label}
                  onClick={btn.action}
                  className="flex-1 border border-[#141414] bg-white hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors font-mono text-sm uppercase"
                >
                  {btn.label}
                </button>
              ))}
            </div>

            {/* Main Grid */}
            <div className="col-span-4 grid grid-cols-4 gap-2">
              {buttons.map((btn, idx) => (
                <button
                  key={idx}
                  onClick={btn.action}
                  className={cn(
                    "border border-[#141414] bg-white hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors font-mono text-lg py-4",
                    btn.className
                  )}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Sidebar Section (History or AI) */}
        <aside className="lg:col-span-5 flex flex-col gap-4 h-full overflow-hidden">
          <div className="flex border-b border-[#141414]">
            <button 
              onClick={() => setActiveTab('calc')}
              className={cn(
                "flex-1 py-2 text-[10px] uppercase tracking-[0.2em] font-bold",
                activeTab === 'calc' ? "bg-[#141414] text-[#E4E3E0]" : "hover:bg-white/50"
              )}
            >
              {isAiOpen ? 'AI Assistant' : 'History'}
            </button>
          </div>

          <div className="flex-1 bg-white border border-[#141414] shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] overflow-hidden flex flex-col">
            {isAiOpen ? (
              /* AI Chat Interface */
              <div className="flex flex-col h-full">
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {chatMessages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-40">
                      <Sparkles className="w-12 h-12 mb-4" />
                      <p className="font-serif italic text-sm">Ask me to solve an equation, explain a theorem, or convert units.</p>
                    </div>
                  )}
                  {chatMessages.map((msg, i) => (
                    <div key={i} className={cn(
                      "flex flex-col max-w-[85%]",
                      msg.role === 'user' ? "ml-auto items-end" : "mr-auto items-start"
                    )}>
                      <div className={cn(
                        "p-3 text-sm border border-[#141414]",
                        msg.role === 'user' ? "bg-[#141414] text-[#E4E3E0]" : "bg-[#F5F5F5]"
                      )}>
                        {msg.content}
                      </div>
                      <span className="text-[9px] uppercase tracking-widest mt-1 opacity-50">
                        {msg.role === 'user' ? 'You' : 'Assistant'}
                      </span>
                    </div>
                  ))}
                  {isAiLoading && (
                    <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest opacity-50">
                      <div className="w-1 h-1 bg-[#141414] animate-bounce" />
                      <div className="w-1 h-1 bg-[#141414] animate-bounce [animation-delay:0.2s]" />
                      <div className="w-1 h-1 bg-[#141414] animate-bounce [animation-delay:0.4s]" />
                      AI is thinking
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>
                <form onSubmit={handleAiSubmit} className="p-4 border-t border-[#141414] flex gap-2">
                  <input
                    type="text"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder="Ask math question..."
                    className="flex-1 bg-transparent border-b border-[#141414] py-1 text-sm focus:outline-none"
                  />
                  <button type="submit" className="p-2 hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors">
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            ) : (
              /* History Interface */
              <div className="flex-1 overflow-y-auto">
                {history.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-40">
                    <History className="w-12 h-12 mb-4" />
                    <p className="font-serif italic text-sm">No calculations yet.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#141414]">
                    {history.map((item, i) => (
                      <div 
                        key={i} 
                        className="p-4 hover:bg-[#F5F5F5] cursor-pointer group transition-colors"
                        onClick={() => setDisplay(item.result)}
                      >
                        <div className="flex justify-between items-start mb-1">
                          <span className="text-[10px] font-mono opacity-50 uppercase tracking-widest">
                            {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <div className="font-mono text-xs opacity-60 mb-1">{item.expression}</div>
                        <div className="font-mono text-lg font-bold">= {item.result}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* Footer Info */}
      <footer className="fixed bottom-4 left-4 text-[9px] uppercase tracking-[0.3em] opacity-30 pointer-events-none">
        Scientific Engine v1.0.4 // AI Integrated // System Ready
      </footer>
    </div>
  );
}
