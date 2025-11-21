import React, { useState, useRef } from 'react';
import { ChatMessage } from '../types';
import { Send, Loader2, Paperclip, X } from 'lucide-react';
import { MessageBubble } from './MessageBubble';

interface ChatAreaProps {
  messages: ChatMessage[];
  isTyping: boolean;
  onSendMessage: (content: string, image?: string) => void;
  messagesEndRef: React.RefObject<HTMLDivElement>;
}

export const ChatArea: React.FC<ChatAreaProps> = ({ 
  messages, 
  isTyping, 
  onSendMessage, 
  messagesEndRef 
}) => {
  const [input, setInput] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((input.trim() || selectedImage) && !isTyping) {
      onSendMessage(input, selectedImage || undefined);
      setInput('');
      setSelectedImage(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if ((input.trim() || selectedImage) && !isTyping) {
        onSendMessage(input, selectedImage || undefined);
        setInput('');
        setSelectedImage(null);
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
    // Reset input value to allow selecting the same file again if needed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const removeSelectedImage = () => {
    setSelectedImage(null);
  };

  return (
    <div className="flex flex-col h-full max-w-5xl mx-auto w-full overflow-hidden">
      {/* Messages List */}
      <div className="flex-1 overflow-y-auto min-h-0 p-4 md:p-6 space-y-6 scroll-smooth">
        {messages.map((msg, index) => (
          <MessageBubble 
            key={msg.id} 
            message={msg} 
            isLast={index === messages.length - 1} 
          />
        ))}
        
        {isTyping && messages[messages.length - 1]?.role === 'user' && (
           <div className="flex justify-start animate-pulse">
             <div className="bg-slate-800/50 rounded-2xl rounded-tl-none py-3 px-4 flex items-center gap-2">
               <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
               <span className="text-sm text-slate-400">Nexus düşünüyor...</span>
             </div>
           </div>
        )}
        
        <div ref={messagesEndRef} className="h-4" />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-slate-950 border-t border-slate-800/50 flex-shrink-0 z-10">
        <form 
          onSubmit={handleSubmit}
          className={`relative max-w-3xl mx-auto bg-slate-900 rounded-xl border border-slate-800 shadow-xl shadow-black/20 transition-all
            ${selectedImage ? 'rounded-t-none border-t-0' : ''}
            focus-within:border-indigo-500/50 focus-within:ring-1 focus-within:ring-indigo-500/20
          `}
        >
          {/* Image Preview Area */}
          {selectedImage && (
            <div className="absolute bottom-full left-0 w-full bg-slate-900 border border-slate-800 border-b-0 rounded-t-xl p-3 flex gap-3">
              <div className="relative group">
                <div className="w-16 h-16 rounded-lg overflow-hidden border border-slate-700 bg-slate-950">
                  <img src={selectedImage} alt="Upload preview" className="w-full h-full object-cover" />
                </div>
                <button
                  type="button"
                  onClick={removeSelectedImage}
                  className="absolute -top-2 -right-2 bg-slate-800 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded-full p-1 shadow-md border border-slate-700 transition-colors"
                >
                  <X size={12} />
                </button>
              </div>
            </div>
          )}

          <div className="flex items-end p-2 gap-2">
            <input 
              type="file" 
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept="image/*"
              className="hidden"
            />
            
            <button
              type="button"
              onClick={triggerFileSelect}
              className={`p-3 rounded-lg transition-colors mb-0.5 flex-shrink-0 ${
                selectedImage ? 'text-indigo-400 bg-indigo-500/10' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
              title="Resim Ekle"
            >
              <Paperclip size={20} />
            </button>

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={selectedImage ? "Görsel hakkında bir şeyler yaz..." : "Bir mesaj yaz..."}
              rows={1}
              className="w-full bg-transparent text-slate-200 placeholder-slate-500 text-sm md:text-base py-3 resize-none focus:outline-none max-h-48"
              style={{ height: 'auto', minHeight: '24px' }}
              onInput={(e) => {
                const target = e.target as HTMLTextAreaElement;
                target.style.height = 'auto';
                target.style.height = Math.min(target.scrollHeight, 192) + 'px';
              }}
            />
            
            <button
              type="submit"
              disabled={(!input.trim() && !selectedImage) || isTyping}
              className="p-3 rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50 disabled:bg-slate-800 disabled:text-slate-500 transition-all active:scale-95 mb-0.5 flex-shrink-0"
            >
              <Send size={18} />
            </button>
          </div>
        </form>
        <div className="text-center mt-2">
          <p className="text-[10px] text-slate-600">
            Yapay zeka hata yapabilir. Kodları ve önemli bilgileri kontrol edin.
          </p>
        </div>
      </div>
    </div>
  );
};