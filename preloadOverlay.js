import { contextBridge, ipcRenderer } from 'electron';

// Cung cấp API an toàn cho cửa sổ overlay
contextBridge.exposeInMainWorld('overlayAPI', {
    toggleMainWindow: () => {
        console.log('toggleMainWindow called in preload');
        ipcRenderer.send('toggle-main-window');
    },
    onUpdateOpacity: (callback) => ipcRenderer.on('update-opacity', (event, opacity) => callback(opacity))
});
