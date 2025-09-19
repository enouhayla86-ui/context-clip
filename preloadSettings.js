import { contextBridge, ipcRenderer } from 'electron';

// Cung cấp API an toàn cho Settings window
contextBridge.exposeInMainWorld('settingsAPI', {
    // Nhận dữ liệu từ Main
    onSettingsUpdate: (callback) => ipcRenderer.on('settings-update', (event, data) => callback(data)),
    
    // Quản lý cài đặt
    getSettings: () => ipcRenderer.invoke('get-settings'),
    setAutoStart: (enabled) => ipcRenderer.send('set-auto-start', enabled),
    setShowNotifications: (enabled) => ipcRenderer.send('set-show-notifications', enabled),
    setPollingInterval: (interval) => ipcRenderer.send('set-polling-interval', interval),
    setHistoryLimit: (limit) => ipcRenderer.send('set-history-limit', limit),
    setAutoCleanupDays: (days) => ipcRenderer.send('set-auto-cleanup-days', days),
    setOverlayPosition: (position) => ipcRenderer.send('set-overlay-position', position),
    setOverlayOpacity: (opacity) => ipcRenderer.send('set-overlay-opacity', opacity),
    setTheme: (theme) => ipcRenderer.send('set-theme', theme),
    
    // Quản lý phím tắt
    recordHotkey: (type) => ipcRenderer.invoke('record-hotkey', type),
    
    // Quản lý dữ liệu
    clearAllData: () => ipcRenderer.send('clear-all-data'),
    getCacheSize: () => ipcRenderer.invoke('get-cache-size'),
    
    // Tiện ích
    closeSettings: () => ipcRenderer.send('close-settings'),
    checkForUpdates: () => ipcRenderer.send('check-updates'),
    viewChangelog: () => ipcRenderer.send('view-changelog'),
    reportIssue: () => ipcRenderer.send('report-issue'),
    
    // Cập nhật overlay
    updateOverlayOpacity: (opacity) => ipcRenderer.send('update-overlay-opacity', opacity)
});
