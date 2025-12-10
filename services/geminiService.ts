import { AIEngine, LocalModel, AIState, IntegrationProvider, SettingsState, DynamicViewData } from '../types';
import { GoogleGenAI } from "@google/genai";
import { getGeminiTools, executeAction } from './integrationService';

// This service acts as the AI Orchestrator.
// It routes requests based on the selected engine in the Settings.

interface AIRequestConfig {
  aiState: AIState;
  pageContext?: string;
  connectedIntegrations?: IntegrationProvider[]; // Pass connected integrations to enable tools
  onStatusUpdate?: (status: string) => void; // For UI feedback during tool execution
  settings?: SettingsState; // Pass global settings for AI Identity
}

const RESPONSE_FORMAT_INSTRUCTIONS = `
**STRICT RESPONSE FORMATTING RULES:**
1.  **Title:** Always start with a main title using Markdown H1 (\`# Title\`). It should be clear and professional.
2.  **Structure:** Organize content using H2 (\`##\`) for main sections (e.g., Introduction, Analysis, Steps, Conclusion) and H3 (\`###\`) for subsections.
3.  **Lists:** Use ordered lists (\`1.\`) for steps/processes and unordered lists (\`-\`) for features/points.
4.  **Emphasis:** Use **bold** to highlight key terms or important takeaways.
5.  **Clarity:** Ensure paragraphs are concise and easy to read on mobile.
6.  **Style:** Use emojis sparingly and only if they add value.
7.  **Final Layout:**
    -   # Main Title
    -   ## Introduction/Context
    -   (Content)
    -   ## Detailed Steps/Analysis
    -   (List or Content)
    -   ## Summary
`;

// Helper to safely get env vars without crashing in browser
const getEnvVar = (key: string): string | undefined => {
  try {
    // @ts-ignore
    if (typeof process !== 'undefined' && process.env) {
      // @ts-ignore
      return process.env[key];
    }
  } catch (e) {
    return undefined;
  }
  return undefined;
};

export const generateAIResponse = async (
  prompt: string, 
  contextText: string = '',
  config?: AIRequestConfig // Now accepts the full AI State
): Promise<string> => {
  
  // Default to Gemini if env key exists, otherwise check config
  const engine = config?.aiState.activeEngine || AIEngine.GEMINI;
  const aiState = config?.aiState;

  // Enhance prompt with context and FORMATTING INSTRUCTIONS
  const basePrompt = contextText 
    ? `Context:\n${contextText}\n\nUser Query: ${prompt}`
    : prompt;
    
  const finalPrompt = `${basePrompt}\n\n${RESPONSE_FORMAT_INSTRUCTIONS}`;

  try {
    switch (engine) {
      case AIEngine.OLLAMA:
        return await callOllama(finalPrompt, aiState?.activeModelId || 'llama3', aiState?.ollamaUrl);
      
      case AIEngine.LM_STUDIO:
        // LM Studio usually runs on port 1234. We pass the base URL from settings or default.
        return await callLMStudio(finalPrompt, 'local-model', aiState?.ollamaUrl ? aiState.ollamaUrl.replace('11434', '1234') : undefined);

      case AIEngine.OPEN_ROUTER:
        return await callOpenRouter(finalPrompt, aiState?.openRouterKey);

      case AIEngine.GEMINI:
        // Pass tool config, callback and AI Identity settings
        return await callGemini(finalPrompt, aiState?.geminiKey, config?.connectedIntegrations, config?.onStatusUpdate, config?.settings);

      default:
        return "Please select a valid AI Engine in settings.";
    }
  } catch (error: any) {
    console.error("AI Service Error:", error);
    // Preserve specific error messages for UI handling (like OLLAMA_ORIGINS)
    if (error.message.includes("OLLAMA_ORIGINS")) throw error;
    throw new Error(error.message || `Error connecting to ${engine}. Ensure the service is running locally or your API key is valid.`);
  }
};

// --- New: Dynamic View Conversion ---
export const generateDynamicLayout = async (content: string, aiState: AIState): Promise<DynamicViewData> => {
    const apiKey = getEnvVar('API_KEY') || aiState.geminiKey;
    if (!apiKey) throw new Error("API Key required for Dynamic View.");

    const prompt = `
Transformă următorul text într-o interfață dinamică în format JSON. Folosește doar schema Dynamic View definită mai sus. Nu include text în afara JSON-ului, nu include explicații, nu folosi HTML sau Markdown. Transformă informația în componente logice (paragrafe, carduri, tab-uri, galerii). Iată textul care trebuie convertit:

${content}

Schema JSON obligatorie:
{
  "type": "dynamic_view",
  "title": "Titlul conținutului",
  "sections": [
    { "type": "section_title", "text": "Titlul secțiunii" },
    { "type": "paragraph", "text": "Textul explicativ." },
    { "type": "card_list", "items": [{ "title": "Titlu", "description": "Descriere" }] },
    { "type": "tabs", "tabs": { "TabName": { "type": "paragraph", "text": "Content" } } },
    { "type": "gallery", "images": [{ "url": "...", "caption": "..." }] }
  ]
}`;

    try {
        const ai = new GoogleGenAI({ apiKey: apiKey });
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json"
            }
        });

        const jsonText = response.text || "{}";
        return JSON.parse(jsonText) as DynamicViewData;
    } catch (e: any) {
        console.error("Dynamic View Error:", e);
        throw new Error("Failed to generate dynamic layout.");
    }
};


// --- Google Gemini (SDK Implementation with Function Calling) ---
async function callGemini(
    prompt: string, 
    userKey?: string, 
    connectedIntegrations: IntegrationProvider[] = [],
    onStatusUpdate?: (status: string) => void,
    settings?: SettingsState
): Promise<string> {
    const apiKey = getEnvVar('API_KEY') || userKey;

    if (!apiKey) {
        throw new Error("No API Key found. Please ensure process.env.API_KEY is set or enter one in settings.");
    }
    
    try {
        const ai = new GoogleGenAI({ apiKey: apiKey });
        
        // 1. Get Tools based on connected integrations
        const tools = getGeminiTools(connectedIntegrations);
        const config: any = {};
        
        if (tools.length > 0) {
            config.tools = [{ functionDeclarations: tools }];
        }

        // 2. Inject AI Identity & Personality into System Instruction
        let instruction = `You are a personalized AI assistant. Always follow the structured response format provided in the prompt.`;

        if (settings?.aiIdentity) {
            const { profile, personality } = settings.aiIdentity;
            
            // Inject Role
            if (personality.role) instruction += ` Your role is a ${personality.role}.`;
            
            // Inject Tone & Verbosity
            const toneDesc = personality.tone < 30 ? "Serious and Formal" : personality.tone > 70 ? "Fun and Casual" : "Balanced";
            const lengthDesc = personality.verbosity < 30 ? "Concise and Brief" : personality.verbosity > 70 ? "Detailed and Comprehensive" : "Standard length";
            
            instruction += ` Adopt a ${toneDesc} tone. Keep responses ${lengthDesc}.`;
            if (personality.emojiUsage) instruction += ` Feel free to use emojis where appropriate.`;
            
            // Inject User Context
            if (profile.bio) instruction += `\n\nUser Bio: ${profile.bio}`;
            if (profile.goals) instruction += `\nUser Goals: ${profile.goals}`;
            if (profile.learningStyle) instruction += `\nLearning Style: ${profile.learningStyle}`;
        }
        
        config.systemInstruction = instruction;

        // 3. Initial Call
        if (onStatusUpdate) onStatusUpdate("Thinking...");
        
        let response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: config
        });

        // 4. Handle Function Calls (Multi-turn simulation)
        const functionCalls = response.functionCalls;
        
        if (functionCalls && functionCalls.length > 0) {
            const toolResponses = [];

            for (const call of functionCalls) {
                const { name, args } = call;
                if (onStatusUpdate) onStatusUpdate(`Executing ${name.replace(/_/g, ' ')}...`);

                let result;
                // Router: Map function name to IntegrationProvider
                if (name === 'create_calendar_event') {
                    result = await executeAction(IntegrationProvider.GOOGLE_CALENDAR, 'create_event', args);
                } else if (name === 'send_email') {
                    result = await executeAction(IntegrationProvider.GMAIL, 'send_email', args);
                } else if (name === 'create_github_issue') {
                    result = await executeAction(IntegrationProvider.GITHUB, 'create_issue', args);
                } else if (name === 'send_slack_message') {
                    result = await executeAction(IntegrationProvider.SLACK, 'send_message', args);
                } else {
                    result = { success: false, message: "Function not implemented in backend." };
                }
                
                // Construct Tool Response
                toolResponses.push({
                    functionResponse: {
                        name: name,
                        response: { result: result }
                    }
                });
            }
            
            // 5. Send Tool Output back to Gemini
            if (onStatusUpdate) onStatusUpdate("Finalizing response...");
            
            // Note: In a stateless call like generateContent, we need to provide the history.
            // Since this is a simple implementation, we reconstruct a basic history of [UserPrompt, ModelCall, ToolResponse].
            const secondResponse = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: [
                    { role: 'user', parts: [{ text: prompt }] },
                    { role: 'model', parts: response.candidates?.[0]?.content?.parts || [] },
                    { role: 'tool', parts: toolResponses }
                ],
                config: config 
            });

            return secondResponse.text || "Action executed, but no final summary generated.";
        }

        return response.text || "No response text generated.";
    } catch (e: any) {
        throw new Error(`Gemini Error: ${e.message}`);
    }
}

// --- Local Engine: Ollama ---
// Standard Port: 11434
async function callOllama(prompt: string, model: string, baseUrl: string = 'http://127.0.0.1:11434'): Promise<string> {
  // Ensure we don't double slash
  const cleanUrl = baseUrl.replace(/\/$/, '');
  
  // Helper to perform the fetch with retry logic
  const performRequest = async (url: string) => {
    try {
        const response = await fetch(`${url}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: model,
                prompt: prompt,
                stream: false
            })
        });

        if (!response.ok) {
            if (response.status === 404) {
                throw new Error(`Model '${model}' not found. Run 'ollama pull ${model}' in your terminal.`);
            }
            throw new Error(`Ollama API Error: ${response.statusText}`);
        }
        
        const data = await response.json();
        return data.response;
    } catch (e: any) {
        throw e;
    }
  };

  try {
    return await performRequest(cleanUrl);
  } catch (e: any) {
    console.error("Ollama connection failed:", e);

    // Fallback logic: If 127.0.0.1 failed, try localhost
    if (cleanUrl.includes("127.0.0.1")) {
        try {
            const fallbackUrl = cleanUrl.replace("127.0.0.1", "localhost");
            console.log(`Retrying with fallback: ${fallbackUrl}`);
            return await performRequest(fallbackUrl);
        } catch (e2) {
            // If fallback fails, throw original error or specific help message
        }
    }

    // Return specific error message that UI looks for to display help
    if (e.message.includes("Failed to fetch") || e.message.includes("NetworkError")) {
         throw new Error(`Connection failed to ${cleanUrl}. Check: 1. Ollama is running. 2. OLLAMA_ORIGINS="*" is set. (See solution below)`);
    }
    throw e;
  }
}

// --- Local Engine: LM Studio ---
// Standard Port: 1234
// Standard Endpoint: /v1/chat/completions
async function callLMStudio(prompt: string, model: string = "local-model", baseUrl: string = 'http://127.0.0.1:1234'): Promise<string> {
  // LM Studio mimics OpenAI API
  const cleanUrl = baseUrl.replace(/\/$/, '');
  
  try {
    const response = await fetch(`${cleanUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: 'You are a helpful assistant.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7
      })
    });

    if (!response.ok) {
        throw new Error(`LM Studio Error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    return data.choices[0]?.message?.content || "No response.";
  } catch (e: any) {
    if (e.message.includes("Failed to fetch")) {
         throw new Error('Could not connect to LM Studio at ' + cleanUrl + '. Ensure "Start Server" is ON in LM Studio (Port 1234) and CORS is enabled.');
    }
    throw e;
  }
}

// --- Cloud Engine: OpenRouter ---
async function callOpenRouter(prompt: string, apiKey?: string): Promise<string> {
  if (!apiKey) {
    return "Please enter an OpenRouter API Key in Settings to use Cloud models.";
  }

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "UILDER"
      },
      body: JSON.stringify({
        "model": "mistralai/mistral-7b-instruct:free", 
        "messages": [
          { "role": "user", "content": prompt }
        ]
      })
    });

    if (!response.ok) throw new Error(`OpenRouter Error: ${response.statusText}`);
    const data = await response.json();
    return data.choices[0]?.message?.content || "No content returned.";
  } catch (e) {
    throw e;
  }
}

// --- Mock Download Logic ---
export const simulateModelDownload = (
  modelId: string, 
  updateProgress: (progress: number) => void
): Promise<void> => {
  return new Promise((resolve) => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 5; // Random speed
      if (progress >= 100) {
        progress = 100;
        updateProgress(100);
        clearInterval(interval);
        resolve();
      } else {
        updateProgress(progress);
      }
    }, 200);
  });
};