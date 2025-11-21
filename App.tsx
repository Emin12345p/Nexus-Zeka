import React, { useState, useRef, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { CodeWorkspace } from './components/CodeWorkspace';
import { AIMode, ChatMessage, AppState, MemoryItem } from './types';
import { INITIAL_MESSAGE } from './constants';
import { generateResponseStream, generateImageContent } from './services/geminiService';
import { Menu, Trash2, Layout, X } from 'lucide-react';

export default function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  // Initial state loader from local storage could go here in a real app
  const [appState, setAppState] = useState<AppState>({
    currentMode: AIMode.GAME_DEV, 
    messages: [INITIAL_MESSAGE],
    isTyping: false,
    generatedCode: null,
    isPreviewOpen: false,
    memory: []
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load memory from local storage on mount
  useEffect(() => {
    const savedMemory = localStorage.getItem('nexus_memory');
    if (savedMemory) {
      try {
        setAppState(prev => ({ ...prev, memory: JSON.parse(savedMemory) }));
      } catch (e) {
        console.error("Failed to parse memory", e);
      }
    }
  }, []);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const togglePreview = () => setAppState(prev => ({ ...prev, isPreviewOpen: !prev.isPreviewOpen }));

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [appState.messages, appState.isTyping]);

  // Handle auto-opening preview if generated code is found
  useEffect(() => {
    if (appState.generatedCode && !appState.isPreviewOpen) {
      // Only auto-open on desktop to avoid jarring mobile ux
      if (window.innerWidth >= 1024) {
        setAppState(prev => ({ ...prev, isPreviewOpen: true }));
      }
    }
  }, [appState.generatedCode]);

  const handleModeChange = (mode: AIMode) => {
    const isMobile = window.innerWidth < 1024;
    setAppState((prev) => ({
      ...prev,
      currentMode: mode,
      messages: [INITIAL_MESSAGE], 
      generatedCode: null,
      // Auto open preview in Game Dev mode only on desktop
      isPreviewOpen: mode === AIMode.GAME_DEV && !isMobile
    }));
    if (isMobile) {
      setIsSidebarOpen(false);
    }
  };

  const handleClearChat = () => {
    if (window.confirm('Sohbet geçmişi ve kodlar silinecek. Emin misiniz?')) {
      setAppState((prev) => ({
        ...prev,
        messages: [INITIAL_MESSAGE],
        generatedCode: null
      }));
    }
  };

  const handleClearMemory = () => {
    if (window.confirm('Öğrenilen tüm bilgiler silinecek. Yapay zeka sizi unutacak. Emin misiniz?')) {
      localStorage.removeItem('nexus_memory');
      setAppState(prev => ({ ...prev, memory: [] }));
    }
  };

  const handleCodeChange = (newCode: string) => {
    setAppState(prev => ({ ...prev, generatedCode: newCode }));
  };

  const extractCodeFromText = (text: string): string | null => {
    // Look for HTML blocks
    const htmlMatch = text.match(/```html([\s\S]*?)```/);
    if (htmlMatch && htmlMatch[1]) {
      return htmlMatch[1].trim();
    }
    return null;
  };

  // Function to extract and save learning data [[OGREN: ...]]
  const processLearningTags = (text: string) => {
    const regex = /\[\[OGREN:\s*(.*?)\]\]/g;
    let match;
    let newMemories: MemoryItem[] = [];
    
    while ((match = regex.exec(text)) !== null) {
      const content = match[1].trim();
      // Check if we already have this (simple check)
      if (!appState.memory.some(m => m.content === content)) {
        newMemories.push({
          id: Date.now().toString() + Math.random().toString(),
          content: content,
          timestamp: Date.now()
        });
      }
    }

    if (newMemories.length > 0) {
      const updatedMemory = [...appState.memory, ...newMemories];
      setAppState(prev => ({ ...prev, memory: updatedMemory }));
      localStorage.setItem('nexus_memory', JSON.stringify(updatedMemory));
    }

    // Return clean text without the tags
    return text.replace(regex, '').trim();
  };

  const handleSendMessage = async (content: string, image?: string) => {
    if (!content.trim() && !image) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: content,
      timestamp: new Date(),
      attachment: image ? {
        type: 'image',
        data: image.split(',')[1] // Store only base64 data part for consistent type usage
      } : undefined
    };

    // CRITICAL FIX: Create the new history array IMMEDIATELY
    const newHistory = [...appState.messages, userMsg];

    setAppState((prev) => ({
      ...prev,
      messages: newHistory,
      isTyping: true,
    }));

    // Create a placeholder for the AI response
    const aiMsgId = (Date.now() + 1).toString();
    const initialAiMsg: ChatMessage = {
      id: aiMsgId,
      role: 'model',
      content: '',
      timestamp: new Date(),
    };

    setAppState((prev) => ({
      ...prev,
      messages: [...prev.messages, initialAiMsg],
    }));

    try {
      if (appState.currentMode === AIMode.ASSET_GEN) {
        // Image Generation Mode
        const result = await generateImageContent(content, appState.currentMode, newHistory, image);
        
        setAppState((prev) => ({
          ...prev,
          messages: prev.messages.map((msg) =>
            msg.id === aiMsgId ? { 
              ...msg, 
              content: result.text || "İşte oluşturduğum görsel:", 
              attachment: result.imageData ? { type: 'image', data: result.imageData } : undefined
            } : msg
          ),
        }));

      } else {
        // Text Streaming Mode
        const stream = await generateResponseStream(content, image, appState.currentMode, newHistory, appState.memory);
        let accumulatedText = '';

        for await (const chunk of stream) {
          accumulatedText += chunk;
          
          setAppState((prev) => {
            return {
              ...prev,
              messages: prev.messages.map((msg) =>
                msg.id === aiMsgId ? { ...msg, content: accumulatedText } : msg
              ),
            };
          });
        }

        // Post-processing after stream ends
        const code = extractCodeFromText(accumulatedText);
        const cleanText = processLearningTags(accumulatedText);

        setAppState(prev => ({
          ...prev,
          messages: prev.messages.map((msg) =>
            msg.id === aiMsgId ? { ...msg, content: cleanText } : msg
          ),
          generatedCode: code || prev.generatedCode,
          isPreviewOpen: code ? true : prev.isPreviewOpen
        }));
      }

    } catch (error) {
      console.error("Error generating response:", error);
      setAppState((prev) => ({
        ...prev,
        messages: prev.messages.map((msg) =>
          msg.id === aiMsgId ? { ...msg, content: "Üzgünüm, bir hata oluştu. Lütfen tekrar deneyin." } : msg
        ),
      }));
    } finally {
      setAppState((prev) => ({ ...prev, isTyping: false }));
    }
  };

  return (
    // h-[100dvh] ensures full height on mobile browsers without address bar issues
    <div className="flex h-screen supports-[height:100dvh]:h-[100dvh] bg-slate-950 overflow-hidden text-slate-100">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 left-0 z-30 w-72 bg-slate-900 border-r border-slate-800 transform transition-transform duration-300 ease-in-out flex flex-col
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        md:relative md:translate-x-0
        ${!isSidebarOpen && 'md:hidden'} 
      `}>
        <Sidebar 
          currentMode={appState.currentMode} 
          onModeChange={handleModeChange} 
          memoryCount={appState.memory.length}
          onClearMemory={handleClearMemory}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full w-full relative min-w-0">
        {/* Header - flex-shrink-0 prevents it from squashing when keyboard opens */}
        <header className="h-16 flex-shrink-0 border-b border-slate-800 flex items-center px-4 justify-between bg-slate-950/50 backdrop-blur z-10">
          <div className="flex items-center gap-3">
            <button 
              onClick={toggleSidebar}
              className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors md:hidden"
            >
              <Menu size={24} />
            </button>
            <h1 className="text-lg font-semibold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400 truncate">
              Nexus Zeka
            </h1>
          </div>
          
          <div className="flex items-center gap-3">
             <button
               onClick={togglePreview}
               className={`p-2 rounded-lg transition-colors flex items-center gap-2 ${
                 appState.isPreviewOpen 
                  ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-600/30' 
                  : 'text-slate-400 hover:bg-slate-800'
               }`}
               title="Kod Stüdyosu / Önizleme"
             >
               {appState.isPreviewOpen ? <Layout size={18} /> : <Layout size={18} />}
               <span className="hidden sm:inline text-xs font-medium">
                 {appState.isPreviewOpen ? 'Stüdyoyu Kapat' : 'Stüdyoyu Aç'}
               </span>
             </button>
             
             <div className="w-px h-6 bg-slate-800 mx-1 hidden sm:block"></div>

             <button 
              onClick={handleClearChat}
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-900 rounded-lg transition-colors"
              title="Sohbeti Temizle"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </header>

        {/* Content Body: Split View */}
        <div className="flex-1 flex overflow-hidden relative">
          
          {/* Chat Panel */}
          <main className={`
            flex-1 flex flex-col min-w-0 transition-all duration-300
            ${appState.isPreviewOpen ? 'w-full lg:w-1/2' : 'w-full'}
            ${appState.isPreviewOpen && window.innerWidth < 1024 ? 'hidden' : 'flex'}
          `}>
            <ChatArea 
              messages={appState.messages} 
              isTyping={appState.isTyping} 
              onSendMessage={handleSendMessage}
              messagesEndRef={messagesEndRef}
            />
          </main>

          {/* Preview Panel */}
          {appState.isPreviewOpen && (
            <div className={`
              flex flex-col border-l border-slate-800 bg-slate-900 transition-all duration-300
              ${appState.isPreviewOpen ? 'w-full lg:w-1/2' : 'w-0'}
            `}>
              {/* Mobile Close Button for Preview */}
              <div className="lg:hidden p-2 bg-slate-950 border-b border-slate-800 flex justify-between items-center flex-shrink-0">
                <span className="text-sm font-semibold text-slate-300 px-2">Kod Stüdyosu</span>
                <button onClick={togglePreview} className="p-2 text-slate-400">
                  <X size={20} />
                </button>
              </div>
              <CodeWorkspace 
                code={appState.generatedCode || ''} 
                onChangeCode={handleCodeChange} 
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}