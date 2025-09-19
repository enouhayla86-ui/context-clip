/**
 * Content Classifier for ContextClip
 * Phân loại nội dung clipboard thành các loại: màu sắc, mã, URL, địa chỉ, văn bản
 */

// Các biểu thức chính quy để nhận dạng các loại nội dung khác nhau
const PATTERNS = {
  // Nhận dạng mã màu HEX (#FFFFFF hoặc #FFF)
  hexColor: /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/i,
  
  // Nhận dạng mã màu RGB (rgb(255, 0, 0) hoặc rgba(255, 0, 0, 0.5))
  rgbColor: /^rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(,\s*\d*\.?\d+\s*)?\)$/i,
  
  // Nhận dạng mã màu HSL (hsl(0, 100%, 50%) hoặc hsla(0, 100%, 50%, 0.5))
  hslColor: /^hsla?\(\s*\d+\s*,\s*\d+%\s*,\s*\d+%\s*(,\s*\d*\.?\d+\s*)?\)$/i,
  
  // Nhận dạng URL (http:// hoặc https://)
  url: /^https?:\/\/(?:[-\w.])+(?:\:[0-9]+)?(?:\/(?:[\w\/_.])*(?:\?(?:[\w&=%.])*)?(?:\#(?:[\w.])*)?)?$/i,
  
  // Nhận dạng địa chỉ IP
  ipAddress: /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,
  
  // Nhận dạng địa chỉ email
  email: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  
  // Nhận dạng hàm JavaScript
  jsFunction: /^\s*function\s+\w*\s*\([^)]*\)\s*\{[^}]*\}\s*$/,
  
  // Nhận dạng khai báo class JavaScript
  jsClass: /^\s*class\s+\w+\s*\{[^}]*\}\s*$/,
  
  // Nhận dạng địa chỉ (đơn giản)
  address: /^\s*\d+\s+[a-zA-Z\s]+,\s*[a-zA-Z\s]+,\s*[a-zA-Z\s]+$/i
};

/**
 * Phân tích xem nội dung có phải là mã màu HEX không
 * @param {string} content 
 * @returns {boolean}
 */
function isHexColor(content) {
  // Loại bỏ khoảng trắng và kiểm tra
  const cleanContent = content.trim();
  return PATTERNS.hexColor.test(cleanContent);
}

/**
 * Phân tích xem nội dung có phải là mã màu RGB không
 * @param {string} content 
 * @returns {boolean}
 */
function isRgbColor(content) {
  // Loại bỏ khoảng trắng và kiểm tra
  const cleanContent = content.trim();
  return PATTERNS.rgbColor.test(cleanContent);
}

/**
 * Phân tích xem nội dung có phải là mã màu HSL không
 * @param {string} content 
 * @returns {boolean}
 */
function isHslColor(content) {
  // Loại bỏ khoảng trắng và kiểm tra
  const cleanContent = content.trim();
  return PATTERNS.hslColor.test(cleanContent);
}

/**
 * Phân tích xem nội dung có phải là URL không
 * @param {string} content 
 * @returns {boolean}
 */
function isUrl(content) {
  // Loại bỏ khoảng trắng và kiểm tra
  const cleanContent = content.trim();
  // Kiểm tra URL thông thường
  if (PATTERNS.url.test(cleanContent)) {
    return true;
  }
  
  // Kiểm tra địa chỉ IP
  if (PATTERNS.ipAddress.test(cleanContent)) {
    return true;
  }
  
  // Kiểm tra các domain phổ biến không có http/https
  if (/^[a-zA-Z0-9][a-zA-Z0-9-]*[a-zA-Z0-9]*\.[a-zA-Z]{2,}(:[0-9]+)?(\/.*)?$/.test(cleanContent)) {
    return true;
  }
  
  return false;
}

/**
 * Phân tích xem nội dung có phải là địa chỉ email không
 * @param {string} content 
 * @returns {boolean}
 */
function isEmail(content) {
  const cleanContent = content.trim();
  return PATTERNS.email.test(cleanContent);
}

/**
 * Phân tích xem nội dung có phải là địa chỉ không
 * @param {string} content 
 * @returns {boolean}
 */
function isAddress(content) {
  const cleanContent = content.trim();
  // Kiểm tra mẫu địa chỉ đơn giản
  return PATTERNS.address.test(cleanContent);
}

/**
 * Phân tích xem nội dung có phải là hàm JavaScript không
 * @param {string} content 
 * @returns {boolean}
 */
function isJsFunction(content) {
  const cleanContent = content.trim();
  return PATTERNS.jsFunction.test(cleanContent);
}

/**
 * Phân tích xem nội dung có phải là class JavaScript không
 * @param {string} content 
 * @returns {boolean}
 */
function isJsClass(content) {
  const cleanContent = content.trim();
  return PATTERNS.jsClass.test(cleanContent);
}

/**
 * Phân tích xem nội dung có phải là mã không (JavaScript, Python, v.v.)
 * @param {string} content 
 * @returns {object} { isCode: boolean, language: string }
 */
function analyzeCode(content) {
  const cleanContent = content.trim();
  
  // Kiểm tra hàm hoặc class JavaScript
  if (isJsFunction(cleanContent) || isJsClass(cleanContent)) {
    return { isCode: true, language: 'javascript' };
  }
  
  // Kiểm tra các từ khóa đặc trưng của JavaScript
  if (cleanContent.includes('function') || cleanContent.includes('const') || cleanContent.includes('let') || cleanContent.includes('var')) {
    return { isCode: true, language: 'javascript' };
  }
  
  // Kiểm tra các từ khóa đặc trưng của Python
  if (cleanContent.includes('def ') || cleanContent.includes('import ') || cleanContent.includes('class ')) {
    return { isCode: true, language: 'python' };
  }
  
  // Kiểm tra các từ khóa đặc trưng của Java
  if (cleanContent.includes('public class') || cleanContent.includes('private void') || cleanContent.includes('System.out')) {
    return { isCode: true, language: 'java' };
  }
  
  // Kiểm tra các từ khóa đặc trưng của C++
  if (cleanContent.includes('#include') || cleanContent.includes('std::') || cleanContent.includes('cout <<')) {
    return { isCode: true, language: 'cpp' };
  }
  
  // Kiểm tra các từ khóa đặc trưng của C#
  if (cleanContent.includes('using System') || cleanContent.includes('public class') || cleanContent.includes('Console.WriteLine')) {
    return { isCode: true, language: 'csharp' };
  }
  
  // Kiểm tra các từ khóa đặc trưng của PHP
  if (cleanContent.includes('<?php') || cleanContent.includes('echo ') || cleanContent.includes('$')) {
    return { isCode: true, language: 'php' };
  }
  
  // Kiểm tra các từ khóa đặc trưng của Ruby
  if (cleanContent.includes('def ') || cleanContent.includes('puts ') || cleanContent.includes('require ')) {
    return { isCode: true, language: 'ruby' };
  }
  
  // Kiểm tra các từ khóa đặc trưng của Go
  if (cleanContent.includes('package main') || cleanContent.includes('func ') || cleanContent.includes('fmt.')) {
    return { isCode: true, language: 'go' };
  }
  
  // Kiểm tra các từ khóa đặc trưng của Rust
  if (cleanContent.includes('fn main') || cleanContent.includes('println!') || cleanContent.includes('use std')) {
    return { isCode: true, language: 'rust' };
  }
  
  return { isCode: false, language: null };
}

/**
 * Nhận dạng loại nội dung của một chuỗi
 * @param {string} content 
 * @returns {object} { type: string, subtype: string }
 */
function classifyContent(content) {
  // Kiểm tra màu sắc HEX
  if (isHexColor(content)) {
    return { type: 'color', subtype: 'hex' };
  }
  
  // Kiểm tra màu sắc RGB
  if (isRgbColor(content)) {
    return { type: 'color', subtype: 'rgb' };
  }
  
  // Kiểm tra màu sắc HSL
  if (isHslColor(content)) {
    return { type: 'color', subtype: 'hsl' };
  }
  
  // Kiểm tra URL
  if (isUrl(content)) {
    return { type: 'url', subtype: 'link' };
  }
  
  // Kiểm tra email
  if (isEmail(content)) {
    return { type: 'email', subtype: 'address' };
  }
  
  // Kiểm tra địa chỉ
  if (isAddress(content)) {
    return { type: 'address', subtype: 'location' };
  }
  
  // Kiểm tra mã
  const codeAnalysis = analyzeCode(content);
  if (codeAnalysis.isCode) {
    return { type: 'code', subtype: codeAnalysis.language };
  }
  
  // Mặc định là văn bản
  return { type: 'text', subtype: 'plain' };
}

export { classifyContent };