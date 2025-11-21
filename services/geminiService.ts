import { GoogleGenAI, Content } from "@google/genai";
import { AIMode, ChatMessage, MemoryItem } from '../types';
import { MODE_CONFIGS } from '../constants';

// Ensure API Key is present
const apiKey = process.env.API_KEY;
if (!apiKey) {
  console.error("API Key is missing! Please check process.env.API_KEY");
}

const ai = new GoogleGenAI({ apiKey: apiKey });

const buildHistory = (history: ChatMessage[], prompt: string, image?: string): Content[] => {
  // Remove the very last user message from history if it matches the current prompt
  // This prevents duplication because App.tsx adds the message to UI state before calling this service
  const previousMessages = history.slice(0, -1);

  const contents: Content[] = previousMessages
    .filter(msg => msg.content.trim() !== '' || msg.attachment)
    .map(msg => {
      const parts = [];
      
      // If there is text
      if (msg.content) {
        parts.push({ text: msg.content });
      }
      
      // If there is an image attachment
      if (msg.attachment && msg.attachment.type === 'image') {
        parts.push({
          inlineData: {
            mimeType: 'image/png', // Assuming PNG/JPEG based on typical canvas/upload
            data: msg.attachment.data
          }
        });
      }

      return {
        role: msg.role,
        parts: parts
      };
    });

  // Add the current new prompt and image
  const currentParts = [];
  
  if (image) {
     // The image comes in as a data URL (data:image/xyz;base64,....) or just base64 depending on source
     // In App.tsx we pass the full data URL from file reader or just base64.
     // Let's handle the standard "data:image..." format stripping if passed raw, 
     // OR if passed as pure base64 from App logic.
     
     let cleanBase64 = image;
     let mimeType = 'image/png';

     if (image.includes('base64,')) {
        const [header, data] = image.split('base64,');
        cleanBase64 = data;
        const mimeMatch = header.match(/:(.*?);/);
        if (mimeMatch) {
          mimeType = mimeMatch[1];
        }
     }

     currentParts.push({
        inlineData: {
          mimeType: mimeType,
          data: cleanBase64
        }
     });
  }

  if (prompt) {
    currentParts.push({ text: prompt });
  }

  contents.push({
    role: 'user',
    parts: currentParts
  });

  return contents;
};

const injectMemoryToSystemInstruction = (baseInstruction: string | undefined, memory: MemoryItem[]) => {
  if (!memory || memory.length === 0) return baseInstruction;

  const memoryText = memory.map(m => `- ${m.content}`).join('\n');
  return `${baseInstruction || ''}

[SİSTEM HAFIZASI / ÖĞRENİLEN BİLGİLER]
Kullanıcı hakkında şu bilgilere sahipsin (bunları bağlama göre kullan):
${memoryText}
[HAFIZA SONU]`;
};

/**
 * Generates a text response stream.
 */
export const generateResponseStream = async (
  prompt: string, 
  image: string | undefined,
  mode: AIMode, 
  history: ChatMessage[],
  memory: MemoryItem[]
): Promise<AsyncGenerator<string, void, unknown>> => {
  
  const config = MODE_CONFIGS[mode];
  const contents = buildHistory(history, prompt, image);

  const systemInstruction = injectMemoryToSystemInstruction(config.systemInstruction, memory);

  const generationConfig: any = {
    systemInstruction: systemInstruction,
  };

  if (config.thinkingBudget && config.thinkingBudget > 0) {
    generationConfig.thinkingConfig = {
      thinkingBudget: config.thinkingBudget
    };
  }

  try {
    const responseStream = await ai.models.generateContentStream({
      model: config.modelName,
      contents: contents,
      config: generationConfig
    });

    return (async function* () {
      for await (const chunk of responseStream) {
        const text = chunk.text;
        if (text) {
          yield text;
        }
      }
    })();

  } catch (error) {
    console.error("Gemini API Stream Error:", error);
    throw error;
  }
};

/**
 * Generates an image response (for Asset Gen mode).
 * Returns an object containing text description and optional base64 image data.
 */
export const generateImageContent = async (
  prompt: string,
  mode: AIMode,
  history: ChatMessage[],
  image?: string
): Promise<{ text: string; imageData?: string }> => {
  
  const config = MODE_CONFIGS[mode];
  const contents = buildHistory(history, prompt, image);

  try {
    const response = await ai.models.generateContent({
      model: config.modelName,
      contents: contents,
      config: {}
    });

    let textOutput = "";
    let imageOutput = undefined;

    if (response.candidates && response.candidates[0].content.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.text) {
          textOutput += part.text;
        }
        if (part.inlineData) {
          imageOutput = part.inlineData.data;
        }
      }
    }

    return { text: textOutput, imageData: imageOutput };

  } catch (error) {
    console.error("Gemini API Image Error:", error);
    throw error;
  }
};