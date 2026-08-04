// offscreen.js - Offscreen AI Handler
import { pipeline, env } from './lib/transformers.min.js';

// Tell Transformers.js to use our local WebAssembly files
env.backends.onnx.wasm.wasmPaths = chrome.runtime.getURL('lib/');
env.allowLocalModels = false; 

// FIX: Disable multithreading so it uses the standard .wasm files we downloaded!
env.backends.onnx.wasm.numThreads = 1;
env.allowLocalModels = false;

let aiPipeline = null;

async function initAI() {
  if (!aiPipeline) {
    console.log("Initializing AI Model... (Downloading/Loading from cache)");
    // Load a lightweight model excellent at rewriting/summarizing
    aiPipeline = await pipeline('text2text-generation', 'Xenova/LaMini-Flan-T5-77M');
    console.log("AI Model loaded and ready!");
  }
  return aiPipeline;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'RUN_COMPRESSION') {
    (async () => {
      try {
        const ai = await initAI();
        console.log("Compressing prompt:", message.prompt, "with style:", message.style);
        
        const rawText = message.prompt;
        const requestedStyle = message.style || 'concise';

        // 1. Pick the AI instruction based on the requested style
        let systemInstruction = "";
        switch (requestedStyle) {
          case "professional":
            systemInstruction = "Rewrite this to be highly professional, polite, and clear:";
            break;
          case "coding":
            systemInstruction = "Rewrite this as a precise technical prompt for a coding assistant:";
            break;
          case "creative":
            systemInstruction = "Rewrite this to be highly creative, engaging, and expressive:";
            break;
          case "concise":
          default:
            systemInstruction = "Rewrite this to be as short and concise as possible without losing meaning:";
            break;
        }

        // 2. Combine instruction with user text
        const instruction = `${systemInstruction} "${rawText}"`;
        
        const result = await ai(instruction, {
          max_new_tokens: 60,
          temperature: 0.3
        });

        const optimizedText = result[0].generated_text.trim();
        
        // Check if the connection is still open before sending
        try {
          sendResponse({
            status: "success",
            original: message.prompt,
            optimized: optimizedText
          });
        } catch (e) {
          console.log("Response not sent - port closed (Likely due to initial download time).");
        }

      } catch (error) {
        console.error("AI Generation Error:", error);
        try {
          sendResponse({ error: error.message });
        } catch (e) {} // Ignore port closed errors
      }
    })();
    return true; // Keep channel open for async processing
  }
});