import { app, BrowserWindow, globalShortcut, ipcMain, Tray, Menu } from 'electron';
import path from 'path';
import { startMonitoring, getHistory, pasteItem, togglePinItem } from './clipboardWatcher.js';
import { fileURLToPath } from 'url';
import activeWin from 'active-win';
// Tạm thời tắt autoFill để test
// import { autoFillValue, getCurrentInputType, isValueCompatibleWithInput } from './autoFill.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let quickAccessWindow; // Cửa sổ truy cập nhanh (clipboard history)
let settingsWindow; // Cửa sổ cài đặt
let overlayWindow; // Cửa sổ cho icon overlay
let tray;
const HOTKEY = 'Ctrl+Shift+V';
const AUTOFILL_HOTKEY = 'Ctrl+Shift+Space';

// Ánh xạ ứng dụng đến loại nội dung ưu tiên (dùng cho gợi ý ngữ cảnh)
const APP_CONTEXT_MAP = {
  // Trình duyệt web
  'chrome': 'url',
  'firefox': 'url',
  'safari': 'url',
  'msedge': 'url',
  
  // IDE/Editor
  'code': 'code', // VS Code
  'xcode': 'code',
  'sublime': 'code',
  'atom': 'code',
  
  // Ứng dụng thiết kế
  'figma': 'color',
  'photoshop': 'color',
  'adobe': 'color',
  
  // Ứng dụng bản đồ
  'google maps': 'address',
  'maps': 'address',
  
  // Ứng dụng email
  'outlook': 'email',
  'thunderbird': 'email',
  'mail': 'email'
};

function createQuickAccessWindow() {
  quickAccessWindow = new BrowserWindow({
    width: 450,
    height: 600,
    show: false,
    frame: false, // Cửa sổ không khung
    resizable: false,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, '../preloadQuickAccess.js'),
      contextIsolation: true, // Quan trọng cho bảo mật
      nodeIntegration: false
    }
  });

  quickAccessWindow.loadFile(path.join(__dirname, '../renderer/quickAccess.html'));

  // Thu gọn về icon khi cửa sổ mất focus
  quickAccessWindow.on('blur', () => {
    hideQuickAccessWindow();
  });
}

function createSettingsWindow() {
  settingsWindow = new BrowserWindow({
    width: 800,
    height: 600,
    show: false,
    frame: true, // Thay đổi thành true để có nút close mặc định
    resizable: true,
    skipTaskbar: false,
    webPreferences: {
      preload: path.join(__dirname, '../preloadSettings.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  settingsWindow.loadFile(path.join(__dirname, '../renderer/settings.html'));

  settingsWindow.on('closed', () => {
    console.log('Settings window closed');
    settingsWindow = null;
  });
}

function createOverlayWindow() {
  overlayWindow = new BrowserWindow({
    width: 60,
    height: 60,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, '../preloadOverlay.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  overlayWindow.loadFile(path.join(__dirname, '../renderer/overlay.html'));
  overlayWindow.setAlwaysOnTop(true, 'screen-saver');
  
  // Xử lý khi overlay được click
  overlayWindow.on('click', () => {
    console.log('Overlay window clicked');
    showQuickAccessWindow();
  });
}

function createTray() {
    // Đảm bảo bạn có file icon.png trong src/assets/
    const iconPath = path.join(__dirname, '../assets/icon.png');
    tray = new Tray(iconPath);
    const contextMenu = Menu.buildFromTemplate([
        { label: 'Quick Access', click: showQuickAccessWindow },
        { label: 'Cài đặt', click: showSettingsWindow },
        { type: 'separator' },
        { label: 'Thoát', click: () => app.quit() }
    ]);
    tray.setToolTip('ContextClip');
    tray.setContextMenu(contextMenu);
}

async function getCurrentAppContext() {
  try {
    const sourceInfo = await activeWin();
    if (!sourceInfo) return 'general';
    
    const sourceAppName = sourceInfo.owner.name.toLowerCase();
    
    // Xác định ngữ cảnh ứng dụng
    for (const [app, contentType] of Object.entries(APP_CONTEXT_MAP)) {
      if (sourceAppName.includes(app)) {
        return contentType;
      }
    }
    
    return 'general';
  } catch (error) {
    console.error("Error getting active window:", error);
    return 'general';
  }
}

async function showQuickAccessWindow() {
  console.log('showQuickAccessWindow() called');
  
  if (!overlayWindow) {
      console.error('overlayWindow is not initialized');
      return;
  }
  
  const [overlayX, overlayY] = overlayWindow.getPosition();
  console.log('Overlay position:', overlayX, overlayY);
  quickAccessWindow.setPosition(overlayX, overlayY, false);
  overlayWindow.hide();

  const context = await getCurrentAppContext();
  console.log('Current app context:', context);
  
  const allHistory = getHistory();  // Lấy data từ store
  console.log('All history items:', allHistory.length);
  console.log('Sending history data to renderer:', allHistory.length, 'items');
  console.log('Sample data being sent:', allHistory.slice(0, 2));
  
  quickAccessWindow.show();
  quickAccessWindow.focus();
  
  // GỬI DATA NGAY LẬP TỨC SAU SHOW (không dùng once)
  // Đợi một chút để renderer ready (preload đã setup listener)
  setTimeout(() => {
      if (quickAccessWindow && !quickAccessWindow.isDestroyed()) {
          quickAccessWindow.webContents.send('update-history', allHistory);
          console.log('Initial history data sent to renderer');
      }
  }, 100);  // Delay nhỏ để đảm bảo renderer mounted
}

function hideQuickAccessWindow() {
    if (!quickAccessWindow.isVisible()) {
        return;
    }
    const [quickAccessX, quickAccessY] = quickAccessWindow.getPosition();
    overlayWindow.setPosition(quickAccessX, quickAccessY, false);
    quickAccessWindow.hide();
    overlayWindow.show();
}

function showSettingsWindow() {
    console.log('showSettingsWindow called');
    if (settingsWindow === null) {
        console.log('Creating new settings window');
        createSettingsWindow();
    }
    console.log('Showing settings window');
    settingsWindow.show();
    settingsWindow.focus();
}

// Tạm thời tắt autoFill để test
async function autoFillBestMatch() {
  console.log('AutoFill temporarily disabled for testing');
}

app.whenReady().then(() => {
  console.log('App ready, creating windows...');
  
  createQuickAccessWindow();
  console.log('Quick access window created');
  
  createSettingsWindow();
  console.log('Settings window created');
  
  createOverlayWindow();
  console.log('Overlay window created');
  
  createTray();
  console.log('Tray created');

  // Bắt đầu dịch vụ theo dõi clipboard
  startMonitoring((newHistory) => {
    console.log('Clipboard updated, items:', newHistory.length);
    // In ra một vài items đầu tiên để debug
    if (newHistory.length > 0) {
        console.log('Sample items:', newHistory.slice(0, 3).map(item => ({
            id: item.id,
            content: item.content.substring(0, 50),
            sourceApp: item.sourceApp
        })));
    }
    
    // Nếu cửa sổ đang hiển thị, cập nhật theo thời gian thực
    if (quickAccessWindow && quickAccessWindow.isVisible()) {
        console.log('Updating quick access window with new history');
        // Gửi tất cả lịch sử thay vì lọc theo context
        quickAccessWindow.webContents.send('update-history', newHistory);
    }
  });

  // Đảm bảo rằng ứng dụng đã sẵn sàng trước khi đăng ký phím tắt
  setTimeout(() => {
    console.log('Registering hotkeys...');
    // Đăng ký phím tắt toàn cục
    const hotkeyRegistration = globalShortcut.register(HOTKEY, () => {
      console.log('Hotkey pressed');
      showQuickAccessWindow();
    });
    
    if (!hotkeyRegistration) {
      console.error('Failed to register hotkey');
    } else {
      console.log('Hotkey registered successfully');
    }
    
    // Đăng ký phím tắt cho tính năng tự động điền
    const autofillHotkeyRegistration = globalShortcut.register(AUTOFILL_HOTKEY, () => {
      console.log('Autofill hotkey pressed');
      autoFillBestMatch();
    });
    
    if (!autofillHotkeyRegistration) {
      console.error('Failed to register autofill hotkey');
    } else {
      console.log('Autofill hotkey registered successfully');
    }
    
    console.log('All systems ready!');
  }, 1000); // Chờ 1 giây để đảm bảo mọi thứ đã sẵn sàng
});

// Xử lý yêu cầu dán từ Renderer
ipcMain.on('request-paste', async (event, itemId) => {
    // Ẩn cửa sổ ngay lập tức để người dùng thấy họ đang tương tác với cửa sổ nào
    if (quickAccessWindow && quickAccessWindow.isVisible()) {
        quickAccessWindow.hide();
        overlayWindow.show();
    }

    // Đợi quá trình dán hoàn tất
    await pasteItem(itemId);
});

// Xử lý yêu cầu hiển thị/ẩn cửa sổ chính từ overlay
ipcMain.on('toggle-main-window', () => {
    console.log('Received toggle-main-window IPC message');
    showQuickAccessWindow();
});

// Xử lý yêu cầu pin item
ipcMain.on('pin-item', (event, itemId) => {
    const result = togglePinItem(itemId);
    if (result) {
        // Cập nhật giao diện sau khi pin/unpin
        getCurrentAppContext().then(context => {
            if (quickAccessWindow && quickAccessWindow.isVisible()) {
                quickAccessWindow.webContents.send('update-history', getHistory(context));
            }
        });
    }
});

// Tạm thời tắt autoFill để test
ipcMain.on('request-autofill', async (event, itemId) => {
    console.log('AutoFill temporarily disabled for testing');
});

// IPC handlers cho Quick Access
ipcMain.on('clear-history', () => {
    // TODO: Implement clear history function
    console.log('Clear history requested');
});

ipcMain.on('open-settings', () => {
    showSettingsWindow();
});

ipcMain.on('hide-quick-access', () => {
    hideQuickAccessWindow();
});

// IPC handlers cho Settings
ipcMain.on('close-settings', () => {
    console.log('Received close-settings request');
    if (settingsWindow) {
        console.log('Hiding settings window');
        settingsWindow.hide();
    } else {
        console.error('Settings window not available');
    }
});

ipcMain.handle('get-settings', () => {
    // TODO: Return actual settings from store
    return {
        autoStart: false,
        showNotifications: true,
        pollingInterval: 500,
        historyLimit: 100,
        autoCleanupDays: 30,
        overlayPosition: 'top-left',
        overlayOpacity: 0.7,
        theme: 'light'
    };
});

ipcMain.handle('get-cache-size', () => {
    // TODO: Calculate actual cache size
    return 1024 * 1024; // 1MB placeholder
});

// Settings handlers
ipcMain.on('set-auto-start', (event, enabled) => {
    // TODO: Implement auto start setting
    console.log('Set auto start:', enabled);
});

ipcMain.on('set-show-notifications', (event, enabled) => {
    // TODO: Implement show notifications setting
    console.log('Set show notifications:', enabled);
});

ipcMain.on('update-overlay-opacity', (event, opacity) => {
    if (overlayWindow) {
        overlayWindow.webContents.send('update-opacity', opacity);
    }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
