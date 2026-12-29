# Cookie Inspector V2.4.0

## 项目介绍

Cookie Inspector 是一个基于 Chrome Manifest V3 的本地浏览器扩展，用于查看当前浏览器中已登录的抖音、小红书、快手站点 Cookie，方便开发、调试与本地学习使用。

扩展的全部读取与展示过程都在本地浏览器中完成，不包含服务器、埋点或任何数据上传逻辑。

## 功能特性

- **小红书 Cookie 实时读取**：每次点击“获取小红书 Cookie”都会重新调用 `chrome.cookies.getAll({ domain })` 查询 Chrome Cookie 存储区，按域名逐个查询后使用 `Promise.all` 合并结果。
- **快手 Cookie 实时读取**：每次点击“获取快手 Cookie”都会重新调用 `chrome.cookies.getAll({ domain })` 查询快手各域名，使用 `Promise.all` 合并结果，并按 Cookie 身份（名称 + 域名 + 路径）去重，避免输出重复键值。
- **不返回旧缓存**：小红书与快手均不从 `chrome.storage.local` 恢复历史结果，避免把缓存数据误认为当前 Cookie。
- **抖音真实请求 Cookie 捕获**：通过 `chrome.webRequest.onBeforeSendHeaders` 观察抖音实际发出的网络请求，从请求头中读取 Cookie，仅捕获包含 `odin_tt=` 的请求，捕获成功后自动停止监听。
- **会话级保存**：抖音捕获结果仅保存在 `chrome.storage.session`（当前浏览器会话），关闭浏览器后自动清除。
- **一键复制**：结果以标准 `name=value; name2=value2` 字符串格式显示，可直接复制。
- **平台自动识别**：打开扩展时根据当前活动标签页自动切换到抖音、小红书或快手的对应面板。

## 支持的平台

| 平台 | 获取方式 | 查询 / 监听范围 |
| --- | --- | --- |
| 小红书 | 实时查询 Chrome Cookie 存储区 | `.xiaohongshu.com`、`xiaohongshu.com`、`www.xiaohongshu.com`、`as.xiaohongshu.com`、`t2.xiaohongshu.com` |
| 快手 | 实时查询 Chrome Cookie 存储区 | `.kuaishou.com`、`kuaishou.com`、`www.kuaishou.com`、`live.kuaishou.com`、`cp.kuaishou.com`、`passport.kuaishou.com`、`id.kuaishou.com`、`m.kuaishou.com`、`v.kuaishou.com` |
| 抖音 | 监听实际网络请求的 Cookie 请求头 | `*://*.douyin.com/*`、`*://douyin.com/*`，筛选包含 `odin_tt=` 的请求 |

## 安装方法

1. 获取本仓库源码（`git clone` 或下载 ZIP 并解压）。
2. 打开 Chrome，在地址栏输入 `chrome://extensions` 并回车。
3. 打开右上角的“开发者模式”。
4. 点击“加载已解压的扩展程序”，选择包含 `manifest.json` 的项目目录。
5. 建议将扩展固定到工具栏，方便随时打开。

## 使用方法

### 小红书

1. 在 Chrome 中登录小红书网页版。
2. 点击工具栏中的 Cookie Inspector 图标打开扩展。
3. 选择“小红书”标签页，点击“获取小红书 Cookie”。
4. 扩展会实时查询并显示当前 Chrome 配置文件中的小红书 Cookie。
5. 点击“复制 Cookie 字符串”即可复制结果。

### 快手

1. 在 Chrome 中登录快手网页版（如 `www.kuaishou.com` 或 `live.kuaishou.com`）。
2. 点击工具栏中的 Cookie Inspector 图标打开扩展。
3. 选择“快手”标签页，点击“获取快手 Cookie”。
4. 扩展会实时查询并显示当前 Chrome 配置文件中的快手 Cookie。
5. 点击“复制 Cookie 字符串”即可复制结果。

### 抖音

1. 点击工具栏中的 Cookie Inspector 图标，切换到“抖音”标签页。
2. 点击“开始监听抖音请求”。
3. 切换到抖音页面，打开任意作品评论区以触发网络请求。
4. 扩展捕获到包含 `odin_tt=` 的 Cookie 请求头后会自动停止监听；重新打开扩展即可看到结果。
5. 点击“复制 Cookie 字符串”即可复制结果；如长时间未捕获，可点击“停止监听”后重试。

## 权限说明

| 权限 | 用途 |
| --- | --- |
| `cookies` | 读取当前浏览器中已登录的小红书、快手 Cookie |
| `webRequest` | 监听抖音网络请求，读取请求头中的 Cookie 字段 |
| `storage` | 使用 `chrome.storage.session` 保存当前会话的抖音监听状态与捕获结果 |
| `*://*.xiaohongshu.com/*` | 将小红书 Cookie 查询限定在小红书域名 |
| `*://*.kuaishou.com/*` | 将快手 Cookie 查询限定在快手域名 |
| `*://*.douyin.com/*` | 将抖音请求监听限定在抖音域名 |

扩展不申请书签、历史记录、下载、剪贴板等额外权限。

## 隐私与安全说明

- 所有 Cookie 读取与展示均在本地浏览器中完成，不会上传到任何服务器或第三方。
- 抖音捕获结果仅保存在 `chrome.storage.session` 当前会话中，关闭浏览器后自动清除；小红书和快手每次点击都会重新查询，不使用本地持久化旧 Cookie。
- 仓库源码中不包含任何真实 Cookie、账号、密码、登录凭据或浏览器用户配置文件。
- Cookie 属于登录凭据，请勿将获取到的内容分享给他人，也不要提交到公开仓库或截图外传。
- 请仅在自己的账号与设备上用于合法的开发调试用途。
- 本文档中的 Cookie 示例均为占位符（如 `name=value; name2=value2`），不是真实可用的认证凭据。

## V2.4.0 更新日志

- 新增快手平台支持：新增“快手”标签页与“获取快手 Cookie”按钮，使用 `ks.png` 作为平台图标，打开扩展时可根据当前标签页自动切换到快手面板。
- 复用现有“域名列表 + `chrome.cookies.getAll({ domain })` + `Promise.all` 合并”的实时查询流程，快手覆盖 `.kuaishou.com`、`kuaishou.com`、`www.kuaishou.com`、`live.kuaishou.com`、`cp.kuaishou.com`、`passport.kuaishou.com`、`id.kuaishou.com`、`m.kuaishou.com`、`v.kuaishou.com`，并按 Cookie 身份去重。
- Manifest 新增 `*://*.kuaishou.com/*` host permission，扩展名称、描述与版本号更新为 `2.4.0`。
- 保留 V2.3.0 的小红书实时读取逻辑与抖音 `webRequest` 请求 Cookie 捕获逻辑，不做改动。

## V2.3.0 更新日志

- 小红书 Cookie 改为实时读取：每次点击“获取小红书 Cookie”都重新调用 `chrome.cookies.getAll({ domain })`，覆盖 `.xiaohongshu.com`、`xiaohongshu.com`、`www.xiaohongshu.com`、`as.xiaohongshu.com`、`t2.xiaohongshu.com`，并使用 `Promise.all` 合并结果。
- 移除小红书从 `chrome.storage.local` 恢复旧 Cookie 的逻辑，不再展示历史缓存结果。
- 保留抖音 `webRequest.onBeforeSendHeaders` 实际请求 Cookie 捕获功能：仅在用户开始监听后生效，只捕获 Cookie 请求头中包含 `odin_tt=` 的请求，结果仅保存在 `chrome.storage.session`。
- Manifest 版本号更新为 `2.3.0`。

## 项目结构

```text
cookie-inspector/
├── manifest.json
├── background.js
├── popup.html
├── popup.js
├── popup.css
├── dy.png
├── xhs.png
├── ks.png
├── icon/
└── README.md
```