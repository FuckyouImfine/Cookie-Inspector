// Cookie Inspector V2.4
// 小红书：严格采用 xhs_cookie 的 chrome.cookies.getAll({domain}) 逐域名查询、Promise.all 合并方式。
// 快手：每次点击通过 chrome.cookies.getAll({domain}) 实时查询快手域名下的 Cookie，去重后合并。
// 抖音：按 TikTokDownloader 教程的网络请求思路，观察实际发出的请求，
// 仅捕获 Cookie 请求头中包含 odin_tt= 的抖音请求。

const XHS_DOMAINS = [
  ".xiaohongshu.com",
  "xiaohongshu.com",
  "www.xiaohongshu.com",
  "as.xiaohongshu.com",
  "t2.xiaohongshu.com"
];

const KUAISHOU_DOMAINS = [
  ".kuaishou.com",
  "kuaishou.com",
  "www.kuaishou.com",
  "live.kuaishou.com",
  "cp.kuaishou.com",
  "passport.kuaishou.com",
  "id.kuaishou.com",
  "m.kuaishou.com",
  "v.kuaishou.com"
];

const DY_FILTER = { urls: ["*://*.douyin.com/*", "*://douyin.com/*"] };

function collectCookiesByDomains(domains) {
  const promises = domains.map(domain => new Promise(resolve => {
    chrome.cookies.getAll({ domain }, cookies => {
      if (chrome.runtime.lastError) return resolve([]);
      resolve(cookies || []);
    });
  }));
  return Promise.all(promises).then(results => [].concat(...results));
}

function dedupeCookies(cookies) {
  const seen = new Set();
  return cookies.filter(item => {
    const key = `${item.name}\n${item.domain || ""}\n${item.path || ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function sendStatus(status, extra = {}) {
  chrome.runtime.sendMessage({ type: "captureStatus", status, ...extra }, () => {
    // Popup 未打开时会产生 lastError；捕获结果仍会写入 storage.session。
    void chrome.runtime.lastError;
  });
}

chrome.webRequest.onBeforeSendHeaders.addListener(
  async (details) => {
    const state = await chrome.storage.session.get(["douyinCaptureActive"]);
    if (!state.douyinCaptureActive) return;

    const cookieHeader = (details.requestHeaders || []).find(
      header => header.name && header.name.toLowerCase() === "cookie"
    );
    const cookieString = cookieHeader && typeof cookieHeader.value === "string"
      ? cookieHeader.value.trim()
      : "";

    // odin_tt 是参考教程用于筛选目标请求的关键 Cookie 名称。
    if (!cookieString || !/(^|;\s*)odin_tt=/.test(cookieString)) return;

    await chrome.storage.session.set({
      douyinCapturedCookie: cookieString,
      douyinCapturedAt: Date.now(),
      douyinCaptureActive: false
    });
    sendStatus("captured", { cookie: cookieString });
  },
  DY_FILTER,
  ["requestHeaders", "extraHeaders"]
);

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getXhsCookies" || request.action === "getKuaishouCookies") {
    const isXhs = request.action === "getXhsCookies";
    const domains = isXhs ? XHS_DOMAINS : KUAISHOU_DOMAINS;
    const label = isXhs ? "小红书" : "快手";

    // 每次点击都重新查询 Chrome Cookie 存储区，不使用 popup 中缓存的旧结果。
    collectCookiesByDomains(domains).then(results => {
      // 小红书与参考项目一致：按域名查询结果顺序直接合并，不额外去重。
      // 快手跨多个子域名查询，按 Cookie 身份（name + domain + path）去重。
      const allCookies = isXhs ? results : dedupeCookies(results);
      if (allCookies.length > 0) {
        const cookie = allCookies.map(item => `${item.name}=${item.value}`).join("; ");
        sendResponse({ success: true, cookie, count: allCookies.length });
      } else {
        sendResponse({
          success: false,
          cookie: "",
          count: 0,
          message: `未找到${label} Cookie，请确认已登录${label}，并刷新后重试。`
        });
      }
    }).catch(error => sendResponse({
      success: false,
      cookie: "",
      count: 0,
      message: error?.message || `读取${label} Cookie 失败。`
    }));
    return true;
  }

  if (request.action === "startDouyinCapture") {
    chrome.storage.session.set({
      douyinCaptureActive: true,
      douyinCapturedCookie: "",
      douyinCapturedAt: 0
    }).then(() => sendResponse({ success: true }));
    return true;
  }

  if (request.action === "stopDouyinCapture") {
    chrome.storage.session.set({ douyinCaptureActive: false })
      .then(() => sendResponse({ success: true }));
    return true;
  }

  if (request.action === "getDouyinCapture") {
    chrome.storage.session.get([
      "douyinCaptureActive", "douyinCapturedCookie", "douyinCapturedAt"
    ]).then(result => sendResponse({
      success: true,
      active: Boolean(result.douyinCaptureActive),
      cookie: result.douyinCapturedCookie || "",
      capturedAt: result.douyinCapturedAt || 0
    }));
    return true;
  }
});
