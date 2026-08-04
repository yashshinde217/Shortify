console.log("Shortify Content Script Loaded on page.");

// Bulletproof function to update ChatGPT's text box, whether it's a textarea or a rich-text div
function setReactInputValue(element, value) {
    if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
        if (nativeInputValueSetter) {
            nativeInputValueSetter.call(element, value);
        } else {
            element.value = value;
        }
    } else {
        // Fallback for contenteditable divs (ChatGPT's modern UI & Quillbot wrappers)
        element.innerText = value;
    }
    // Dispatch an input event so ChatGPT's React code knows the text changed
    element.dispatchEvent(new Event('input', { bubbles: true }));
}

// Function to create and show the Modal
// Function to create and show the Modal
// Function to create and show the Modal
// Function to create and show the Modal
// Function to create and show the Modal
function showModal(originalText) {
    // Remove existing modal if any
    const existing = document.getElementById('shortify-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'shortify-modal';
    
    // Using a pure inline SVG animated spinner
    modal.innerHTML = `
        <div class="shortify-modal-content">
            <h3>✨ Shortifying your prompt...</h3>
            <div id="shortify-modal-body" class="shortify-text-box" style="display: flex; align-items: center; justify-content: center; gap: 12px; padding: 20px;">
                <svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12,1A11,11,0,1,0,23,12,11,11,0,0,0,12,1Zm0,19a8,8,0,1,1,8-8A8,8,0,0,1,12,20Z" opacity=".25" fill="#10a37f"/>
                    <path d="M10.14,1.16a11,11,0,0,0-9,8.92A1.59,1.59,0,0,0,2.46,12,1.52,1.52,0,0,0,4.11,10.7a8,8,0,0,1,6.66-6.61A1.42,1.42,0,0,0,12,2.69h0A1.57,1.57,0,0,0,10.14,1.16Z" fill="#10a37f">
                        <animateTransform attributeName="transform" type="rotate" dur="0.75s" values="0 12 12;360 12 12" repeatCount="indefinite"/>
                    </path>
                </svg>
                <span style="color: #555; font-size: 15px; font-weight: 500;">Waking up AI and optimizing...</span>
            </div>
            <div class="shortify-actions" style="display: none;" id="shortify-actions">
                <button class="shortify-btn-cancel" id="shortify-cancel">Cancel</button>
                <button class="shortify-btn-accept" id="shortify-accept">Accept & Replace</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    const modalBody = document.getElementById('shortify-modal-body');
    const actions = document.getElementById('shortify-actions');

    // DEFENSIVE CHECK: Make sure the extension context wasn't invalidated
    if (!chrome || !chrome.runtime || !chrome.runtime.sendMessage) {
        modalBody.style.display = 'block';
        modalBody.innerHTML = "<div style='color: #d97706; font-weight: 500;'>The extension was updated. Please refresh the page to continue!</div>";
        actions.style.display = 'flex';
        document.getElementById('shortify-accept').style.display = 'none';
        
        document.getElementById('shortify-cancel').onclick = () => modal.remove();
        return;
    }

    // Send the text to the background worker for processing
    chrome.runtime.sendMessage({ action: "process_prompt", text: originalText }, (response) => {
        if (chrome.runtime.lastError || !response || response.error) {
            modalBody.style.display = 'block';
            modalBody.innerHTML = "<div style='color: red;'>Error: " + (chrome.runtime.lastError?.message || response?.error || "Unknown error") + "</div>";
            actions.style.display = 'flex';
            document.getElementById('shortify-accept').style.display = 'none'; // Hide accept on error
            return;
        }

        // Show the successful result
        modalBody.style.display = 'block'; 
        modalBody.style.padding = '10px';
        modalBody.innerText = response.optimized;
        
        actions.style.display = 'flex';

        // Handle Accept button
        document.getElementById('shortify-accept').onclick = () => {
            const textarea = document.getElementById('prompt-textarea');
            if (textarea) {
                // Remove the extra quotes the AI sometimes adds
                let finalTxt = response.optimized.replace(/^"|"$/g, '').trim(); 
                setReactInputValue(textarea, finalTxt);
            }
            modal.remove();
        };
    });

    // Handle Cancel button
    document.getElementById('shortify-cancel').onclick = () => {
        modal.remove();
    };
}
// Inject the floating button into the ChatGPT text box
function injectButton() {
    const textarea = document.getElementById('prompt-textarea');
    if (!textarea) return;

    const parent = textarea.parentElement;
    // If our button is already there, do nothing
    if (parent.querySelector('#shortify-btn')) return;

    // Ensure the parent container can hold our absolutely positioned button
    parent.style.position = 'relative';

    const btn = document.createElement('button');
    btn.id = 'shortify-btn';
    btn.innerText = '✨ Shortify';
    
    btn.onclick = (e) => {
        e.preventDefault();
        
        // 1. Fetch the element fresh in case an extension modified the page
        const currentElement = document.getElementById('prompt-textarea');
        if (!currentElement) return;

        // 2. Safely grab the text, falling back to innerText if .value doesn't exist
        const rawText = currentElement.value || currentElement.innerText || currentElement.textContent || "";
        
        // 3. Now trim is 100% safe because rawText is guaranteed to be a string
        const currentText = rawText.trim();

        if (currentText.length === 0) {
            alert("Please type a prompt first!");
            return;
        }
        
        showModal(currentText);
    };


    parent.appendChild(btn);
}

// Use a MutationObserver to constantly check if the text box exists and needs our button.
const observer = new MutationObserver(() => {
    injectButton();
});
observer.observe(document.body, { childList: true, subtree: true });