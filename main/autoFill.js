import { keyboard, Key } from '@nut-tree-fork/nut-js';
import activeWin from 'active-win';

// Cài đặt tốc độ gõ phím
keyboard.config = {
  autoDelayMs: 50
};

// Hàm tự động điền giá trị vào trường input hiện tại
async function autoFillValue(value) {
  try {
    // Dán giá trị vào clipboard trước
    const clipboard = await import('electron');
    clipboard.clipboard.writeText(value);
    
    // Mở rộng thời gian chờ để đảm bảo clipboard được cập nhật
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Thực hiện tổ hợp phím Ctrl+V để dán
    await keyboard.pressKey(Key.LeftControl);
    await keyboard.pressKey(Key.V);
    await keyboard.releaseKey(Key.V);
    await keyboard.releaseKey(Key.LeftControl);
    
    return true;
  } catch (error) {
    console.error('Error in autoFillValue:', error);
    return false;
  }
}

// Hàm xác định loại input dựa trên cửa sổ hiện tại
async function getCurrentInputType() {
  try {
    const windowInfo = await activeWin();
    if (!windowInfo) return null;
    
    const appName = windowInfo.owner.name.toLowerCase();
    const windowTitle = windowInfo.title.toLowerCase();
    
    // Xác định loại input dựa trên tên ứng dụng và tiêu đề cửa sổ
    if (appName.includes('chrome') || appName.includes('firefox') || appName.includes('edge')) {
      // Kiểm tra tiêu đề trang web để xác định loại input
      if (windowTitle.includes('email') || windowTitle.includes('login') || windowTitle.includes('sign')) {
        return 'email';
      } else if (windowTitle.includes('search')) {
        return 'search';
      }
    } else if (appName.includes('code') || appName.includes('sublime') || appName.includes('notepad')) {
      return 'code';
    } else if (appName.includes('figma') || appName.includes('photoshop')) {
      return 'color';
    }
    
    return 'general';
  } catch (error) {
    console.error('Error in getCurrentInputType:', error);
    return 'general';
  }
}

// Hàm kiểm tra xem giá trị có phù hợp với loại input hiện tại không
function isValueCompatibleWithInput(value, inputType) {
  // Xác định loại giá trị
  let valueType = 'text';
  
  // Kiểm tra email
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    valueType = 'email';
  }
  // Kiểm tra URL
  else if (/^https?:\/\/[^\s/$.?#].[^\s]*$/.test(value)) {
    valueType = 'url';
  }
  // Kiểm tra mã màu HEX
  else if (/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(value)) {
    valueType = 'color';
  }
  
  // Kiểm tra tính tương thích
  switch (inputType) {
    case 'email':
      return valueType === 'email';
    case 'color':
      return valueType === 'color';
    default:
      return true; // Cho phép tất cả các loại giá trị cho các trường input khác
  }
}

export { autoFillValue, getCurrentInputType, isValueCompatibleWithInput };