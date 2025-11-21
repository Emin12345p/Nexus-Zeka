import React, { useState, useEffect } from 'react';
import { Play, Code, RefreshCw, Smartphone, Monitor } from 'lucide-react';

interface CodeWorkspaceProps {
  code: string;
  onChangeCode: (newCode: string) => void;
}

export const CodeWorkspace: React.FC<CodeWorkspaceProps> = ({ code, onChangeCode }) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');
  const [iframeKey, setIframeKey] = useState(0); // To force reload iframe

  const handleRefresh = () => {
    setIframeKey(prev => prev + 1);
  };

  // Auto-switch to preview when code changes significantly (optional logic, keeping simple for now)
  useEffect(() => {
    if (code) {
      handleRefresh();
    }
  }, [code]);

  return (
    <div className="flex flex-col h-full bg-slate-900 border-l border-slate-800">
      {/* Workspace Header */}
      <div className="h-12 border-b border-slate-800 flex items-center justify-between px-4 bg-slate-950">
        <div className="flex gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => setActiveTab('preview')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeTab === 'preview' 
                ? 'bg-indigo-600 text-white shadow-sm' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Play size={14} />
            Önizleme
          </button>
          <button
            onClick={() => setActiveTab('code')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeTab === 'code' 
                ? 'bg-indigo-600 text-white shadow-sm' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Code size={14} />
            Kod
          </button>
        </div>

        <div className="flex items-center gap-2">
           {activeTab === 'preview' && (
             <button 
              onClick={handleRefresh}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition-colors"
              title="Yeniden Başlat"
             >
               <RefreshCw size={16} />
             </button>
           )}
        </div>
      </div>

      {/* Workspace Content */}
      <div className="flex-1 overflow-hidden relative bg-slate-950">
        
        {/* Preview Area */}
        <div className={`absolute inset-0 transition-opacity duration-300 ${activeTab === 'preview' ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}>
          {code ? (
            <iframe
              key={iframeKey}
              srcDoc={code}
              title="Game Preview"
              className="w-full h-full border-none bg-white"
              sandbox="allow-scripts allow-modals allow-forms allow-popups allow-same-origin"
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-4">
              <div className="w-16 h-16 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center">
                <Play size={24} className="ml-1 opacity-50" />
              </div>
              <p className="text-sm">Henüz çalıştırılacak bir kod yok.</p>
              <p className="text-xs text-slate-600">"Bana bir yılan oyunu yap" demeyi dene.</p>
            </div>
          )}
        </div>

        {/* Code Editor Area */}
        <div className={`absolute inset-0 flex flex-col transition-opacity duration-300 ${activeTab === 'code' ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}>
          <textarea
            value={code}
            onChange={(e) => onChangeCode(e.target.value)}
            className="w-full h-full bg-slate-950 text-indigo-100 font-mono text-sm p-4 resize-none focus:outline-none leading-relaxed"
            spellCheck="false"
            placeholder="// Kod buraya gelecek..."
          />
        </div>

      </div>
    </div>
  );
};