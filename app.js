const $ = id => document.getElementById(id);
const phone = $("phone");
const connection = $("connection");
const deviceStatus = $("deviceStatus");
const screenHint = $("screenHint");
const shell = $("phoneShell");

async function api(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
  return data;
}

async function refreshDevices() {
  try {
    const data = await api("/api/devices");
    deviceStatus.textContent = Object.entries(data)
      .map(([name, info]) => `${name}: ${info.status} (${info.serial})`).join("\\n");
    const online = Object.values(data).some(item => item.status === "online");
    connection.textContent = online ? "Có thiết bị trực tuyến" : "Chưa có Android online";
    screenHint.textContent = online
      ? "Đã phát hiện Android. Chưa tích hợp truyền màn hình trực tiếp."
      : "Khởi động Android Emulator và kiểm tra adb devices.";
  } catch (error) {
    connection.textContent = "Máy chủ chưa sẵn sàng";
    deviceStatus.textContent = error.message;
    screenHint.textContent = "Chưa kết nối được backend/ADB.";
  }
}

document.querySelectorAll("[data-action]").forEach(button => {
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      await api("/api/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.value, action: button.dataset.action })
      });
    } catch (error) { alert(error.message); }
    finally { button.disabled = false; }
  });
});

$("install").addEventListener("click", async () => {
  const file = $("apk").files[0];
  const status = $("apkStatus");
  if (!file || !file.name.toLowerCase().endsWith(".apk")) {
    status.textContent = "Vui lòng chọn file .apk.";
    return;
  }
  const form = new FormData();
  form.append("apk", file);
  form.append("phone", phone.value);
  status.textContent = "Đang cài APK…";
  $("install").disabled = true;
  try {
    const result = await api("/api/install", { method: "POST", body: form });
    status.textContent = result.message;
  } catch (error) { status.textContent = `Lỗi: ${error.message}`; }
  finally { $("install").disabled = false; }
});

function setOrientation(mode) {
  shell.classList.toggle("landscape", mode === "landscape");
  document.querySelectorAll(".orientation-tools button").forEach(b => b.classList.remove("active"));
  $(mode === "portrait" ? "portrait" : mode === "landscape" ? "landscape" : "autoRotate").classList.add("active");
  // This changes the remote-device preview frame only. Actual Android rotation
  // must be implemented by the authenticated device-control/streaming service.
  if (mode === "auto") applyDeviceOrientation();
}
$("portrait").addEventListener("click", () => setOrientation("portrait"));
$("landscape").addEventListener("click", () => setOrientation("landscape"));
$("autoRotate").addEventListener("click", () => setOrientation("auto"));

function applyDeviceOrientation() {
  const landscape = window.matchMedia("(orientation: landscape)").matches;
  shell.classList.toggle("landscape", landscape);
  document.querySelectorAll(".orientation-tools button").forEach(b => b.classList.remove("active"));
  $("autoRotate").classList.add("active");
}
window.addEventListener("orientationchange", applyDeviceOrientation);
window.addEventListener("resize", applyDeviceOrientation);
applyDeviceOrientation();

$("fullscreen").addEventListener("click", async () => {
  try {
    if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else alert("Safari/iPadOS hiện tại không hỗ trợ chế độ toàn màn hình qua nút này. Bạn có thể dùng Chia sẻ > Thêm vào Màn hình chính.");
  } catch { alert("Không thể bật toàn màn hình trong phiên Safari này."); }
});

$("disconnect").addEventListener("click", () => {
  // Only closes this viewing session; it does not stop the Android emulator.
  connection.textContent = "Đã thoát phiên xem";
  screenHint.textContent = "Phiên xem đã ngắt. Android trên máy chủ không bị tắt.";
});

$("refresh").addEventListener("click", refreshDevices);
refreshDevices();
setInterval(refreshDevices, 15000);