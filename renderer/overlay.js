const dragIcon = document.getElementById('drag-icon');

let isDragging = false;
let startPos = { x: 0, y: 0 };

console.log('Overlay script loaded');
console.log('dragIcon found:', dragIcon);
console.log('overlayAPI available:', typeof window.overlayAPI);

dragIcon.addEventListener('mousedown', (e) => {
    console.log('mousedown event');
    isDragging = false;
    startPos = { x: e.screenX, y: e.screenY };
});

dragIcon.addEventListener('mousemove', (e) => {
    // Nếu chuột di chuyển một khoảng cách nhỏ, coi như đang kéo
    if (Math.abs(e.screenX - startPos.x) > 5 || Math.abs(e.screenY - startPos.y) > 5) {
        console.log('Dragging detected');
        isDragging = true;
    }
});

// Gửi yêu cầu hiển thị Quick Access khi nhấp vào icon
dragIcon.addEventListener('mouseup', () => {
    console.log('mouseup event triggered, isDragging:', isDragging);
    if (!isDragging) {
        console.log('Calling toggleMainWindow');
        if (window.overlayAPI && window.overlayAPI.toggleMainWindow) {
            window.overlayAPI.toggleMainWindow();
            console.log('toggleMainWindow called successfully');
        } else {
            console.error('overlayAPI not available');
        }
    }
});

// Simple click fallback
dragIcon.addEventListener('click', (e) => {
    console.log('Click event triggered');
    e.preventDefault();
    if (window.overlayAPI && window.overlayAPI.toggleMainWindow) {
        window.overlayAPI.toggleMainWindow();
        console.log('Click: toggleMainWindow called');
    }
});

// Lắng nghe cập nhật opacity từ main process
if (window.overlayAPI && window.overlayAPI.onUpdateOpacity) {
    window.overlayAPI.onUpdateOpacity((opacity) => {
        console.log('Updating opacity to:', opacity);
        dragIcon.style.opacity = opacity;
    });
} else {
    console.error('onUpdateOpacity not available');
}
