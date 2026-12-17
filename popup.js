document.addEventListener("DOMContentLoaded", () => {
  const xhsBtn = document.getElementById("xhsBtn");
  const dyBtn = document.getElementById("dyBtn");
  const getBtn = document.getElementById("getCookieBtn");
  const startBtn = document.getElementById("startCaptureBtn");
  const stopBtn = document.getElementById("stopCaptureBtn");
  const result = document.getElementById("cookieResult");
  const copyBtn = document.getElementById("copyBtn");
  const status = document.getElementById("status");
  const count = document.getElementById("cookieCount");
  const hint = document.getElementById("douyinHint");

  let platform = "xiaohongshu";

  function selectPlatform(next) {
    platform = next;
    xhsBtn.classList.toggle("active", next === "xiaohongshu");
    dyBtn.classList.toggle("active", next === "douyin");
    document.getElementById("xhsActions").hidden = next !== "xiaohongshu";
    document.getElementById("dyActions").hidden = next !== "douyin";
    hint.hidden = next !== "douyin";
    result.value = "";
    count.textContent = "尚未获取";
    status.textContent = next === "douyin"
      ? "点击开始监听，然后在抖音打开任意作品评论区。"
      : "点击获取 Cookie。";
    if (next === "douyin") refreshDouyinState();
  }

  xhsBtn.addEventListener("click", () => selectPlatform("xiaohongshu"));
  dyBtn.addEventListener("click", () => selectPlatform("douyin"));

  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    try {
      const host = new URL(tabs?.[0]?.url).hostname.toLowerCase();
      if (host === "douyin.com" || host.endsWith(".douyin.com")) selectPlatform("douyin");
      else if (host === "xiaohongshu.com" || host.endsWith(".xiaohongshu.com")) selectPlatform("xiaohongshu");
    } catch (_) {}
  });

  function message(payload, callback) {
    chrome.runtime.sendMessage(payload, response => {
      if (chrome.runtime.lastError) {
        status.textContent = chrome.runtime.lastError.message;
        return;
      }
      callback?.(response || {});
    });
  }

  getBtn.addEventListener("click", () => {
    getBtn.disabled = true;
    result.value = "正在读取小红书 Cookie…";
    status.textContent = "正在读取当前 Chrome 配置文件中的小红书 Cookie。";
    message({ action: "getXhsCookies" }, response => {
      getBtn.disabled = false;
      if (!response.success) {
        result.value = "";
        count.textContent = "0 项";
        status.textContent = response.message || "获取失败。";
        return;
      }
      result.value = response.cookie;
      count.textContent = `${response.count} 项`;
      status.textContent = "已从 Chrome Cookie 存储区实时读取。";
    });
  });

  startBtn.addEventListener("click", () => {
    result.value = "";
    count.textContent = "监听中";
    status.textContent = "监听已启动。请切换到抖音，打开任意作品评论区；捕获到包含 odin_tt 的请求后会自动停止。";
    startBtn.disabled = true;
    message({ action: "startDouyinCapture" }, response => {
      if (!response.success) {
        startBtn.disabled = false;
        status.textContent = "启动监听失败。";
      } else {
        startBtn.disabled = false;
        refreshDouyinState();
      }
    });
  });

  stopBtn.addEventListener("click", () => {
    message({ action: "stopDouyinCapture" }, () => {
      count.textContent = "已停止";
      status.textContent = "已停止监听。";
    });
  });

  function refreshDouyinState() {
    message({ action: "getDouyinCapture" }, state => {
      if (state.cookie) {
        result.value = state.cookie;
        count.textContent = "已捕获";
        status.textContent = "已捕获包含 odin_tt 的抖音请求 Cookie。";
      } else if (state.active) {
        count.textContent = "监听中";
        status.textContent = "正在监听。请在抖音打开任意作品评论区，然后重新打开本扩展查看结果。";
      }
    });
  }

  chrome.runtime.onMessage.addListener(message => {
    if (message.type === "captureStatus" && message.status === "captured") {
      result.value = message.cookie || "";
      count.textContent = "已捕获";
      status.textContent = "已捕获包含 odin_tt 的抖音请求 Cookie。";
    }
  });

  copyBtn.addEventListener("click", () => {
    if (!result.value) {
      status.textContent = "没有可复制的 Cookie。";
      return;
    }
    result.focus();
    result.select();
    const ok = document.execCommand("copy");
    status.textContent = ok ? "已复制标准 Cookie 字符串。" : "复制失败，请手动复制。";
  });

  // 小红书不恢复旧缓存；只有用户点击“获取”时才调用 cookies API 重新查询。
  if (platform === "douyin") refreshDouyinState();

  // 抖音捕获结果只存于当前浏览器会话。
});
