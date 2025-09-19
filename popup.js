'use strict';

// DOM 元素
const elements = {
  status: null,
  enableCurlBtn: null,
  enablePreflightBtn: null
};

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  console.log('[Popup] 开始初始化');
  
  // 获取 DOM 元素
  elements.status = document.getElementById('status');
  elements.enableCurlBtn = document.getElementById('enable-curl-btn');
  elements.enablePreflightBtn = document.getElementById('enable-preflight-btn');

  console.log('[Popup] DOM 元素获取完成');

  // 强制设置允许所有域名（后台处理）
  chrome.storage.local.set({ allowedDomains: ['*'] }, () => {
    console.log('[Popup] 已设置允许所有域名');
    showStatus('扩展已启用，支持所有域名跨域请求', 'success');
  });
  
  // 初始化
  initialize().then(() => {
    console.log('[Popup] 初始化完成');
    
    // 为按钮添加事件监听器
    if (elements.enableCurlBtn) {
      elements.enableCurlBtn.addEventListener('click', handleEnableCurl);
      console.log('[Popup] 已为 enable-curl-btn 添加事件监听器');
    } else {
      console.error('[Popup] 无法找到 enable-curl-btn 元素，无法添加事件监听器');
    }
    
    if (elements.enablePreflightBtn) {
      elements.enablePreflightBtn.addEventListener('click', handleEnablePreflight);
      console.log('[Popup] 已为 enable-preflight-btn 添加事件监听器');
    } else {
      console.error('[Popup] 无法找到 enable-preflight-btn 元素，无法添加事件监听器');
    }
  }).catch(error => {
    console.error('[Popup] 初始化失败:', error);
  });
});

// 显示状态信息
function showStatus(message, type = 'info', duration = 3000) {
  console.log('[Popup] 显示状态:', { message, type });
  
  elements.status.textContent = message;
  elements.status.className = `status ${type}`;
  
  // 自动隐藏
  setTimeout(() => {
    elements.status.style.display = 'none';
  }, duration);
}

// HTML 转义
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// 加载 cURL 弹窗设置状态
function loadCurlDisplaySettings() {
  try {
    chrome.runtime.sendMessage({
      action: 'getCurlDisplayDisabled'
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.error('[Popup] 获取 cURL 显示状态失败:', chrome.runtime.lastError);
        // 默认为未禁用状态（启用）
        updateCurlButtonState(false);
        return;
      }
      
      const isDisabled = response && response.disabled;
      console.log('[Popup] cURL 显示状态:', isDisabled ? '已禁用' : '已启用');
      updateCurlButtonState(isDisabled);
    });
  } catch (error) {
    console.error('[Popup] 发送消息失败:', error);
    // 默认为未禁用状态（启用）
    updateCurlButtonState(false);
  }
}

// 更新 cURL 按钮状态
function updateCurlButtonState(isDisabled) {
  if (isDisabled) {
    elements.enableCurlBtn.textContent = '启用弹窗';
    elements.enableCurlBtn.className = 'btn btn-success';
    elements.enableCurlBtn.disabled = false;
  } else {
    elements.enableCurlBtn.textContent = '已启用';
    elements.enableCurlBtn.className = 'btn btn-primary';
    elements.enableCurlBtn.disabled = true;
  }
}

// 处理启用 cURL 弹窗
function handleEnableCurl() {
  // 先更新 UI 状态，提供即时反馈
  elements.enableCurlBtn.disabled = true;
  elements.enableCurlBtn.textContent = '启用中...';
  
  try {
    chrome.runtime.sendMessage({
      action: 'setCurlDisplayDisabled',
      disabled: false
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.error('[Popup] 启用 cURL 显示失败:', chrome.runtime.lastError);
        showStatus('启用失败，请重试', 'error');
        // 恢复按钮状态
        updateCurlButtonState(true);
        return;
      }
      
      if (response && response.success) {
        console.log('[Popup] cURL 显示已启用');
        updateCurlButtonState(false);
        showStatus('cURL 弹窗已启用', 'success');
      } else {
        console.warn('[Popup] 未收到成功响应:', response);
        showStatus('启用可能失败，请检查扩展状态', 'error');
        // 恢复按钮状态
        updateCurlButtonState(true);
      }
    });
  } catch (error) {
    console.error('[Popup] 发送消息失败:', error);
    showStatus('发送消息失败，请重试', 'error');
    // 恢复按钮状态
    updateCurlButtonState(true);
  }
}

// 加载 OPTIONS 请求处理设置
async function loadPreflightHandlingSettings() {
  console.log('[Popup] 开始加载 OPTIONS 请求处理设置');
  try {
    const response = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ action: 'getPreflightHandlingDisabled' }, (response) => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else {
          resolve(response);
        }
      });
    });
    
    console.log('[Popup] 收到 OPTIONS 请求处理设置响应:', response);
    
    if (response && typeof response.disabled !== 'undefined') {
      // 注意：存储中 disabled=true 表示禁用，按钮状态应为 false（关闭）
      // 存储中 disabled=false 表示启用，按钮状态应为 true（开启）
      const isEnabled = !response.disabled;
      console.log('[Popup] 更新 OPTIONS 请求处理按钮状态:', { 
        storedDisabled: response.disabled, 
        buttonEnabled: isEnabled 
      });
      updatePreflightButtonState(isEnabled);
    } else {
      console.warn('[Popup] 未收到有效的 OPTIONS 请求处理设置，使用默认值 true');
      updatePreflightButtonState(true); // 默认启用
    }
  } catch (error) {
    console.error('[Popup] 加载 OPTIONS 请求处理设置失败:', error);
    // 出错时默认启用功能
    updatePreflightButtonState(true);
  }
}

// 更新 OPTIONS 请求处理按钮状态
function updatePreflightButtonState(isEnabled) {
  console.log('[Popup] 更新 OPTIONS 请求处理按钮状态:', isEnabled);
  if (elements.enablePreflightBtn) {
    // 根据按钮是否启用设置相应的文本和样式
    if (isEnabled) {
      elements.enablePreflightBtn.textContent = '已启用';
      elements.enablePreflightBtn.className = 'btn btn-primary';
      elements.enablePreflightBtn.disabled = true;
    } else {
      elements.enablePreflightBtn.textContent = '启用处理';
      elements.enablePreflightBtn.className = 'btn btn-success';
      elements.enablePreflightBtn.disabled = false;
    }
    elements.enablePreflightBtn.setAttribute('aria-checked', isEnabled.toString());
  } else {
    console.error('[Popup] 无法找到 enable-preflight-btn 元素');
  }
}

// 处理 OPTIONS 请求处理启用操作
function handleEnablePreflight() {
  console.log('[Popup] 处理 OPTIONS 请求处理启用操作');
  if (!elements.enablePreflightBtn) {
    console.error('[Popup] 无法找到 enable-preflight-btn 元素');
    return;
  }
  
  // 获取当前按钮状态（true表示已启用，false表示未启用）
  const isCurrentlyEnabled = elements.enablePreflightBtn.disabled === false && 
                            elements.enablePreflightBtn.textContent === '已启用';
  // 切换状态：如果当前已启用则禁用，如果当前未启用则启用
  const shouldBeEnabled = !isCurrentlyEnabled;
  // disabled为true表示禁用，false表示启用
  const disabled = !shouldBeEnabled;
  
  console.log('[Popup] 发送 OPTIONS 请求处理设置更新:', { 
    currentEnabled: isCurrentlyEnabled,
    shouldBeEnabled: shouldBeEnabled,
    shouldBeDisabled: disabled 
  });
  
  // 先更新 UI 状态，提供即时反馈
  if (shouldBeEnabled) {
    elements.enablePreflightBtn.disabled = true;
    elements.enablePreflightBtn.textContent = '启用中...';
  } else {
    elements.enablePreflightBtn.disabled = true;
    elements.enablePreflightBtn.textContent = '禁用中...';
  }
  
  chrome.runtime.sendMessage({ 
    action: 'setPreflightHandlingDisabled', 
    disabled: disabled 
  }, (response) => {
    if (chrome.runtime.lastError) {
      console.error('[Popup] 更新 OPTIONS 请求处理设置失败:', chrome.runtime.lastError);
      showStatus('设置更新失败，请重试', 'error');
      // 恢复按钮状态
      updatePreflightButtonState(isCurrentlyEnabled);
      return;
    }
    
    console.log('[Popup] OPTIONS 请求处理设置更新响应:', response);
    if (response && response.success) {
      console.log('[Popup] OPTIONS 请求处理设置更新成功');
      updatePreflightButtonState(shouldBeEnabled);
      showStatus(shouldBeEnabled ? 'OPTIONS 请求处理已启用' : 'OPTIONS 请求处理已禁用', 'success');
    } else {
      console.error('[Popup] OPTIONS 请求处理设置更新失败:', response ? response.error : '未知错误');
      showStatus('设置更新失败，请重试', 'error');
      // 恢复按钮状态
      updatePreflightButtonState(isCurrentlyEnabled);
    }
  });
}

// 初始化函数
async function initialize() {
  console.log('[Popup] 开始初始化');
  try {
    // 并行加载所有设置
    await Promise.all([
      loadCurlDisplaySettings(),
      loadPreflightHandlingSettings() // 加载新的 OPTIONS 请求处理设置
    ]);
    
    console.log('[Popup] 所有设置加载完成');
  } catch (error) {
    console.error('[Popup] 初始化过程中出现错误:', error);
  }
}