const historyList = document.getElementById('history-list');
let currentHistory = [];
let selectedIndex = 0; // Dùng cho điều hướng bàn phím

// Hàm chuyển đổi màu HEX sang RGB
function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : null;
}

// Hàm chuyển đổi RGB sang HSL
function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;
    
    if (max === min) {
        h = s = 0; // achromatic
    } else {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        
        h /= 6;
    }
    
    return {
        h: Math.round(h * 360),
        s: Math.round(s * 100),
        l: Math.round(l * 100)
    };
}

// Hàm tạo phần tử hiển thị thông tin màu sắc
function createColorInfoElement(item) {
    const colorInfo = document.createElement('div');
    colorInfo.className = 'color-info';
    
    if (item.subtype === 'hex') {
        const rgb = hexToRgb(item.content);
        if (rgb) {
            const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
            
            colorInfo.innerHTML = `
                <div class="color-preview" style="background-color: ${item.content};"></div>
                <div class="color-values">
                    <div class="color-value">HEX: ${item.content}</div>
                    <div class="color-value">RGB: rgb(${rgb.r}, ${rgb.g}, ${rgb.b})</div>
                    <div class="color-value">HSL: hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)</div>
                </div>
            `;
        }
    } else if (item.subtype === 'rgb') {
        // Trích xuất giá trị RGB từ chuỗi
        const match = item.content.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (match) {
            const r = parseInt(match[1]);
            const g = parseInt(match[2]);
            const b = parseInt(match[3]);
            const hsl = rgbToHsl(r, g, b);
            const hex = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
            
            colorInfo.innerHTML = `
                <div class="color-preview" style="background-color: ${item.content};"></div>
                <div class="color-values">
                    <div class="color-value">HEX: ${hex}</div>
                    <div class="color-value">RGB: ${item.content}</div>
                    <div class="color-value">HSL: hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)</div>
                </div>
            `;
        }
    }
    
    return colorInfo;
}

// Hàm tạo phần tử hiển thị thông tin URL
function createUrlInfoElement(item) {
    const urlInfo = document.createElement('div');
    urlInfo.className = 'url-info';
    
    // Tạo nút rút gọn URL (giả lập)
    const shortenButton = document.createElement('button');
    shortenButton.className = 'action-button';
    shortenButton.textContent = 'Rút gọn URL';
    shortenButton.addEventListener('click', (e) => {
        e.stopPropagation();
        alert(`URL đã được rút gọn: ${item.content.substring(0, 30)}...`);
    });
    
    urlInfo.appendChild(shortenButton);
    return urlInfo;
}

// Hàm tạo phần tử hiển thị thông tin mã
function createCodeInfoElement(item) {
    const codeInfo = document.createElement('div');
    codeInfo.className = 'code-info';
    
    // Tạo nút định dạng lại mã (giả lập)
    const formatButton = document.createElement('button');
    formatButton.className = 'action-button';
    formatButton.textContent = 'Định dạng mã';
    formatButton.addEventListener('click', (e) => {
        e.stopPropagation();
        alert(`Mã đã được định dạng lại cho ngôn ngữ: ${item.subtype}`);
    });
    
    codeInfo.appendChild(formatButton);
    return codeInfo;
}

// Hàm tạo menu chuột phải
function createContextMenu(item) {
    const contextMenu = document.createElement('div');
    contextMenu.className = 'context-menu';
    
    // Nút pin/unpin
    const pinButton = document.createElement('button');
    pinButton.className = 'context-menu-item';
    pinButton.textContent = item.pinned ? 'Bỏ ghim' : 'Ghim lên đầu';
    pinButton.addEventListener('click', (e) => {
        e.stopPropagation();
        window.electronAPI.pinItem(item.id);
        // Ẩn menu ngữ cảnh
        contextMenu.remove();
    });
    
    contextMenu.appendChild(pinButton);
    
    // Nút tự động điền
    const autoFillButton = document.createElement('button');
    autoFillButton.className = 'context-menu-item';
    autoFillButton.textContent = 'Tự động điền';
    autoFillButton.addEventListener('click', (e) => {
        e.stopPropagation();
        window.electronAPI.requestAutoFill(item.id);
        // Ẩn menu ngữ cảnh
        contextMenu.remove();
    });
    
    contextMenu.appendChild(autoFillButton);
    
    // Xử lý click bên ngoài để ẩn menu
    document.addEventListener('click', (e) => {
        if (!contextMenu.contains(e.target)) {
            contextMenu.remove();
        }
    }, { once: true });
    
    return contextMenu;
}

function renderHistory(history) {
    currentHistory = history;
    historyList.innerHTML = '';
    // Đặt lại lựa chọn về đầu danh sách khi cập nhật
    if (selectedIndex >= history.length) {
        selectedIndex = 0;
    }

    if (history.length === 0) {
        historyList.innerHTML = '<li style="padding: 20px; text-align: center;">Lịch sử trống.</li>';
        return;
    }

    history.forEach((item, index) => {
        const li = document.createElement('li');
        li.className = 'clip-item';
        if (index === selectedIndex) li.classList.add('selected');

        // Hiển thị loại nội dung
        const typeBadge = document.createElement('div');
        typeBadge.className = 'type-badge';
        typeBadge.textContent = item.type;
        li.appendChild(typeBadge);

        // Hiển thị biểu tượng pin nếu mục đã được pin
        if (item.pinned) {
            const pinIcon = document.createElement('div');
            pinIcon.className = 'pin-icon';
            pinIcon.textContent = '📌';
            li.appendChild(pinIcon);
        }

        const preview = document.createElement('div');
        preview.className = 'content-preview';
        // Sử dụng textContent để đảm bảo an toàn (tránh XSS)
        preview.textContent = item.content.substring(0, 200);

        const meta = document.createElement('div');
        meta.className = 'metadata';
        meta.textContent = `Sao chép từ: ${item.sourceApp}`;

        li.appendChild(preview);
        li.appendChild(meta);

        // Thêm thông tin chi tiết tùy theo loại nội dung
        if (item.type === 'color') {
            const colorInfo = createColorInfoElement(item);
            li.appendChild(colorInfo);
        } else if (item.type === 'url') {
            const urlInfo = createUrlInfoElement(item);
            li.appendChild(urlInfo);
        } else if (item.type === 'code') {
            const codeInfo = createCodeInfoElement(item);
            li.appendChild(codeInfo);
        }

        // Xử lý click để dán
        li.addEventListener('click', () => {
            window.electronAPI.requestPaste(item.id);
        });

        // Xử lý chuột phải để hiển thị menu
        li.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            // Xóa menu ngữ cảnh cũ nếu có
            const existingMenu = document.querySelector('.context-menu');
            if (existingMenu) {
                existingMenu.remove();
            }
            
            // Tạo và hiển thị menu mới
            const contextMenu = createContextMenu(item);
            contextMenu.style.position = 'absolute';
            contextMenu.style.left = `${e.pageX}px`;
            contextMenu.style.top = `${e.pageY}px`;
            document.body.appendChild(contextMenu);
        });

        historyList.appendChild(li);
    });
    updateSelectionScroll();
}

// Lắng nghe cập nhật lịch sử từ Main process
window.electronAPI.onUpdateHistory((history) => {
    renderHistory(history);
});

// Điều hướng bàn phím
document.addEventListener('keydown', (e) => {
    if (currentHistory.length === 0) return;

    if (e.key === 'ArrowDown' && selectedIndex < currentHistory.length - 1) {
        selectedIndex++;
        updateSelectionVisuals();
    } else if (e.key === 'ArrowUp' && selectedIndex > 0) {
        selectedIndex--;
        updateSelectionVisuals();
    } else if (e.key === 'Enter') {
        window.electronAPI.requestPaste(currentHistory[selectedIndex].id);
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
        // Cuộn mục đã chọn vào tầm nhìn
        selectedItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}