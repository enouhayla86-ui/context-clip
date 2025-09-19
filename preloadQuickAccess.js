import { contextBridge, ipcRenderer } from 'electron';

// Cung cấp API an toàn cho Quick Access window
contextBridge.exposeInMainWorld('quickAccessAPI', {
    // Nhận dữ liệu từ Main
    onUpdateHistory: (callback) => ipcRenderer.on('update-history', (event, data) => callback(data)),
    
    // Gửi yêu cầu đến Main
    requestPaste: (itemId) => ipcRenderer.send('request-paste', itemId),
    pinItem: (itemId) => ipcRenderer.send('pin-item', itemId),
    clearHistory: () => ipcRenderer.send('clear-history'),
    openSettings: () => ipcRenderer.send('open-settings'),
    hideWindow: () => ipcRenderer.send('hide-quick-access'),
    
    // Tự động điền
    requestAutofill: (itemId) => ipcRenderer.send('request-autofill', itemId)
});
