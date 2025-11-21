import React from 'react';

export enum AIMode {
  CHAT = 'CHAT',
  GAME_DEV = 'GAME_DEV',
  COMPLEX_SOLVER = 'COMPLEX_SOLVER',
  ASSET_GEN = 'ASSET_GEN',
  CODE_EXPERT = 'CODE_EXPERT',
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
  attachment?: {
    type: 'image';
    data: string; // base64
  };
}

export interface MemoryItem {
  id: string;
  content: string;
  timestamp: number;
}

export interface AppState {
  currentMode: AIMode;
  messages: ChatMessage[];
  isTyping: boolean;
  generatedCode: string | null; // For the canvas/editor
  isPreviewOpen: boolean; // To toggle the split view
  memory: MemoryItem[]; // Learned facts
}

export interface ModeConfig {
  id: AIMode;
  label: string;
  description: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  systemInstruction?: string;
  modelName: string;
  thinkingBudget?: number;
}