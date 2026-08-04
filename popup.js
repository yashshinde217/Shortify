document.addEventListener('DOMContentLoaded', () => {
    const styleDropdown = document.getElementById('prompt-style');

    // 1. Load the saved setting when the popup opens (defaults to 'concise' if empty)
    chrome.storage.local.get(['optimizationStyle'], (result) => {
        if (result.optimizationStyle) {
            styleDropdown.value = result.optimizationStyle;
        }
    });

    // 2. Save the setting immediately whenever the user changes the dropdown
    styleDropdown.addEventListener('change', (e) => {
        const selectedStyle = e.target.value;
        chrome.storage.local.set({ optimizationStyle: selectedStyle }, () => {
            // Optional: You could show a brief "Saved!" checkmark here in the future
            console.log('Optimization style saved as:', selectedStyle);
        });
    });
});