const historyList = document.getElementById('history-list');
const searchInput = document.getElementById('search-input');
const filterTabs = document.querySelectorAll('.filter-tab');
const itemCountElement = document.getElementById('item-count');
const clearHistoryBtn = document.getElementById('clear-history');
const openSettingsBtn = document.getElementById('open-settings');

let currentHistory = [];
let filteredHistory = [];
let selectedIndex = 0;
let currentFilter = 'all';
let searchQuery = '';

console.log('QuickAccess script loaded');
console.log('quickAccessAPI available:', typeof window.quickAccessAPI);
console.log('quickAccessAPI object:', window.quickAccessAPI);

// Test nếu DOM đã sẵn sàng
console.log('DOM elements:', {
    historyList: !!document.getElementById('history-list'),
    searchInput: !!document.getElementById('search-input'),
    filterTabs: document.querySelectorAll('.filter-tab').length
});

// Lắng nghe cập nhật lịch sử từ Main process
if (window.quickAccessAPI && window.quickAccessAPI.onUpdateHistory) {
    console.log('Setting up history update listener...');
    window.quickAccessAPI.onUpdateHistory((history) => {
        console.log('*** RECEIVED HISTORY UPDATE ***');
        console.log('History length:', history.length);
        console.log('History sample:', history.slice(0, 2));
        console.log('currentHistory before update:', currentHistory.length);
        
        currentHistory = history;
        console.log('currentHistory after update:', currentHistory.length);
        
        applyFiltersAndRender();
        console.log('applyFiltersAndRender called');
    });
    console.log('History update listener set up successfully');
} else {
    console.error('quickAccessAPI.onUpdateHistory not available');
    console.error('Available quickAccessAPI methods:', window.quickAccessAPI ? Object.keys(window.quickAccessAPI) : 'undefined');
}

// Xử lý tìm kiếm
searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.toLowerCase();
    applyFiltersAndRender();
});

// Xử lý filter tabs
filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        filterTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        currentFilter = tab.dataset.type;
        applyFiltersAndRender();
    });
});

// Xử lý nút xóa lịch sử
clearHistoryBtn.addEventListener('click', () => {
    if (confirm('Bạn có chắc chắn muốn xóa toàn bộ lịch sử?')) {
        window.quickAccessAPI.clearHistory();
    }
});

// Xử lý nút mở cài đặt
openSettingsBtn.addEventListener('click', () => {
    console.log('Open settings button clicked');
    if (window.quickAccessAPI && window.quickAccessAPI.openSettings) {
        window.quickAccessAPI.openSettings();
    } else {
        console.error('quickAccessAPI.openSettings not available');
    }
});

// Áp dụng bộ lọc và tìm kiếm
function applyFiltersAndRender() {
    console.log('*** APPLY FILTERS AND RENDER ***');
    console.log('currentHistory.length:', currentHistory.length);
    console.log('currentFilter:', currentFilter);
    console.log('searchQuery:', searchQuery);
    
    filteredHistory = currentHistory.filter(item => {
        // Lọc theo loại
        let typeMatch = true;
        if (currentFilter !== 'all') {
            switch (currentFilter) {
                case 'pinned':
                    typeMatch = item.pinned === true;
                    break;
                case 'text':
                    typeMatch = item.type === 'text' && !isUrl(item.content) && !isEmail(item.content);
                    break;
                case 'url':
                    typeMatch = isUrl(item.content);
                    break;
                case 'email':
                    typeMatch = isEmail(item.content);
                    break;
            }
        }

        // Lọc theo tìm kiếm
        const searchMatch = searchQuery === '' || 
            item.content.toLowerCase().includes(searchQuery) ||
            item.sourceApp.toLowerCase().includes(searchQuery);

        return typeMatch && searchMatch;
    });
    
    console.log('filteredHistory.length after filtering:', filteredHistory.length);

    // Reset selection
    selectedIndex = 0;
    console.log('Calling renderHistory...');
    renderHistory();
    console.log('Calling updateStats...');
    updateStats();
    console.log('*** APPLY FILTERS AND RENDER COMPLETED ***');
}

function renderHistory() {
    console.log('renderHistory called with filteredHistory length:', filteredHistory.length);
    console.log('currentHistory length:', currentHistory.length);
    
    historyList.innerHTML = '';

    if (filteredHistory.length === 0) {
        if (currentHistory.length === 0) {
            historyList.innerHTML = '<li style="padding: 20px; text-align: center; color: #666;">Lịch sử trống. Hãy sao chép một số nội dung để bắt đầu!</li>';
        } else {
            historyList.innerHTML = '<li style="padding: 20px; text-align: center; color: #666;">Không tìm thấy mục nào phù hợp với bộ lọc.</li>';
        }
        return;
    }

    filteredHistory.forEach((item, index) => {
        const li = document.createElement('li');
        li.className = 'clip-item';
        if (index === selectedIndex) li.classList.add('selected');
        if (item.pinned) li.classList.add('pinned');

        const preview = document.createElement('div');
        preview.className = 'content-preview';
        preview.textContent = item.content.substring(0, 200);

        const metadata = document.createElement('div');
        metadata.className = 'metadata';

        const sourceInfo = document.createElement('div');
        sourceInfo.className = 'source-app';
        
        const contentType = detectContentType(item.content);
        const typeSpan = document.createElement('span');
        typeSpan.className = `content-type ${contentType}`;
        typeSpan.textContent = getContentTypeLabel(contentType);
        
        const appName = document.createElement('span');
        appName.textContent = item.sourceApp;
        
        sourceInfo.appendChild(typeSpan);
        sourceInfo.appendChild(appName);

        const timestamp = document.createElement('div');
        timestamp.className = 'timestamp';
        timestamp.textContent = formatTimestamp(item.timestamp);

        metadata.appendChild(sourceInfo);
        metadata.appendChild(timestamp);

        // Actions
        const actions = document.createElement('div');
        actions.className = 'item-actions';

        const pinBtn = document.createElement('button');
        pinBtn.className = 'item-action-btn';
        pinBtn.innerHTML = item.pinned ? '📌' : '📍';
        pinBtn.title = item.pinned ? 'Bỏ ghim' : 'Ghim';
        pinBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            window.quickAccessAPI.pinItem(item.id);
        });

        const copyBtn = document.createElement('button');
        copyBtn.className = 'item-action-btn';
        copyBtn.innerHTML = '📋';
        copyBtn.title = 'Sao chép';
        copyBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            window.quickAccessAPI.requestPaste(item.id);
        });

        actions.appendChild(pinBtn);
        actions.appendChild(copyBtn);

        li.appendChild(preview);
        li.appendChild(metadata);
        li.appendChild(actions);

        li.addEventListener('click', () => {
            window.quickAccessAPI.requestPaste(item.id);
        });

        historyList.appendChild(li);
    });

    updateSelectionScroll();
}

// Điều hướng bàn phím
document.addEventListener('keydown', (e) => {
    if (filteredHistory.length === 0) return;

    if (e.key === 'ArrowDown' && selectedIndex < filteredHistory.length - 1) {
        selectedIndex++;
        updateSelectionVisuals();
        e.preventDefault();
    } else if (e.key === 'ArrowUp' && selectedIndex > 0) {
        selectedIndex--;
        updateSelectionVisuals();
        e.preventDefault();
    } else if (e.key === 'Enter') {
        window.quickAccessAPI.requestPaste(filteredHistory[selectedIndex].id);
        e.preventDefault();
    } else if (e.key === 'Escape') {
        window.quickAccessAPI.hideWindow();
        e.preventDefault();
    }
});

function updateSelectionVisuals() {
    const items = document.querySelectorAll('.clip-item');
    items.forEach((item, index) => {
        if (index === selectedIndex) {
            item.classList.add('selected');
        } else {
            item.classList.remove('selected');
        }
    });
    updateSelectionScroll();
}

function updateSelectionScroll() {
    const selectedItem = document.querySelector('.clip-item.selected');
    if (selectedItem) {
        selectedItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

function updateStats() {
    const count = filteredHistory.length;
    itemCountElement.textContent = `${count} mục`;
}

// Utility functions
function detectContentType(content) {
    if (isUrl(content)) return 'url';
    if (isEmail(content)) return 'email';
    if (isPhoneNumber(content)) return 'phone';
    return 'text';
}

function isUrl(text) {
    try {
        new URL(text);
        return text.startsWith('http://') || text.startsWith('https://');
    } catch {
        return false;
    }
}

function isEmail(text) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());
}

function isPhoneNumber(text) {
    return /^[\+]?[0-9\-\s\(\)]{10,}$/.test(text.trim());
}

function getContentTypeLabel(type) {
    switch (type) {
        case 'url': return 'URL';
        case 'email': return 'Email';
        case 'phone': return 'SĐT';
        default: return 'Text';
    }
}

function formatTimestamp(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'Vừa xong';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}p`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
    return date.toLocaleDateString('vi-VN');
}
