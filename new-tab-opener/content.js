// 缓存设置状态
let pageLinksEnabled = true;
let excludeList = [];

// 检查域名是否在排除名单中
function isExcluded(url) {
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

// 加载设置
chrome.storage.sync.get({ pageLinksNewTab: true, excludeList: [] }, function(result) {
  pageLinksEnabled = result.pageLinksNewTab;
  excludeList = result.excludeList || [];
});

// 监听设置变化
chrome.storage.onChanged.addListener(function(changes) {
  if (changes.pageLinksNewTab) {
    pageLinksEnabled = changes.pageLinksNewTab.newValue;
  }
  if (changes.excludeList) {
    excludeList = changes.excludeList.newValue || [];
  }
});

// 拦截所有链接点击，强制在新标签页打开
document.addEventListener('click', function(e) {
  // 如果功能已关闭，不处理
  if (!pageLinksEnabled) return;

  // 如果当前页面在排除名单中，不处理
  if (isExcluded(window.location.href)) return;

  // 查找被点击的元素或其父元素中的 <a> 标签
  let target = e.target;
  while (target && target.tagName !== 'A') {
    target = target.parentElement;
  }

  // 如果找到了链接元素
  if (target && target.tagName === 'A' && target.href) {
    // 忽略 javascript: 链接和锚点链接
    if (target.href.startsWith('javascript:') ||
        target.href.startsWith('#') ||
        target.href === window.location.href + '#') {
      return;
    }

    // 如果目标链接在排除名单中，不处理
    if (isExcluded(target.href)) return;

    // 如果已经设置为新标签页打开，不处理
    if (target.target === '_blank') {
      return;
    }

    // 阻止默认行为
    e.preventDefault();
    e.stopPropagation();

    // 发送消息给 background.js，在当前标签页右侧打开新标签页
    chrome.runtime.sendMessage({
      action: 'openInNewTab',
      url: target.href
    });
  }
}, true); // 使用捕获阶段，确保优先处理
