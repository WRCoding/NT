// 默认设置
const defaultSettings = {
  pageLinksNewTab: true,
  bookmarksNewTab: true,
  addressBarNewTab: false,
  excludeList: []
};

// 渲染排除名单
function renderExcludeList(list) {
  const container = document.getElementById('excludeList');
  if (!list || list.length === 0) {
    container.innerHTML = '<div class="empty-list">暂无排除网站</div>';
    return;
  }
  container.innerHTML = list.map((domain, index) => `
    <div class="exclude-item">
      <span title="${domain}">${domain}</span>
      <button class="remove-btn" data-index="${index}">&times;</button>
    </div>
  `).join('');

  // 绑定删除事件
  container.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const index = parseInt(this.dataset.index);
      removeExcludeItem(index);
    });
  });
}

// 删除排除项
function removeExcludeItem(index) {
  chrome.storage.sync.get({ excludeList: [] }, function(result) {
    const list = result.excludeList;
    list.splice(index, 1);
    chrome.storage.sync.set({ excludeList: list }, function() {
      renderExcludeList(list);
    });
  });
}

// 添加排除项
function addExcludeItem() {
  const input = document.getElementById('excludeInput');
  let domain = input.value.trim().toLowerCase();

  if (!domain) return;

  // 清理域名格式（移除协议和路径）
  domain = domain.replace(/^https?:\/\//, '').replace(/\/.*$/, '');

  chrome.storage.sync.get({ excludeList: [] }, function(result) {
    const list = result.excludeList;

    // 检查是否已存在
    if (list.includes(domain)) {
      input.value = '';
      return;
    }

    list.push(domain);
    chrome.storage.sync.set({ excludeList: list }, function() {
      renderExcludeList(list);
      input.value = '';
    });
  });
}

// 加载设置
chrome.storage.sync.get(defaultSettings, function(result) {
  document.getElementById('pageLinks').checked = result.pageLinksNewTab;
  document.getElementById('bookmarks').checked = result.bookmarksNewTab;
  document.getElementById('addressBar').checked = result.addressBarNewTab;
  renderExcludeList(result.excludeList);
});

// 保存页面链接设置
document.getElementById('pageLinks').addEventListener('change', function(e) {
  chrome.storage.sync.set({ pageLinksNewTab: e.target.checked });
});

// 保存书签栏设置
document.getElementById('bookmarks').addEventListener('change', function(e) {
  chrome.storage.sync.set({ bookmarksNewTab: e.target.checked });
});

// 保存地址栏设置
document.getElementById('addressBar').addEventListener('change', function(e) {
  chrome.storage.sync.set({ addressBarNewTab: e.target.checked });
});

// 添加排除项按钮
document.getElementById('addExclude').addEventListener('click', addExcludeItem);

// 回车添加
document.getElementById('excludeInput').addEventListener('keypress', function(e) {
  if (e.key === 'Enter') {
    addExcludeItem();
  }
});
