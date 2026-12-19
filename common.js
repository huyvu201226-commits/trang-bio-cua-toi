/* =========================================================
   PHẦN DÙNG CHUNG cho cả trang chính (view.js) và trang sửa (edit.js)
========================================================= */

function defaultState() {
  return {
    brandName: "Tên Thương Hiệu",
    welcome: window.JHWelcome?.normalize({}) || null,
    brandDesc: "Viết một dòng mô tả ngắn về bạn hoặc thương hiệu ở đây.",
    avatar: null,
    cover: null,
    // Kiểu nền trang: "color" (màu phẳng) | "image" (ảnh tuỳ chỉnh) | "video" (hoạt ảnh nền)
    stageBgType: "color",
    stageBgColor: "#1b1730",
    stageBgImage: null,
    stageBgLayout: "full", // uniform full-page wallpaper vs original fade
    stageBgFit: "cover",
    stageBgPositionX: 50,
    stageBgPositionY: 50,
    stageBgOverlay: .22,
    stageBgMotion: null, // 3 lớp cắt sẵn và tùy chỉnh chuyển động
    stageBgVideo: "https://huyvu201226-commits.github.io/N-n-ng/video.mp4",
    // Chỉnh màu nền: phủ màu (màu + độ đậm 0..1), đổi sắc (độ, 0..360), độ sáng (1 = gốc)
    stageBgTint: "#6C5CE0",
    stageBgTintOpacity: 0,
    stageBgHue: 0,
    stageBgBright: 1,
    // Hệ số phóng/thu khung trang — mọi kích thước bên trong (avatar, ảnh bìa,
    // chữ, hộp liên kết...) đều nhân theo hệ số này để luôn đồng bộ & cân đối
    cardScale: 1,
    // Nội dung chân trang phủ mờ xám, nằm đè lên nền trang (ngoài khung thẻ)
    footerText: "© 2026 · Trang bio của tôi",
    links: [
      { id: "l1", title: "Facebook", desc: "Trang cá nhân / fanpage của tôi", url: "https://facebook.com", color: "#6C5CE0", image: null },
      { id: "l2", title: "Instagram", desc: "Ảnh và story hằng ngày", url: "https://instagram.com", color: "#FF6F5E", image: null }
    ]
  };
}

function genId() {
  return "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/* Ảnh chụp từ điện thoại thường 3–8MB — quá nặng cho Firebase (giới hạn 1MB/tài liệu)
   và làm trang giật trên máy yếu. Hàm này tự thu nhỏ (tối đa 1280px) và nén lại
   trước khi lưu; ảnh nhỏ / định dạng khác (gif, svg...) giữ nguyên. */
function fileToBase64(file, cb, opts) {
  if (!file) return;
  const maxDim = (opts && opts.maxDim) || 1280;
  const readRaw = () => {
    const reader = new FileReader();
    reader.onload = () => cb(reader.result);
    reader.readAsDataURL(file);
  };
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 120 * 1024) return readRaw();

  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    try {
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      let out = canvas.toDataURL("image/webp", 0.82);
      if (out.indexOf("data:image/webp") !== 0) {          // Safari cũ không nén được webp
        out = file.type === "image/png" ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", 0.82);
      }
      if (out.length < file.size * 1.37) cb(out); else readRaw();   // chỉ dùng bản nén nếu thật sự nhẹ hơn
    } catch (e) { readRaw(); }
  };
  img.onerror = () => { URL.revokeObjectURL(url); readRaw(); };
  img.src = url;
}

/* Một số trình duyệt trong app (TikTok, Facebook, Instagram, Zalo...)
   chặn autoplay video ở lần tải đầu tiên dù đã có muted+autoplay+playsinline.
   Hàm này thử play() ngay; nếu bị chặn, sẽ tự phát lại ngay khi người dùng
   chạm/bấm vào màn hình lần đầu tiên (chỉ đăng ký 1 lần cho mỗi videoEl). */
function playVideoWithFallback(videoEl) {
  if (!videoEl.paused || document.hidden) return;
  let p;
  try { p = videoEl.play(); } catch (err) { console.warn("Không phát được video nền", err); return; }
  if (p && typeof p.catch === "function") {
    p.catch((err) => {
      if (!videoEl.dataset.src || (err && err.name === "AbortError") || videoEl.dataset.fallbackBound) return;
      videoEl.dataset.fallbackBound = "1";
      const resume = () => {
        delete videoEl.dataset.fallbackBound;
        if (videoEl.dataset.src && !document.hidden) videoEl.play().catch(() => {});
        window.removeEventListener("touchstart", resume);
        window.removeEventListener("click", resume);
      };
      window.addEventListener("touchstart", resume, { once: true, passive: true });
      window.addEventListener("click", resume, { once: true });
    });
  }
}

/* =========================================================
   KHO NỀN TRÊN GIT (GitHub Pages) — đổi owner/repo ở đây nếu bạn đổi kho
========================================================= */
const BG_REPO = { owner: "huyvu201226-commits", repo: "N-n-ng" };
const BG_REPO_PAGES = "https://" + BG_REPO.owner + ".github.io/" + BG_REPO.repo + "/";
const BG_REPO_GIT   = "https://github.com/" + BG_REPO.owner + "/" + BG_REPO.repo;

function hashStr(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
function withVersion(url, token) {
  if (!token) return url;
  return url + (url.indexOf("?") < 0 ? "?" : "&") + "v=" + encodeURIComponent(token);
}

/* Hỏi nhanh máy chủ (HEAD, không tải video) để lấy "dấu phiên bản" của file.
   File đổi trong Git → dấu đổi → link thêm ?v=... mới → trình duyệt tải bản mới
   thay vì dùng bản cũ trong bộ nhớ đệm. Trả "" nếu không lấy được. */
function fetchRemoteVersion(url) {
  if (!/^https?:\/\/[^/]*\.github\.io\//i.test(url)) return Promise.resolve("");
  const ctl = ("AbortController" in window) ? new AbortController() : null;
  const timer = setTimeout(() => { if (ctl) ctl.abort(); }, 2500);
  return fetch(url.split("?")[0], { method: "HEAD", cache: "no-cache", signal: ctl ? ctl.signal : undefined })
    .then((r) => {
      clearTimeout(timer);
      if (!r.ok) return "";
      const raw = (r.headers.get("etag") || "") + "|" + (r.headers.get("last-modified") || "") + "|" + (r.headers.get("content-length") || "");
      return raw === "||" ? "" : hashStr(raw);
    })
    .catch(() => { clearTimeout(timer); return ""; });
}

function loadVideoVersion(videoEl, baseUrl, token) {
  const full = withVersion(baseUrl, token);
  if (videoEl.dataset.cur === full) return;
  videoEl.dataset.cur = full;
  videoEl.dataset.token = token || "";
  videoEl.src = full;
  playVideoWithFallback(videoEl);
}

/* Cứ 2 phút (và mỗi lần quay lại tab) kiểm tra lại: nếu video trong Git đã đổi thì
   tự thay bằng bản mới, người xem không cần tải lại trang. */
function startVideoWatch(videoEl) {
  if (videoEl._watching) return;
  videoEl._watching = true;
  const check = () => {
    const base = videoEl.dataset.src;
    if (!base || document.hidden) return;
    fetchRemoteVersion(base).then((token) => {
      if (!token || videoEl.dataset.src !== base) return;
      if (token !== videoEl.dataset.token) {
        try { sessionStorage.setItem("bgVideo:" + base, token); } catch (_) {}
        loadVideoVersion(videoEl, base, token);
      }
    });
  };
  setInterval(check, 120000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
}

function setVideoSource(videoEl, baseUrl) {
  videoEl.dataset.src = baseUrl;
  // Không chờ HEAD để phát. Dùng phiên bản đã biết trong phiên hiện tại, rồi kiểm tra nền.
  let cached = "";
  try { cached = sessionStorage.getItem("bgVideo:" + baseUrl) || ""; } catch (_) {}
  loadVideoVersion(videoEl, baseUrl, cached);
  fetchRemoteVersion(baseUrl).then((token) => {
    if (!token || videoEl.dataset.src !== baseUrl) return;
    try { sessionStorage.setItem("bgVideo:" + baseUrl, token); } catch (_) {}
    if (cached && cached !== token) loadVideoVersion(videoEl, baseUrl, token);
    else videoEl.dataset.token = token; // lần đầu không tải lại chính video vừa mở
  });
  startVideoWatch(videoEl);
}

/* Danh sách ảnh/video có sẵn trong kho Git (tự thấy file mới khi bạn commit) */
function loadRepoBackgrounds(force) {
  const KEY = "bgRepoCache";
  try {
    if (!force) {
      const c = JSON.parse(sessionStorage.getItem(KEY) || "null");
      if (c && Date.now() - c.t < 300000) return Promise.resolve(c.items);
    }
  } catch (e) {}
  const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = setTimeout(() => { if (ctl) ctl.abort(); }, 10000);
  return fetch("https://api.github.com/repos/" + BG_REPO.owner + "/" + BG_REPO.repo + "/contents/",
               { signal: ctl ? ctl.signal : undefined, headers: { Accept: "application/vnd.github+json" } })
    .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then((list) => {
      const items = list
        .filter((f) => f.type === "file" && /\.(mp4|webm|jpe?g|png|webp|gif|avif)$/i.test(f.name))
        .map((f) => ({
          name: f.name,
          url: BG_REPO_PAGES + encodeURIComponent(f.name),
          kind: /\.(mp4|webm)$/i.test(f.name) ? "video" : "image"
        }));
      try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), items })); } catch (e) {}
      return items;
    }).finally(() => clearTimeout(timer));
}

/* Hai lớp nền cố định (ảnh + phủ màu) được tạo tự động bên trong .stage */
function ensureBgLayers(stage, videoEl) {
  let img = stage.querySelector(".stage-bg-image");
  let tint = stage.querySelector(".stage-bg-tint");
  if (!img) {
    img = document.createElement("div");
    img.className = "stage-bg-image";
    const anchor = (videoEl && videoEl.parentNode === stage) ? videoEl.nextSibling : stage.firstChild;
    stage.insertBefore(img, anchor);
  }
  if (!tint) {
    tint = document.createElement("div");
    tint.className = "stage-bg-tint";
    stage.insertBefore(tint, img.nextSibling);
  }
  return { img, tint };
}

/* videoEl (tuỳ chọn) là thẻ <video id="stageBgVideo"> nằm trong .stage,
   dùng để phát hoạt ảnh nền khi state.stageBgType === "video". */
function applyStageBackground(stage, bgColorInput, state, videoEl) {
  const type = state.stageBgType || (state.stageBgImage ? "image" : "color");
  const layers = ensureBgLayers(stage, videoEl);

  stage.style.setProperty("--stage-bg-color", state.stageBgColor || "#1b1730");
  stage.style.setProperty("--stage-bg-image", "none");
  if (bgColorInput) bgColorInput.value = state.stageBgColor || "#1b1730";

  // Ảnh nền (từ máy hoặc từ kho Git) nằm ở lớp riêng để chỉnh màu được
  const useImage = (type === "image" || type === "motion") && !!state.stageBgImage;
  const imageSource=useImage?String(state.stageBgImage):"";
  if(layers.img._source!==imageSource){
    layers.img.style.backgroundImage=imageSource?'url("'+imageSource.replace(/"/g,"%22")+'")':"none";
    layers.img._source=imageSource;
  }
  stage.classList.toggle("jh-contain",state.stageBgFit==="contain");
  layers.img.classList.toggle("on", useImage);
  const pos=v=>Number.isFinite(v)?Math.max(0,Math.min(100,v)):50;
  stage.style.setProperty("--wallpaper-position",pos(state.stageBgPositionX)+"% "+pos(state.stageBgPositionY)+"%");
  stage.style.setProperty("--wallpaper-fit",state.stageBgFit==="contain"?"contain":"cover");
  const overlay=Number.isFinite(state.stageBgOverlay)?Math.max(0,Math.min(.75,state.stageBgOverlay)):.22;
  stage.style.setProperty("--wallpaper-overlay",String(overlay));
  stage.classList.toggle("wallpaper-full",state.stageBgLayout!=="fade"&&(useImage||type==="video"&&!!state.stageBgVideo));

  const saveData = typeof navigator !== "undefined" && !!(navigator.connection && navigator.connection.saveData);
  const useVideo = type === "video" && !!state.stageBgVideo && !saveData;
  stage.classList.toggle("bg-video-active", useVideo);

  // Chỉnh màu: đổi sắc + độ sáng (ảnh/video), phủ màu (mọi loại nền)
  const hue = Number(state.stageBgHue) || 0;
  const bright = (state.stageBgBright == null) ? 1 : Number(state.stageBgBright);
  const filter = (hue || bright !== 1) ? "hue-rotate(" + hue + "deg) brightness(" + bright + ")" : "none";
  layers.img.style.filter = filter;
  if (videoEl) videoEl.style.filter = filter;
  const tintOp = Math.min(1, Math.max(0, Number(state.stageBgTintOpacity) || 0));
  layers.tint.style.background = state.stageBgTint || "#6C5CE0";
  layers.tint.style.opacity = tintOp;
  layers.tint.classList.toggle("on", tintOp > 0);

  // Chỉ tải module 3D khi có nền 3D. Lỗi module không chặn tải bio.
  const motion = type==="motion" && useImage;
  stage.classList.toggle("jh-motion-active", motion);
  const ratio=Number(state.stageBgMotion?.ratio);
  if(!motion || !state.stageBgMotion?.panorama)stage.classList.remove("jh-wide");
  else if(Number.isFinite(ratio) && ratio>=1.3) {
    stage.classList.add("jh-wide");
    stage.style.setProperty("--jh-banner-height",Math.max(38,Math.min(76,100/ratio)).toFixed(3)+"vw");
  }
  const stamp = stage._motionStamp = (stage._motionStamp || 0) + 1;
  if (motion) {
    loadMotionEngine().then(engine => {
      if(stage._motionStamp!==stamp)return;
      stage.classList.remove("jh-poster-only");
      return engine.apply(stage,layers.img,layers.tint,state,filter);
    }).catch(e => {
      if(stage._motionStamp!==stamp)return;
      window.JHUSHMotion?.stop(stage);
      stage.classList.add("jh-motion-active");
      stage.classList.toggle("jh-poster-only",state.stageBgMotion?.strength!==0);
      console.warn("J-HUSH dùng ảnh ghép dự phòng.",e.message);
    });
  } else {
    window.JHUSHMotion?.stop(stage);
    stage.classList.remove("jh-rendered","jh-poster-only","jh-motion-paused");
  }

  if (videoEl) {
    if (useVideo) {
      if (videoEl.dataset.src !== state.stageBgVideo) setVideoSource(videoEl, state.stageBgVideo);
      else playVideoWithFallback(videoEl);
    } else if (videoEl.dataset.src) {
      videoEl.pause();
      videoEl.removeAttribute("src");
      videoEl.load();
      delete videoEl.dataset.src;
      delete videoEl.dataset.cur;
      delete videoEl.dataset.token;
    }
  }
}

let motionModulePromise = null;
function loadMotionEngine() {
  if (window.JHUSHMotion) return Promise.resolve(window.JHUSHMotion);
  if (!motionModulePromise) {
    motionModulePromise = new Promise((resolve,reject) => {
      const js = document.createElement("script");
      js.src = "motion.js?v=welcome-47";
      js.async = true;
      const timeout=setTimeout(()=>{js.remove();reject(new Error("Tải nền 3D quá lâu."));},10000);
      js.onload = () => {
        clearTimeout(timeout);
        if(window.JHUSHMotion?.version==="4.7")resolve(window.JHUSHMotion);
        else reject(new Error("Module 3D không đúng phiên bản."));
      };
      js.onerror = () => {clearTimeout(timeout);js.remove();reject(new Error("Không tải được module 3D."));};
      document.head.appendChild(js);
    }).catch(err => {motionModulePromise = null;throw err;});
  }
  return motionModulePromise;
}

/* Khung trang có thể phóng to/thu nhỏ theo ý muốn — mọi phần tử con
   (ảnh bìa, avatar, chữ, hộp liên kết...) đều lấy theo cùng 1 hệ số này
   trong style.css nên luôn co giãn đồng bộ, không bị lệch tỉ lệ. */
function applyCardScale(target, state) {
  target.style.setProperty("--card-scale", state.cardScale || 1);
}

function applyFooterText(el, state) {
  if (!el) return;
  const text = state.footerText || "";
  if (el.isContentEditable) {
    if (document.activeElement !== el && el.textContent !== text) el.textContent = text;
  } else {
    el.textContent = text;
  }
}

function applyAvatar(avatar, state) {
  if (state.avatar) {
    avatar.style.setProperty("--avatar-image", `url(${state.avatar})`);
    avatar.classList.add("has-image");
  } else {
    avatar.style.removeProperty("--avatar-image");
    avatar.classList.remove("has-image");
  }
}

function applyCover(coverImg, state) {
  coverImg.classList.toggle("has-cover",!!state.cover);
  if (state.cover) {
    coverImg.style.setProperty("--cover-image", `url(${state.cover})`);
  } else {
    coverImg.style.removeProperty("--cover-image");
  }
}


/* Tạm dừng video nền khi người xem chuyển tab / khoá màn hình — đỡ tốn pin và
   tránh giật khi quay lại. */
document.addEventListener("visibilitychange", () => {
  const v = document.getElementById("stageBgVideo");
  if (!v || !v.dataset.src) return;
  if (document.hidden) v.pause(); else playVideoWithFallback(v);
});


/* ---------- Thẻ liên kết: dùng chung trang chỉnh sửa và trang công khai ---------- */
// Link gốc tương đối / http(s) / mailto / tel được phép; chặn URL chạy script.
function safeLinkUrl(value) {
  const raw = String(value || "").trim();
  if (!raw || /[\u0000-\u001f\u007f]/.test(raw)) return "";
  try {
    let normalized = raw;
    if (/^www\./i.test(raw) || /^[\w-]+(?:\.[\w-]+)+(?:[/:?#]|$)/.test(raw)) normalized = "https://" + raw;
    else if (!/^(?:https?:|mailto:|tel:|\/|\.\.?\/|#|\?)/i.test(raw)) return "";
    const u = new URL(normalized, document.baseURI);
    return /^(https?:|mailto:|tel:)$/.test(u.protocol) ? u.href : "";
  } catch (_) { return ""; }
}

function safeLinkImage(value) {
  const raw = String(value || "").trim();
  if (/^data:image\/(?:png|jpe?g|webp|gif|avif|bmp|svg\+xml);base64,[a-z0-9+/=]+$/i.test(raw)) return raw;
  if (!raw || /[\u0000-\u001f\u007f]/.test(raw)) return "";
  try {
    const u = new URL(raw, document.baseURI);
    return /^(https?:)$/.test(u.protocol) ? u.href : "";
  } catch (_) { return ""; }
}

function getLinkLayout(data) {
  // Dữ liệu cũ chưa có trường layout → giữ ảnh nhỏ như trước.
  return data.layout === "banner" ? "banner" : "compact";
}

function applyLinkImage(media, value, onError) {
  const img = media.querySelector(".link-image");
  const src = safeLinkImage(value);
  img.onload = null;
  img.onerror = null;
  if (!src) {
    img.removeAttribute("src");
    img.hidden = true;
    media.classList.remove("has-image");
    return false;
  }
  img.hidden = false;
  media.classList.add("has-image");
  img.onerror = () => {
    img.hidden = true;
    media.classList.remove("has-image");
    if (onError) onError();
  };
  img.src = src;
  return true;
}

// Nén ảnh thẻ liên kết trước khi lưu chung trong document site/data.
// Không sửa các ảnh đang tồn tại và không yêu cầu Firebase Storage.
async function prepareLinkImage(file, maxChars = 320000, maxDim = 1280, freezeAnimation = false) {
  if (!file || !/^image\//i.test(file.type)) throw new Error("Vui lòng chọn tệp ảnh hợp lệ.");
  if (file.size > 25 * 1024 * 1024) throw new Error("Ảnh vượt quá 25 MB. Hãy chọn ảnh nhỏ hơn.");
  if (maxChars < 8000) throw new Error("Kho dữ liệu gần đầy. Hãy dùng ảnh nhẹ hoặc link ảnh trực tiếp.");
  const asData = blob => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Không đọc được ảnh."));
    reader.readAsDataURL(blob);
  });
  const maxBytes = Math.floor((maxChars - 64) * 3 / 4);
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error("Không đọc được ảnh. Hãy chọn JPG, PNG, WebP hoặc GIF."));
      img.src = objectUrl;
    });
    const largest = Math.max(img.naturalWidth, img.naturalHeight);
    if (!largest || !img.naturalWidth || !img.naturalHeight) throw new Error("Ảnh không hợp lệ.");
    if (file.type === "image/gif" && !freezeAnimation) {
      if (file.size > maxBytes) throw new Error("GIF quá lớn. Hãy dùng link ảnh GIF trực tiếp.");
      return await asData(file);
    }
    // Tệp nhỏ, đúng kích cỡ giữ nguyên (không nén lại). Hạn chế số lần mã hoá ảnh lớn.
    if (!freezeAnimation && /^image\/(png|jpeg|webp|avif)$/.test(file.type) && largest <= maxDim && file.size <= Math.min(maxBytes, 100000)) {
      return await asData(file);
    }
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Trình duyệt không hỗ trợ xử lý ảnh.");
    const sizes = [...new Set([maxDim, Math.round(maxDim * .75), Math.round(maxDim * .5), Math.round(maxDim * .3)].map(v => Math.min(v, largest)))];
    for (const size of sizes) {
      const ratio = Math.min(size / largest, 1);
      canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.82, 0.62]) {
        // toBlob bất đồng bộ tránh toDataURL khoá giao diện và sinh nhiều chuỗi Base64 lớn.
        const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", quality));
        if (blob && blob.size <= maxBytes) return await asData(blob);
        if (blob && blob.type !== "image/webp") break; // browser cũ fallback PNG, giảm kích thước thay vì thử quality vô ích
      }
    }
    throw new Error("Không thể nén ảnh vừa dung lượng còn lại. Hãy dùng ảnh nhẹ hoặc link ảnh trực tiếp.");
  } finally { URL.revokeObjectURL(objectUrl); }
}

// Dấu phiên bản xác minh HTML và mã chạy cùng bản.
window.JHUSH_COMMON_BUILD = "welcome-47";
