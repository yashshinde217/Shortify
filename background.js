// background.js - Background Service Worker for Shortify

async function setupOffscreenDocument(path) {
  if (await chrome.offscreen.hasDocument()) {
    return;
  }
  await chrome.offscreen.createDocument({
    url: path,
    reasons: ['WORKERS'],
    justification: 'Run Transformers.js AI model locally for prompt compression.'
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'process_prompt') {
    (async () => {
      try {
        // 1. Fetch the saved style (default to 'concise' if nothing is saved yet)
        const storageData = await chrome.storage.local.get(['optimizationStyle']);
        const currentStyle = storageData.optimizationStyle || 'concise';

        await setupOffscreenDocument('offscreen.html');
        
        let response = null;
        for (let attempts = 0; attempts < 5; attempts++) {
          try {
            response = await chrome.runtime.sendMessage({
              type: 'RUN_COMPRESSION',
              prompt: message.text,
              style: currentStyle // 2. Pass the style to the offscreen document!
            });
            if (response) break;
          } catch (e) {
            await new Promise(r => setTimeout(r, 150));
          }
        }
        
        sendResponse(response || { error: "Offscreen document failed to respond." });
      } catch (err) {
        sendResponse({ error: err.message });
      }
    })();
    
    return true; 
  }
});

console.log("Shortify Background Service Worker initialized.");