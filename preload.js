import { contextBridge, ipcRenderer } from 'electron';

// Cung cấp API an toàn cho Renderer process
contextBridge.exposeInMainWorld('electronAPI', {
    // Nhận dữ liệu từ Main
    onUpdateHistory: (callback) => ipcRenderer.on('update-history', (event, data) => callback(data)),

    // Gửi dữ liệu tới Main
    requestPaste: (itemId) => ipcRenderer.send('request-paste', itemId),
    
    // Gửi yêu cầu pin item
    pinItem: (itemId) => ipcRenderer.send('pin-item', itemId),
    
    // Gửi yêu cầu tự động điền
    requestAutoFill: (itemId) => ipcRenderer.send('request-autofill', itemId)
});