# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

New Tab Opener 是一个 Chrome 浏览器扩展（Manifest V3），用于强制链接在新标签页中打开。

## 开发命令

无需构建步骤，直接在 Chrome 中加载：
1. 访问 `chrome://extensions/`
2. 开启「开发者模式」
3. 点击「加载已解压的扩展程序」，选择 `new-tab-opener` 目录

修改代码后，在扩展页面点击刷新按钮重新加载。

## 架构

```
new-tab-opener/
├── manifest.json   # 扩展配置，定义权限和入口
├── background.js   # Service Worker，处理书签和地址栏导航
├── content.js      # 内容脚本，注入页面拦截链接点击
├── popup.html      # 设置弹窗 UI
└── popup.js        # 设置弹窗逻辑
```

### 核心流程

1. **页面链接**：`content.js` 拦截点击事件 → 发送消息给 `background.js` → 创建新标签页
2. **书签/地址栏**：`background.js` 监听 `webNavigation.onCommitted`，通过 `transitionType` 区分导航类型（`auto_bookmark` 或 `typed`）

### 设置存储

使用 `chrome.storage.sync` 存储三个开关：
- `pageLinksNewTab` - 页面链接（默认开）
- `bookmarksNewTab` - 书签栏（默认开）
- `addressBarNewTab` - 地址栏输入（默认关）

`content.js` 通过 `chrome.storage.onChanged` 实时响应设置变化。
