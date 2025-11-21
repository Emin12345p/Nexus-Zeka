import React from 'react';
import { AIMode } from '../types';
import { MODE_CONFIGS } from '../constants';
import { Brain } from 'lucide-react';

interface SidebarProps {
  currentMode: AIMode;
  onModeChange: (mode: AIMode) => void;
  memoryCount: number;
  onClearMemory: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentMode, onModeChange, memoryCount, onClearMemory }) => {
  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Fixed Header */}
      <div className="p-6 pb-4 flex-shrink-0">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mb-3 shadow-lg shadow-indigo-500/20">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-slate-100 tracking-tight">Mod Seçimi</h2>
        <p className="text-xs text-slate-500 mt-1">İhtiyacına uygun zekayı seç.</p>
      </div>

      {/* Scrollable List */}
      <div className="flex-1 overflow-y-auto px-4 space-y-2 min-h-0 custom-scrollbar pb-4">
        {Object.values(MODE_CONFIGS).map((config) => {
          const Icon = config.icon;
          const isActive = currentMode === config.id;
          
          return (
            <button
              key={config.id}
              onClick={() => onModeChange(config.id)}
              className={`w-full text-left p-3 rounded-xl transition-all duration-200 group relative overflow-hidden border flex-shrink-0 ${
                isActive 
                  ? 'bg-slate-800/50 border-indigo-500/50 shadow-md shadow-black/20' 
                  : 'bg-transparent border-transparent hover:bg-slate-800/30 hover:border-slate-700'
              }`}
            >
              {isActive && (
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 to-transparent pointer-events-none" />
              )}
              
              <div className="flex items-start gap-3 relative z-10">
                <div className={`p-2 rounded-lg ${isActive ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-400 group-hover:text-slate-200'}`}>
                  <Icon size={20} />
                </div>
                <div>
                  <h3 className={`font-medium ${isActive ? 'text-indigo-100' : 'text-slate-300'}`}>
                    {config.label}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed pr-2">
                    {config.description}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Memory & Status Footer */}
      <div className="mt-auto p-4 border-t border-slate-800 flex-shrink-0 bg-slate-900 space-y-3">
        
        {/* Memory Indicator */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-slate-400">
            <Brain size={14} className={memoryCount > 0 ? "text-indigo-400" : ""} />
            <span className="text-xs font-medium">Hafıza: {memoryCount} bilgi</span>
          </div>
          {memoryCount > 0 && (
            <button 
              onClick={onClearMemory}
              className="text-[10px] text-red-400 hover:text-red-300 hover:underline"
            >
              Unut
            </button>
          )}
        </div>

        <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-800/50">
          <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Durum</h4>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-xs text-slate-300">Sistem Çevrimiçi</span>
          </div>
          <div className="mt-2 text-[10px] text-slate-600">
            v1.1.0 • Self-Learning Active
          </div>
        </div>
      </div>
    </div>
  );
};