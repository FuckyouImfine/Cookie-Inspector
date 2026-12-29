<p align="center">
  <img src="icon/icon256.png" alt="Cookie Inspector icon" width="112" height="112" />
</p>

<h1 align="center">Cookie Inspector</h1>

<p align="center">
  <strong>Inspect. Capture. Copy.</strong><br/>
  <sub>A lightweight local Chrome extension for cookie inspection.</sub>
</p>

<p align="center">
  <kbd>V2.4.0</kbd>&nbsp; <kbd>Manifest V3</kbd>&nbsp; <kbd>JavaScript</kbd>&nbsp; <kbd>Chrome Extension</kbd>
</p>

<p align="center">
  本地浏览器 Cookie 检查工具，支持抖音、小红书与快手。<br/>
  <sub>LOCAL-FIRST · SESSION ISOLATED · NO EXTERNAL REQUESTS</sub>
</p>

---

## 平台矩阵

<table>
  <tr>
    <td align="center" valign="top" width="33%">
      <img src="dy.png" alt="抖音图标" width="48" height="48" />
      <br/><br/>
      <strong>抖音</strong><br/>
      <sub>DOUYIN · REQUEST CAPTURE</sub>
      <br/><br/>
      实际请求 Cookie 捕获<br/>
      <code>webRequest</code> 监听机制<br/>
      匹配 <code>odin_tt=</code><br/>
      <code>storage.session</code> 存储
    </td>
    <td align="center" valign="top" width="33%">
      <img src="xhs.png" alt="小红书图标" width="48" height="48" />
      <br/><br/>
      <strong>小红书</strong><br/>
      <sub>XIAOHONGSHU · LIVE QUERY</sub>
      <br/><br/>
      实时 Cookie 查询<br/>
      <code>cookies.getAll()</code><br/>
      5 个域名查询并合并<br/>
      按域名顺序拼接 · 不额外去重
    </td>
    <td align="center" valign="top" width="33%">
      <img src="ks.png" alt="快手图标" width="48" height="48" />
      <br/><br/>
      <strong>快手</strong><br/>
      <sub>KUAISHOU · LIVE QUERY</sub>
      <br/><br/>
      实时 Cookie 查询<br/>
      <code>cookies.getAll()</code><br/>
      9 个域名查询并合并<br/>
      按 <code>name</code> / <code>domain</code> / <code>path</code> 去重
    </td>
  </tr>
</table>

---

## 核心功能

<table>
  <tr>
    <td width="50%" valign="top">
      <kbd>↻ LIVE</kbd> <strong>实时 Cookie 查询</strong><br/>
      <sub>每次点击都重新查询 Chrome Cookie 存储区，不读取历史缓存或旧 Cookie。</sub>
    </td>
    <td width="50%" valign="top">
      <kbd>◎ CAPTURE</kbd> <strong>实际请求捕获</strong><br/>
      <sub>通过 <code>webRequest</code> 监听抖音实际网络请求并读取 Cookie 请求头。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <kbd>⊞ DOMAINS</kbd> <strong>多域名支持</strong><br/>
      <sub>小红书 5 个域名、快手 9 个域名逐一查询并合并结果。</sub>
    </td>
    <td width="50%" valign="top">
      <kbd>≡ DEDUPE</kbd> <strong>Cookie 去重</strong><br/>
      <sub>快手按 <code>name</code>、<code>domain</code>、<code>path</code> 去重；小红书保留合并结果。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <kbd>◫ SESSION</kbd> <strong>会话级存储</strong><br/>
      <sub>抖音捕获结果仅保存在 <code>storage.session</code>，浏览器关闭或重启后清除。</sub>
    </td>
    <td width="50%" valign="top">
      <kbd>⧉ COPY</kbd> <strong>一键复制</strong><br/>
      <sub>将格式化后的 Cookie 字符串写入系统剪贴板。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <kbd>⌖ AUTO</kbd> <strong>平台自动识别</strong><br/>
      <sub>根据当前活动标签页域名自动切换平台面板，未匹配时默认小红书。</sub>
    </td>
    <td width="50%" valign="top">
      <kbd>◈ LOCAL</kbd> <strong>本地数据处理</strong><br/>
      <sub>读取、捕获与展示均在本地浏览器完成，源码不含外部网络请求逻辑。</sub>
    </td>
  </tr>
</table>

---

## 工作原理

扩展由弹窗页面（`popup.html` / `popup.js` / `popup.css`）与后台 Service Worker（`background.js`）组成，通过 `chrome.runtime.sendMessage()` 与 `chrome.runtime.onMessage` 通信；Cookie 查询与请求监听均在后台完成。

```mermaid
%%{init: {'theme': 'dark', 'themeVariables': {'background': '#0b0f19', 'primaryColor': '#111827', 'primaryTextColor': '#e5e7eb', 'primaryBorderColor': '#6366f1', 'lineColor': '#818cf8', 'secondaryColor': '#0f172a', 'tertiaryColor': '#0b0f19', 'fontFamily': 'ui-monospace, SFMono-Regular, Menlo, monospace'}}}%%
flowchart TD
    A["打开 Chrome 扩展弹窗"] --> B{"识别当前活动标签页平台"}
    B -->|douyin.com| C["抖音"]
    B -->|xiaohongshu.com| D["小红书"]
    B -->|kuaishou.com| E["快手"]
    B -->|未匹配| D
    C --> F["点击开始监听<br/>webRequest 监听实际请求"]
    F --> G{"Cookie 请求头匹配<br/>odin_tt= ?"}
    G -->|匹配| H["写入 storage.session<br/>自动停止监听"]
    G -->|未匹配| F
    D --> I["chrome.cookies.getAll()<br/>实时查询 5 个域名"]
    E --> J["chrome.cookies.getAll()<br/>实时查询 9 个域名"]
    J --> K["按 name + domain + path 去重"]
    I --> L["按域名顺序合并结果"]
    K --> L
    H --> M["弹窗本地展示"]
    L --> M
    M --> N["复制 Cookie 字符串到剪贴板"]

    classDef platform fill:#111827,stroke:#8b5cf6,stroke-width:2px,color:#f3f4f6;
    classDef process fill:#0b1220,stroke:#6366f1,stroke-width:1.5px,color:#e5e7eb;
    classDef session fill:#0f172a,stroke:#38bdf8,stroke-width:1.5px,color:#e0f2fe;
    classDef result fill:#111827,stroke:#a78bfa,stroke-width:2px,color:#ede9fe;
    class C,D,E platform;
    class F,G,I,J,K,L,N process;
    class H session;
    class M result;
```

- **平台自动识别**：弹窗在 `DOMContentLoaded` 后调用 `chrome.tabs.query({ active: true, currentWindow: true })`，提取主机名并匹配 `douyin.com`、`xiaohongshu.com`、`kuaishou.com` 及其子域名；未匹配或读取地址失败时保持默认的「小红书」面板。
- **小红书**：`collectCookiesByDomains()` 对 5 个域名逐个调用 `chrome.cookies.getAll({ domain })`，`Promise.all()` 汇总后按域名列表顺序拼接，不额外去重。
- **快手**：同样查询 9 个域名；`dedupeCookies()` 以 `name`、`domain`、`path` 组成键去重并保留首次出现项。
- **抖音**：仅当 `chrome.storage.session` 中 `douyinCaptureActive` 为 `true` 时处理请求；Cookie 请求头名称忽略大小写，使用正则 `/(^|;\s*)odin_tt=/` 筛选，匹配后写入 `douyinCapturedCookie`、`douyinCapturedAt`，将 `douyinCaptureActive` 置为 `false`，并向弹窗发送 `captureStatus` 消息。
- **展示与复制**：结果格式为 `name=value; name2=value2`；复制时选中 `<textarea>` 并调用 `document.execCommand("copy")`。

---

## 安装指南

无需构建或安装依赖，加载源码目录即可。

1. 获取源码：

   ```bash
   git clone https://github.com/FuckyouImfine/Cookie-Inspector.git
   ```

   也可在 GitHub 仓库页面下载 ZIP 并解压。

2. 打开 Chrome 扩展管理页面：

   ```text
   chrome://extensions
   ```

3. 开启页面右上角的「开发者模式」。
4. 点击「加载已解压的扩展程序」，选择包含 `manifest.json` 的项目目录。
5. 在工具栏扩展菜单中固定 Cookie Inspector，便于直接打开弹窗。

---

## 使用指南

### 通用操作

1. 在 Chrome 中登录目标平台，并确保对应页面已正常加载。
2. 点击工具栏中的 Cookie Inspector 图标打开弹窗；扩展会根据当前活动标签页自动选择平台，也可在弹窗顶部手动切换。
3. 获取结果后，点击「复制 Cookie 字符串」复制完整内容。
4. 切换平台标签会清空当前结果展示；已复制到剪贴板的内容不受影响。

### 抖音

1. 切换到「抖音」标签页，点击「开始监听抖音请求」。
2. 切换到抖音页面并打开任意作品评论区，触发网络请求。
3. 监听器匹配到 Cookie 请求头包含 `odin_tt=` 的请求后会保存结果并自动停止监听；也可随时点击「停止监听」手动结束。
4. 停留在抖音页面重新打开弹窗，或切回「抖音」标签页，即可查看已捕获的 Cookie。再次点击「开始监听抖音请求」会清空上一次结果并重新开始监听。

### 小红书

1. 打开小红书页面，或在弹窗中选择「小红书」标签页。
2. 点击「获取小红书 Cookie」。
3. 弹窗实时显示查询结果与条目数；未找到时会提示确认已登录并刷新后重试。再次点击会重新查询最新 Cookie。

### 快手

1. 打开快手页面（如 `www.kuaishou.com` 或 `live.kuaishou.com`），或在弹窗中选择「快手」标签页。
2. 点击「获取快手 Cookie」。
3. 弹窗实时显示去重后的结果与条目数；未找到时会提示确认已登录并刷新后重试。再次点击会重新查询最新 Cookie。

---

## 技术与权限

### 配置总览

| 项目 | 实际配置 | 说明 |
| --- | --- | --- |
| Manifest | `manifest_version: 3` · `version: 2.4.0` | 弹窗入口 `popup.html`，后台 Service Worker `background.js` |
| Chrome APIs | `cookies` · `webRequest` · `storage` | 仅声明 3 项 API 权限；`webRequest` 为只读监听，不拦截或修改请求 |
| Host Permissions | `*://*.xiaohongshu.com/*` · `*://*.douyin.com/*` · `*://*.kuaishou.com/*` | 限定 Cookie 查询与请求监听的域名范围 |
| Cookie 查询范围 | 小红书 5 个域名 · 快手 9 个域名 · 抖音 2 条 URL 过滤规则 | 详见下方「Cookie 查询范围」 |
| 会话存储 | `chrome.storage.session` | 仅保存抖音监听状态、捕获结果与捕获时间；浏览器关闭或重启后清除 |

### 权限清单

| 类型 | 权限 | 用途 |
| --- | --- | --- |
| Chrome API | `cookies` | 调用 `chrome.cookies.getAll()` 读取小红书、快手的 Cookie |
| Chrome API | `webRequest` | 监听抖音请求并读取 `Cookie` 请求头；未申请 `webRequestBlocking` |
| Chrome API | `storage` | 使用 `chrome.storage.session` 保存抖音监听开关、捕获结果与时间戳 |
| Host | `*://*.xiaohongshu.com/*` | 限定小红书 Cookie 查询的域名范围 |
| Host | `*://*.douyin.com/*` | 限定抖音 `webRequest` 监听的域名范围 |
| Host | `*://*.kuaishou.com/*` | 限定快手 Cookie 查询的域名范围 |

未声明 `tabs`、`clipboardWrite`、`webRequestBlocking`、`downloads`、`history`、`bookmarks`、`optional_permissions`、`content_scripts` 或 `<all_urls>`。平台自动识别通过 `chrome.tabs.query()` 读取当前活动标签页地址；因未申请 `tabs` 权限，仅能获取主机权限匹配页面的地址，未匹配时保持默认的「小红书」面板。

### Cookie 查询范围

| 平台 | 查询域名 / 监听规则 | 结果处理 |
| --- | --- | --- |
| 抖音 | `*://*.douyin.com/*`、`*://douyin.com/*` | `onBeforeSendHeaders` 监听实际请求；Cookie 请求头包含 `odin_tt=` 时捕获并自动停止监听 |
| 小红书 | `.xiaohongshu.com`、`xiaohongshu.com`、`www.xiaohongshu.com`、`as.xiaohongshu.com`、`t2.xiaohongshu.com` | 逐个调用 `chrome.cookies.getAll({ domain })`，按域名顺序合并，不额外去重 |
| 快手 | `.kuaishou.com`、`kuaishou.com`、`www.kuaishou.com`、`live.kuaishou.com`、`cp.kuaishou.com`、`passport.kuaishou.com`、`id.kuaishou.com`、`m.kuaishou.com`、`v.kuaishou.com` | 逐个调用 `chrome.cookies.getAll({ domain })`，合并后按 `name`、`domain`、`path` 去重 |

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

- `manifest.json`：Manifest V3 清单，声明权限、主机权限、后台 Service Worker、弹窗入口与图标。
- `background.js`：后台 Service Worker，负责小红书/快手 Cookie 查询消息处理与抖音 `webRequest` 监听。
- `popup.html` / `popup.js` / `popup.css`：弹窗界面结构、交互逻辑与样式。
- `dy.png` / `xhs.png` / `ks.png`：抖音、小红书、快手平台图标。
- `icon/`：16、32、48、64、128、256 像素六种尺寸的扩展图标。
- `.gitignore`：排除环境变量、日志、临时文件、依赖产物、浏览器用户配置与本地 Cookie 导出文件。

---

## 版本记录

| 版本 | 状态 | 更新内容 |
| :---: | :---: | --- |
| <kbd>V2.4.0</kbd> | `CURRENT` | 新增快手支持：快手标签页与获取按钮、9 个域名实时查询、按 `name` / `domain` / `path` 去重；新增 `*://*.kuaishou.com/*` 主机权限，平台自动识别覆盖快手。 |
| <kbd>V2.3.0</kbd> | `HISTORY` | 小红书改为每次点击通过 `chrome.cookies.getAll()` 实时查询，移除从 `chrome.storage.local` 恢复旧 Cookie 的逻辑；保留抖音 `webRequest` 捕获与 `chrome.storage.session` 会话存储。 |

---

## 安全说明

> [!WARNING]
> Cookie 属于敏感登录凭据，可能在有效期内代表账号登录状态。请勿公开分享、发送给他人、提交到公开仓库、粘贴到不可信工具或包含在截图中。

- **本地处理**：源码不包含 `fetch`、`XMLHttpRequest`、`WebSocket`、`sendBeacon` 等外部网络请求代码或统计埋点，Cookie 的读取、捕获与展示均在本地浏览器内完成。
- **存储生命周期**：抖音监听状态与捕获结果仅保存在 `chrome.storage.session`，当前浏览器会话内有效，浏览器关闭或重启后由 Chrome 清除；小红书与快手每次点击均重新查询 Cookie 存储区，不写入 `chrome.storage.local`、`chrome.storage.sync` 或 `localStorage`。
- **剪贴板风险**：复制操作会将 Cookie 写入系统剪贴板，其他应用或脚本可能读取剪贴板内容，请谨慎使用并及时清空。
- **仓库不含凭据**：仓库不包含真实 Cookie、账号、密码、浏览器用户配置文件或本地导出数据；`.gitignore` 仅提供基础排除规则，提交前仍应自行检查。
- **文档示例**：本文档中的 `name=value; name2=value2` 仅为格式占位符，不是真实可用的认证凭据。
- **权限边界**：扩展仅读取已声明域名范围内、当前 Chrome 配置文件中已存在的 Cookie，不提供登录、注入、修改或删除 Cookie，以及绕过平台鉴权的功能。

---

## 免责声明

- 本项目仅用于本地开发调试、技术研究与已获授权的测试场景，请勿用于侵犯他人隐私、未经授权访问账号或其他违法违规用途。
- 项目与抖音、小红书、快手及其关联公司无任何隶属或合作关系，文中提及的平台名称与图标仅用于标识兼容平台。
- 使用本扩展读取、复制或使用 Cookie 所产生的风险与责任由使用者自行承担；请遵守相关平台的服务条款及适用法律法规。
- 本项目按「现状」提供，不对功能的完整性、稳定性或适用性作任何明示或暗示保证。