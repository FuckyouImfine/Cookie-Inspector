# Cookie Inspector

Cookie Inspector 是一个基于 Chrome Manifest V3 的本地浏览器扩展，用于查看当前 Chrome 浏览器中与抖音、小红书、快手相关的 Cookie。扩展通过工具栏弹窗提供统一界面，将查询或捕获结果整理为 `name=value; name2=value2` 形式的 Cookie 字符串并支持一键复制。

当前版本：**V2.4.0**　|　扩展类型：Chrome Extension（Manifest V3）　|　支持平台：抖音、小红书、快手

扩展的读取、处理与展示均在本地浏览器内完成，源码不包含向外部服务器传输数据的逻辑。

---

## 核心功能

- **三平台统一面板**：小红书、快手采用 Cookie 存储区实时查询，抖音采用实际网络请求 Cookie 捕获。
- **实时查询**：每次点击获取按钮都会重新调用 `chrome.cookies.getAll()`，不读取本地历史缓存。
- **请求捕获**：仅在监听开启后捕获 Cookie 请求头包含 `odin_tt=` 的抖音请求，捕获成功后自动停止监听。
- **平台自动识别**：打开弹窗时根据当前活动标签页域名自动切换平台面板。
- **结果展示与复制**：显示获取状态与 Cookie 条目数，支持复制完整 Cookie 字符串。
- **本地会话隔离**：抖音捕获结果仅保存在 `chrome.storage.session`；小红书与快手的结果不写入持久化存储。

---

## 支持平台与技术实现

| 平台 | 获取方式 | 数据来源 | 存储方式 | 特殊说明 |
| --- | --- | --- | --- | --- |
| 抖音 | `chrome.webRequest.onBeforeSendHeaders` 监听实际网络请求 | 请求头中的 `Cookie` 字段 | `chrome.storage.session`（仅当前浏览器会话） | 仅在用户开始监听后生效；仅匹配包含 `odin_tt=` 的 Cookie 请求头；捕获成功后自动停止监听 |
| 小红书 | `chrome.cookies.getAll()` 实时查询 | Chrome Cookie 存储区 | 不持久化存储，每次点击重新查询 | 5 个域名依次查询后按顺序合并，不额外去重 |
| 快手 | `chrome.cookies.getAll()` 实时查询 | Chrome Cookie 存储区 | 不持久化存储，每次点击重新查询 | 9 个域名依次查询后合并，按名称、域名、路径去重 |

### 查询域名与过滤范围

| 平台 | 匹配范围 |
| --- | --- |
| 小红书 | 依次以 `domain` 参数查询：`.xiaohongshu.com`、`xiaohongshu.com`、`www.xiaohongshu.com`、`as.xiaohongshu.com`、`t2.xiaohongshu.com` |
| 快手 | 依次以 `domain` 参数查询：`.kuaishou.com`、`kuaishou.com`、`www.kuaishou.com`、`live.kuaishou.com`、`cp.kuaishou.com`、`passport.kuaishou.com`、`id.kuaishou.com`、`m.kuaishou.com`、`v.kuaishou.com` |
| 抖音 | `webRequest` URL 过滤：`*://*.douyin.com/*`、`*://douyin.com/*` |

抖音监听回调使用正则 `/(^|;\s*)odin_tt=/` 判断 Cookie 请求头：`odin_tt=` 需位于字符串开头，或位于分号及可选空白之后。

---

## 工作原理

扩展由弹窗页面（`popup.html`、`popup.js`、`popup.css`）与后台 Service Worker（`background.js`）组成，两者通过 `chrome.runtime.sendMessage()` 与 `chrome.runtime.onMessage` 通信。Cookie 查询和网络请求监听由后台完成，弹窗负责界面交互、平台识别与结果展示。

### 平台自动识别

弹窗在 `DOMContentLoaded` 后调用 `chrome.tabs.query({ active: true, currentWindow: true })` 读取当前活动标签页地址，提取主机名并依次判断是否为 `douyin.com`、`xiaohongshu.com`、`kuaishou.com` 或其子域名，随后切换到对应平台。未匹配到上述域名或读取地址失败时，面板保持默认的「小红书」选中状态。用户手动切换平台时，弹窗会清空当前显示的结果、条目数与状态提示。

### 小红书与快手：实时查询

1. 点击「获取小红书 Cookie」或「获取快手 Cookie」后，弹窗分别向后台发送 `getXhsCookies` 或 `getKuaishouCookies` 消息。
2. 后台通过 `collectCookiesByDomains()` 对各自域名列表逐个调用 `chrome.cookies.getAll({ domain }, callback)`，并将每次调用包装为 Promise。单个域名调用出现 `chrome.runtime.lastError` 时按空结果处理，`Promise.all()` 汇总后按域名列表顺序拼接各域名结果。
3. 小红书直接使用拼接结果，不进行去重；快手额外执行 `dedupeCookies()`，以 `name`、`domain`、`path` 组成的键去重，保留首次出现的 Cookie。
4. 存在结果时，后台将 Cookie 格式化为 `name=value; name2=value2` 字符串，返回 `{ success: true, cookie, count }`，其中 `count` 为最终条目数；无结果时返回 `{ success: false, cookie: "", count: 0, message }`；查询过程中的异常会转换为失败响应。
5. 每次点击都会重新查询 Chrome Cookie 存储区，弹窗与后台均不读取 `chrome.storage.local` 或其他持久化位置中的旧结果。

### 抖音：请求监听与捕获

1. `background.js` 加载时通过 `chrome.webRequest.onBeforeSendHeaders.addListener()` 注册监听器，过滤 URL 为 `*://*.douyin.com/*` 与 `*://douyin.com/*`，并声明读取 `requestHeaders` 与 `extraHeaders`。
2. 监听回调触发时，先读取 `chrome.storage.session` 中的 `douyinCaptureActive`；仅在值为 `true` 时处理请求，否则直接返回。
3. 回调在请求头中查找名称忽略大小写等于 `cookie` 的字段，去除首尾空白后使用正则 `/(^|;\s*)odin_tt=/` 筛选；不满足条件的请求直接忽略。
4. 匹配成功后，后台将 Cookie 字符串与捕获时间戳分别写入 `chrome.storage.session` 的 `douyinCapturedCookie`、`douyinCapturedAt`，并将 `douyinCaptureActive` 设为 `false` 以停止后续捕获；同时向弹窗发送 `{ type: "captureStatus", status: "captured", cookie }` 消息。
5. 点击「开始监听抖音请求」时，弹窗发送 `startDouyinCapture`，后台将 `douyinCaptureActive` 设为 `true`，并清空 `douyinCapturedCookie` 与 `douyinCapturedAt`；点击「停止监听」时发送 `stopDouyinCapture`，后台仅将 `douyinCaptureActive` 设为 `false`。
6. 打开或切换到抖音面板时，弹窗发送 `getDouyinCapture` 读取上述三个键：存在已捕获 Cookie 时显示结果，仍处于监听状态时显示「监听中」。弹窗未打开时后台仍会写入 `chrome.storage.session`，重新打开弹窗后即可读取。

抖音监听状态与捕获结果仅保存在 `chrome.storage.session`，仅当前浏览器会话内有效，浏览器关闭或重启后由 Chrome 清除，不写入可持久化的本地存储；扩展未使用 `chrome.storage.local` 或 `chrome.storage.sync`。

### 结果展示与复制

- 弹窗使用 `<textarea>` 展示结果，并显示条目数或状态（如「尚未获取」「监听中」「已捕获」）。
- 点击「复制 Cookie 字符串」后，弹窗选中文本并调用 `document.execCommand("copy")` 写入系统剪贴板；结果为空时会提示没有可复制的内容。
- 抖音捕获完成且弹窗处于打开状态时，弹窗通过 `chrome.runtime.onMessage` 接收 `captureStatus` 消息并立即刷新显示。

---

## 安装指南

无需构建或安装依赖，直接加载源码目录即可。

1. 获取源码：

   ```bash
   git clone https://github.com/FuckyouImfine/Cookie-Inspector.git
   ```

   也可在 GitHub 仓库页面下载 ZIP 并解压。

2. 在 Chrome 地址栏打开 `chrome://extensions`。
3. 打开页面右上角的「开发者模式」。
4. 点击「加载已解压的扩展程序」，选择包含 `manifest.json` 的项目目录。
5. 在工具栏的扩展菜单中将 Cookie Inspector 固定，便于直接打开弹窗。

---

## 使用指南

### 通用操作

1. 在 Chrome 中登录目标平台账号，并确保对应页面已正常加载。
2. 点击工具栏中的 Cookie Inspector 图标打开弹窗；扩展会根据当前活动标签页自动选择平台，也可手动点击顶部的平台标签切换。
3. 获取结果后，点击「复制 Cookie 字符串」复制完整内容。
4. 切换平台标签会清空当前结果展示；已复制到剪贴板的内容不受影响。

### 小红书

1. 打开小红书页面，或在弹窗中选择「小红书」标签页。
2. 点击「获取小红书 Cookie」。
3. 弹窗实时显示查询到的 Cookie 字符串与条目数；未找到时会提示确认已登录并刷新后重试。
4. 再次点击会重新查询最新 Cookie。

### 快手

1. 打开快手页面（如 `www.kuaishou.com` 或 `live.kuaishou.com`），或在弹窗中选择「快手」标签页。
2. 点击「获取快手 Cookie」。
3. 弹窗实时显示去重后的 Cookie 字符串与条目数；未找到时会提示确认已登录并刷新后重试。
4. 再次点击会重新查询最新 Cookie。

### 抖音

1. 切换到「抖音」标签页，点击「开始监听抖音请求」。
2. 切换到抖音页面并打开任意作品评论区，触发网络请求。
3. 监听器匹配到 Cookie 请求头中包含 `odin_tt=` 的请求后会保存结果并自动停止监听；也可随时点击「停止监听」手动结束。
4. 停留在抖音页面重新打开弹窗，或切换到「抖音」标签页，即可查看已捕获的 Cookie。再次点击「开始监听抖音请求」会清空上一次捕获结果并重新开始监听。

---

## 权限说明

Manifest 中声明的权限分为 Chrome API 权限（`permissions`）与域名访问权限（`host_permissions`）两类。

### Chrome API 权限

| 权限 | 用途 |
| --- | --- |
| `cookies` | 调用 `chrome.cookies.getAll()` 读取小红书、快手 Cookie；可读取的域名范围受主机权限限制 |
| `webRequest` | 调用 `chrome.webRequest.onBeforeSendHeaders` 监听抖音请求并读取请求头中的 Cookie；未申请 `webRequestBlocking`，不修改或拦截请求 |
| `storage` | 使用 `chrome.storage.session` 保存抖音监听开关、捕获结果与捕获时间 |

### 主机权限（Host permissions）

| 主机权限 | 用途 |
| --- | --- |
| `*://*.xiaohongshu.com/*` | 限定小红书 Cookie 查询的域名范围 |
| `*://*.douyin.com/*` | 限定抖音 `webRequest` 监听的域名范围 |
| `*://*.kuaishou.com/*` | 限定快手 Cookie 查询的域名范围 |

- 扩展仅声明上述 3 项 API 权限与 3 项主机权限，未声明 `tabs`、`downloads`、`history`、`bookmarks`、`clipboardWrite`、`webRequestBlocking` 或 `<all_urls>` 等权限，也没有 `optional_permissions` 与 `content_scripts`。
- 平台自动识别通过 `chrome.tabs.query()` 读取当前活动标签页地址完成；扩展未申请 `tabs` 权限，标签页地址仅在已声明主机权限匹配的页面中可用，未匹配时保持默认的「小红书」面板。

---

## 隐私与安全

- **本地处理**：当前源码不包含 `fetch`、`XMLHttpRequest`、`WebSocket`、`sendBeacon` 等外部网络请求代码，也不包含统计或埋点逻辑；Cookie 的读取、捕获与展示均在本地浏览器内完成。
- **存储生命周期**：
  - 抖音监听状态与捕获结果仅写入 `chrome.storage.session`，在当前浏览器会话内有效，浏览器关闭或重启后由 Chrome 清除。
  - 小红书与快手每次点击都会重新查询 Chrome Cookie 存储区，不写入 `chrome.storage.local`、`chrome.storage.sync` 或 `localStorage`，不存在历史缓存。
  - 弹窗关闭后，弹窗内显示的内容不再保留；抖音已捕获结果保存在会话存储中，可在同一浏览器会话内重新打开查看。
- **剪贴板风险**：点击「复制 Cookie 字符串」会将 Cookie 写入系统剪贴板，其他应用或脚本可能读取剪贴板内容，请谨慎使用并及时清空。
- **Cookie 属于敏感登录凭据**：获取到的 Cookie 可能在有效期内代表账号登录状态。请勿公开分享、发送给他人、提交到公开仓库、粘贴到不可信工具或包含在截图中。
- **仓库不含凭据**：本项目仓库中不包含真实 Cookie、账号、密码、浏览器用户配置文件或本地导出数据；`.gitignore` 对常见环境变量、日志、浏览器配置目录与本地 Cookie 导出文件做了排除，但提交前仍应自行检查。
- **文档示例**：本文档中的 Cookie 示例均为占位符（如 `name=value; name2=value2`），不是真实可用的认证凭据。
- **权限边界**：扩展仅读取已声明域名范围内、当前 Chrome 配置文件中已存在的 Cookie，不提供登录、注入、修改或删除 Cookie，以及绕过平台鉴权的功能。

---

## 项目结构

```text
cookie-inspector/
├── .gitignore
├── README.md
├── manifest.json
├── background.js
├── popup.html
├── popup.js
├── popup.css
├── dy.png
├── xhs.png
├── ks.png
└── icon/
    ├── icon16.png
    ├── icon32.png
    ├── icon48.png
    ├── icon64.png
    ├── icon128.png
    └── icon256.png
```

- `manifest.json`：Manifest V3 清单，声明权限、主机权限、后台 Service Worker、弹窗入口与扩展图标。
- `background.js`：后台 Service Worker，负责小红书/快手 Cookie 查询消息处理与抖音 `webRequest` 监听。
- `popup.html` / `popup.js` / `popup.css`：弹窗界面结构、交互逻辑与样式。
- `dy.png` / `xhs.png` / `ks.png`：抖音、小红书、快手平台图标，用于弹窗平台切换区。
- `icon/`：扩展图标，包含 16、32、48、64、128、256 像素六种尺寸。
- `.gitignore`：Git 忽略规则，排除环境变量、日志、临时文件、依赖产物、浏览器用户配置与本地 Cookie 导出文件。

---

## 版本信息与更新记录

当前版本：**V2.4.0**（与 `manifest.json` 中的 `version` 字段及弹窗内版本号一致）。

| 版本 | 主要变更 |
| --- | --- |
| V2.4.0（当前） | 新增快手平台支持：新增「快手」标签页与「获取快手 Cookie」按钮，复用域名查询与 `Promise.all` 合并流程并按名称、域名、路径去重；Manifest 新增 `*://*.kuaishou.com/*` 主机权限；平台自动识别覆盖快手。 |
| V2.3.0 | 小红书改为每次点击通过 `chrome.cookies.getAll()` 实时查询，移除从 `chrome.storage.local` 恢复旧 Cookie 的逻辑；保留抖音 `webRequest` 实际请求 Cookie 捕获与 `chrome.storage.session` 会话存储。 |

---

## 免责声明

- 本项目仅用于本地开发调试、技术研究与已获授权的测试场景，请勿用于侵犯他人隐私、未经授权访问账号或其他违法违规用途。
- 项目与抖音、小红书、快手及其关联公司无任何隶属或合作关系，文中提及的平台名称与图标仅用于标识兼容平台。
- 使用本扩展读取、复制或使用 Cookie 所产生的风险与责任由使用者自行承担；请遵守相关平台的服务条款及适用法律法规。
- 本项目按「现状」提供，不对功能的完整性、稳定性或适用性作任何明示或暗示保证。