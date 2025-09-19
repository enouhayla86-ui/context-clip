import { clipboard } from 'electron';
import activeWin from 'active-win';
import Store from 'electron-store';
import { classifyContent } from './contentClassifier.js';
import { autoFillValue } from './autoFill.js';

const store = new Store({ name: 'clipboardHistory' });
const HISTORY_LIMIT = 100;
const POLLING_INTERVAL = 500; // Kiểm tra mỗi 500ms

// TODO: Xử lý hình ảnh và RTF trong các giai đoạn sau

// Ánh xạ ứng dụng đến loại nội dung ưu tiên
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

async function checkForChanges(updateCallback) {
    const currentText = clipboard.readText();
    const history = getHistory(); // Lấy lịch sử mới nhất
    const latestEntry = history.length > 0 ? history[0].content : null;
    if (currentText && currentText !== latestEntry) {
        // Clipboard đã thay đổi!

        // 1. Phát hiện Ứng dụng Nguồn (Ngữ cảnh)
        let sourceInfo = null;
        let sourceAppName = 'Unknown';
        try {
            // Lấy thông tin cửa sổ đang hoạt động NGAY LẬP TỨC
            sourceInfo = await activeWin();
            sourceAppName = sourceInfo ? sourceInfo.owner.name.toLowerCase() : 'unknown';
        } catch (error) {
            console.error("Error getting active window:", error);
        }

        // 2. Phân loại nội dung
        const classification = classifyContent(currentText);

        // 3. Xác định ngữ cảnh ứng dụng
        let context = 'general';
        for (const [app, contentType] of Object.entries(APP_CONTEXT_MAP)) {
            if (sourceAppName.includes(app)) {
                context = contentType;
                break;
            }
        }

        // 4. Tạo mục lịch sử
        const entry = {
            id: Date.now().toString(),
            content: currentText,
            type: classification.type,
            subtype: classification.subtype,
            context: context, // Thêm thông tin ngữ cảnh
            timestamp: new Date().toISOString(),
            sourceApp: sourceInfo ? sourceInfo.owner.name : 'Unknown',
            pinned: false // Thêm thuộc tính pinned cho tính năng pin
        };
        // 5. Lưu trữ bền vững
        let updatedHistory = store.get('history', []);
        updatedHistory.unshift(entry);

        if (updatedHistory.length > HISTORY_LIMIT) {
            updatedHistory = updatedHistory.slice(0, HISTORY_LIMIT);
        }

        store.set('history', updatedHistory);
        // Không cần cập nhật previousText ở đây nữa

        // 6. Thông báo cập nhật
        if (updateCallback) {
            updateCallback(updatedHistory);
        }
    }
}

function getHistory(context = null) {
    const history = store.get('history', []);
    
    // Tách các mục đã pin và chưa pin
    const pinnedItems = history.filter(item => item.pinned);
    const unpinnedItems = history.filter(item => !item.pinned);
    
    // Sắp xếp các mục chưa pin theo ngữ cảnh nếu có
    let sortedUnpinnedItems = unpinnedItems;
    if (context) {
        const contextPriority = (item) => {
            // Ưu tiên các mục có cùng ngữ cảnh
            if (item.context === context) return 1;
            // Ưu tiên các mục có loại phù hợp với ngữ cảnh
            if (item.type === context) return 0.5;
            // Các mục khác
            return 0;
        };
        
        // Sắp xếp theo độ ưu tiên
        sortedUnpinnedItems = [...unpinnedItems].sort((a, b) => {
            return contextPriority(b) - contextPriority(a);
        });
    }
    
    // Kết hợp các mục đã pin ở đầu và các mục chưa pin đã sắp xếp
    return [...pinnedItems, ...sortedUnpinnedItems];
}

function startMonitoring(updateCallback) {
    // Không cần khởi tạo previousText ở đây nữa
    setInterval(() => checkForChanges(updateCallback), POLLING_INTERVAL);
}

async function pasteItem(itemId) {
    const history = getHistory();
    const item = history.find(i => i.id === itemId);
    if (item && item.type === 'text') {
        // Đặt nội dung trở lại clipboard hệ thống và tự động dán
        await autoFillValue(item.content);
    }
}

// Hàm để pin/unpin một mục
function togglePinItem(itemId) {
    const history = store.get('history', []);
    const itemIndex = history.findIndex(i => i.id === itemId);
    
    if (itemIndex !== -1) {
        // Đảo ngược trạng thái pinned
        history[itemIndex].pinned = !history[itemIndex].pinned;
        store.set('history', history);
        return true;
    }
    
    return false;
}

export { startMonitoring, getHistory, pasteItem, togglePinItem };