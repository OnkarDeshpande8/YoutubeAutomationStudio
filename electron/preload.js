// electron/preload.js
// Since contextIsolation is false and nodeIntegration is true, we don't strictly need a contextBridge here, 
// but it's good practice to have it ready if we decide to tighten security later.

window.addEventListener('DOMContentLoaded', () => {
    console.log('Preload script loaded.');
});
