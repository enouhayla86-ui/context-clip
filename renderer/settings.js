const navItems = document.querySelectorAll('.nav-item');
const sections = document.querySelectorAll('.section');
const closeBtn = document.getElementById('close-settings');
const overlayOpacitySlider = document.getElementById('overlay-opacity');
const opacityValue = document.getElementById('opacity-value');

// Navigation
navItems.forEach(item => {
    item.addEventListener('click', () => {
        const sectionId = item.dataset.section;
        
        // Update active nav item
        navItems.forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');
        
        // Show corresponding section
        sections.forEach(section => section.classList.remove('active'));
        document.getElementById(sectionId).classList.add('active');
    });
});

// Close settings
closeBtn.addEventListener('click', () => {
    console.log('Close settings button clicked');
    if (window.settingsAPI && window.settingsAPI.closeSettings) {
        console.log('Calling closeSettings');
        window.settingsAPI.closeSettings();
    } else {
        console.error('settingsAPI not available');
    }
});

// Overlay opacity slider
overlayOpacitySlider.addEventListener('input', (e) => {
    const value = Math.round(e.target.value * 100);
    opacityValue.textContent = `${value}%`;
    window.settingsAPI.updateOverlayOpacity(parseFloat(e.target.value));
});

// Auto start checkbox
document.getElementById('auto-start').addEventListener('change', (e) => {
    window.settingsAPI.setAutoStart(e.target.checked);
});

// Show notifications checkbox
document.getElementById('show-notifications').addEventListener('change', (e) => {
    window.settingsAPI.setShowNotifications(e.target.checked);
});

// Polling interval
document.getElementById('polling-interval').addEventListener('change', (e) => {
    window.settingsAPI.setPollingInterval(parseInt(e.target.value));
});

// History limit
document.getElementById('history-limit').addEventListener('change', (e) => {
    window.settingsAPI.setHistoryLimit(parseInt(e.target.value));
});

// Auto cleanup days
document.getElementById('auto-cleanup-days').addEventListener('change', (e) => {
    window.settingsAPI.setAutoCleanupDays(parseInt(e.target.value));
});

// Overlay position
document.getElementById('overlay-position').addEventListener('change', (e) => {
    window.settingsAPI.setOverlayPosition(e.target.value);
});

// Theme
document.getElementById('theme').addEventListener('change', (e) => {
    window.settingsAPI.setTheme(e.target.value);
});

// Clear cache
document.getElementById('clear-cache').addEventListener('click', () => {
    if (confirm('Bạn có chắc chắn muốn xóa toàn bộ dữ liệu?')) {
        window.settingsAPI.clearAllData();
        updateCacheSize();
    }
});

// Hotkey change buttons
document.querySelectorAll('.change-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const hotkeyInput = e.target.closest('.hotkey-input');
        const hotkeyType = hotkeyInput.id.replace('-hotkey', '');
        
        // Start recording new hotkey
        btn.textContent = 'Nhấn phím...';
        btn.disabled = true;
        
        window.settingsAPI.recordHotkey(hotkeyType).then(newHotkey => {
            // Update display
            const keys = newHotkey.split('+');
            const keySpans = hotkeyInput.querySelectorAll('.key');
            
            keySpans.forEach((span, index) => {
                if (keys[index]) {
                    span.textContent = keys[index];
                } else {
                    span.style.display = 'none';
                }
            });
            
            btn.textContent = 'Thay đổi';
            btn.disabled = false;
        }).catch(() => {
            btn.textContent = 'Thay đổi';
            btn.disabled = false;
        });
    });
});

// About section buttons
document.getElementById('check-updates').addEventListener('click', () => {
    window.settingsAPI.checkForUpdates();
});

document.getElementById('view-changelog').addEventListener('click', () => {
    window.settingsAPI.viewChangelog();
});

document.getElementById('report-issue').addEventListener('click', () => {
    window.settingsAPI.reportIssue();
});

// Load settings on startup
window.addEventListener('DOMContentLoaded', () => {
    console.log('Settings DOM content loaded');
    console.log('settingsAPI available:', typeof window.settingsAPI);
    loadSettings();
    updateCacheSize();
});

// Listen for settings updates
if (window.settingsAPI && window.settingsAPI.onSettingsUpdate) {
    window.settingsAPI.onSettingsUpdate((settings) => {
        console.log('Settings updated:', settings);
        updateUIFromSettings(settings);
    });
} else {
    console.error('settingsAPI.onSettingsUpdate not available');
}

function loadSettings() {
    console.log('Loading settings...');
    if (window.settingsAPI && window.settingsAPI.getSettings) {
        window.settingsAPI.getSettings().then(settings => {
            console.log('Settings loaded:', settings);
            updateUIFromSettings(settings);
        }).catch(error => {
            console.error('Error loading settings:', error);
        });
    } else {
        console.error('settingsAPI.getSettings not available');
    }
}

function updateUIFromSettings(settings) {
    // Update form controls with current settings
    document.getElementById('auto-start').checked = settings.autoStart || false;
    document.getElementById('show-notifications').checked = settings.showNotifications !== false;
    document.getElementById('polling-interval').value = settings.pollingInterval || 500;
    document.getElementById('history-limit').value = settings.historyLimit || 100;
    document.getElementById('auto-cleanup-days').value = settings.autoCleanupDays || 30;
    document.getElementById('overlay-position').value = settings.overlayPosition || 'top-left';
    document.getElementById('overlay-opacity').value = settings.overlayOpacity || 0.7;
    document.getElementById('theme').value = settings.theme || 'light';
    
    // Update opacity display
    const opacityPercent = Math.round((settings.overlayOpacity || 0.7) * 100);
    document.getElementById('opacity-value').textContent = `${opacityPercent}%`;
}

function updateCacheSize() {
    window.settingsAPI.getCacheSize().then(size => {
        document.getElementById('cache-size').textContent = formatBytes(size);
    });
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
