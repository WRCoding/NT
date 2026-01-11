// Background Service Worker
// 用于处理书签点击和页面链接，强制在新标签页打开

// 存储每个标签页导航前的 URL 和 index
const tabPreviousState = new Map();

// 检查域名是否在排除名单中
function isExcluded(url, excludeList) {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return excludeList.some(domain => {
      // 支持匹配主域名和子域名
      return hostname === domain || hostname.endsWith('.' + domain);
    });
  } catch (e) {
    return false;
  }
}

// 在当前标签页右侧打开新标签页的通用函数
async function openInNewTabNextToCurrent(url, currentTabId) {
  const currentTab = await chrome.tabs.get(currentTabId);
  await chrome.tabs.create({
    url: url,
    index: currentTab.index + 1,
    active: true
  });
}

// 监听来自 content.js 的消息
chrome.runtime.onMessage.addListener(async function(request, sender, sendResponse) {
  if (request.action === 'openInNewTab' && sender.tab) {
    // 检查设置
    const settings = await chrome.storage.sync.get({ pageLinksNewTab: true, excludeList: [] });
    if (settings.pageLinksNewTab && !isExcluded(request.url, settings.excludeList)) {
      openInNewTabNextToCurrent(request.url, sender.tab.id);
    }
  }
  if (request.action === 'checkPageLinksEnabled') {
    const settings = await chrome.storage.sync.get({ pageLinksNewTab: true });
    sendResponse({ enabled: settings.pageLinksNewTab });
    return true;
  }
});

// 监听导航开始，记录当前状态
chrome.webNavigation.onBeforeNavigate.addListener(async function(details) {
  // 只处理主框架
  if (details.frameId !== 0) return;

  try {
    const tab = await chrome.tabs.get(details.tabId);
    if (tab && tab.url) {
      tabPreviousState.set(details.tabId, {
        url: tab.url,
        index: tab.index
      });
    }
  } catch (e) {
    // 标签页可能已关闭
  }
});

// 监听导航提交，检测书签导航和地址栏输入
chrome.webNavigation.onCommitted.addListener(async function(details) {
  // 只处理主框架
  if (details.frameId !== 0) return;

  const targetUrl = details.url;
  const previousState = tabPreviousState.get(details.tabId);

  // 忽略扩展自身的页面
  if (targetUrl.startsWith('chrome-extension://')) return;

  // 检查是否是书签导航
  if (details.transitionType === 'auto_bookmark') {
    // 读取设置
    const settings = await chrome.storage.sync.get({ bookmarksNewTab: true, excludeList: [] });

    // 如果目标 URL 在排除名单中，不处理
    if (isExcluded(targetUrl, settings.excludeList)) return;

    if (settings.bookmarksNewTab) {
      console.log('检测到书签点击:', targetUrl);

      // 在当前标签页右侧打开书签链接
      await chrome.tabs.create({
        url: targetUrl,
        index: previousState ? previousState.index + 1 : undefined,
        active: true
      });

      // 恢复当前标签页到之前的 URL
      if (previousState && previousState.url && previousState.url !== 'chrome://newtab/') {
        chrome.tabs.update(details.tabId, { url: previousState.url });
      } else {
        chrome.tabs.goBack(details.tabId);
      }
    }
  }

  // 检查是否是地址栏输入
  if (details.transitionType === 'typed') {
    // 读取设置
    const settings = await chrome.storage.sync.get({ addressBarNewTab: false, excludeList: [] });

    // 如果目标 URL 在排除名单中，不处理
    if (isExcluded(targetUrl, settings.excludeList)) return;

    if (settings.addressBarNewTab) {
      console.log('检测到地址栏输入，在新标签页打开:', targetUrl);

      // 在当前标签页右侧打开新标签页
      await chrome.tabs.create({
        url: targetUrl,
        index: previousState ? previousState.index + 1 : undefined,
        active: true
      });

      // 恢复当前标签页到之前的 URL
      if (previousState && previousState.url && previousState.url !== 'chrome://newtab/') {
        chrome.tabs.update(details.tabId, { url: previousState.url });
      } else {
        chrome.tabs.goBack(details.tabId);
      }
    }
  }
});

// 标签页关闭时清理记录
chrome.tabs.onRemoved.addListener(function(tabId) {
  tabPreviousState.delete(tabId);
});

// 监听扩展安装事件
chrome.runtime.onInstalled.addListener(function(details) {
  if (details.reason === 'install') {
    console.log('New Tab Opener 插件已安装');
  }
});
