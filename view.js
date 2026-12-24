(() => {
  "use strict";
  window.JHUSH_PAGE_BUILD = "stickers-51";
  const boot = window.__bioBoot;

  const $ = (id) => document.getElementById(id);
  const stage           = $("stage");
  const pageCard        = $("pageCard");
  const stageBgVideo    = $("stageBgVideo");
  const coverImg        = $("coverImg");
  const avatar          = $("avatar");
  const brandName       = $("brandName");
  const brandDesc       = $("brandDesc");
  const footerName      = $("footerName");
  const siteFooterText  = $("siteFooterText");
  const linksContainer  = $("linksContainer");
  const loadHint        = $("loadHint");
  const linkCardTemplate = $("linkCardTemplate");

  function buildLinkCard(data, node = linkCardTemplate.content.firstElementChild.cloneNode(true)) {
    node.style.setProperty("--card-color", data.color || "#6C5CE0");
    node.classList.remove("layout-banner", "layout-compact");
    node.classList.add("layout-" + getLinkLayout(data));

    const url = safeLinkUrl(data.url);
    if (url) { node.href = url; node.target = "_blank"; node.classList.remove("no-link"); }
    else {
      node.removeAttribute("href");
      node.removeAttribute("target");
      node.classList.add("no-link");
    }

    const mediaEl = node.querySelector(".link-media");
    const title = node.querySelector(".link-title");
    const desc = node.querySelector(".link-desc");
    const address = node.querySelector(".link-address");
    const body = node.querySelector(".link-body");
    title.textContent = String(data.title || "").trim();
    title.hidden = !title.textContent;
    desc.textContent = String(data.desc || "").trim();
    desc.hidden = !desc.textContent;
    address.hidden = !(url && data.showUrl === true);
    address.querySelector(".link-address-text").textContent = url ? String(data.url).trim() : "";
    body.hidden = title.hidden && desc.hidden && address.hidden;
    node.setAttribute("aria-label", title.textContent || desc.textContent || (url ? "Mở liên kết " + url : "Ảnh minh hoạ"));
    // Giữ nguyên ảnh đã tải ngay cả khi đổi chữ/URL, không tạo lại DOM hoặc tải lại ảnh.
    if (node._imageValue !== (data.image || null)) {
      node._imageValue = data.image || null;
      mediaEl.hidden = !applyLinkImage(mediaEl, data.image, () => {
        if (body.hidden) {
          title.textContent = node.href ? "Mở liên kết" : "Không tải được ảnh";
          title.hidden = false;
          body.hidden = false;
        }
        mediaEl.hidden = true;
        node.classList.remove("has-link-image");
      });
    }
    node.classList.toggle("has-link-image", !mediaEl.hidden);
    if (mediaEl.hidden && body.hidden && (url || data.image)) {
      title.textContent = url ? "Mở liên kết" : "Không tải được ảnh";
      title.hidden = false;
      body.hidden = false;
    }
    window.JHWelcome?.linkIcon(node, data, url);
    return node;
  }

  let previousState = null;
  let cards = new Map();
  let emptyMessage = null;
  const fields = ["title","desc","url","color","image","layout","showUrl"];
  function changed(before, after) {
    return !before || fields.some(k => before[k] !== after[k]);
  }
  let bioVisible=false;
  function render(state) {
    const prev = previousState;
    window.__bioState = state;
    if (prev) window.JHWelcome?.update(state);
    if (!prev || prev.avatar !== state.avatar) document.dispatchEvent(new CustomEvent("bio:render", { detail: state }));
    if (!prev || prev.brandName !== state.brandName) {
      brandName.textContent = state.brandName || "J-HUSH";
      footerName.textContent = state.brandName || "J-HUSH";
      document.title = state.brandName || "J-HUSH Bio";
      const letters=String(state.brandName||"J-HUSH").trim().split(/[\s_-]+/).filter(Boolean);
      $("avatarFallback").classList.toggle("jh-mark", /^j[ -]?hush$/i.test(state.brandName||"J-HUSH"));
      $("avatarFallback").textContent=letters.slice(0,2).map(part=>Array.from(part)[0]).join("").toUpperCase()||"JH";
    }
    if (!prev || prev.brandDesc !== state.brandDesc) brandDesc.textContent = state.brandDesc || "";
    try {
      if (!prev || prev.avatar !== state.avatar) applyAvatar(avatar, state);
      if (!prev || prev.cover !== state.cover) applyCover(coverImg, state);
    } catch (err) { console.warn("J-HUSH ảnh đầu trang", err); }
    try {
      if (!prev || ["stageBgType","stageBgColor","stageBgImage","stageBgLayout","stageBgFit","stageBgPositionX","stageBgPositionY","stageBgOverlay","stageBgVideo","stageBgTint","stageBgTintOpacity","stageBgHue","stageBgBright"].some(k => prev[k] !== state[k])) {
        if (state.stageBgType!=="video"||bioVisible)applyStageBackground(stage, null, state, stageBgVideo);
      }
    } catch (err) { console.warn("J-HUSH nền trang", err); }
    if (!prev || prev.cardScale !== state.cardScale) applyCardScale(stage, state);
    if (!prev || prev.footerText !== state.footerText) applyFooterText(siteFooterText, state);
    const links = Array.isArray(state.links) ? state.links.filter((data) => data && (String(data.title || "").trim() || String(data.desc || "").trim() || safeLinkUrl(data.url) || safeLinkImage(data.image))) : [];
    if (!prev) linksContainer.innerHTML = "";
    if (!links.length) {
      cards.forEach(({node}) => node.remove());
      cards.clear();
      if (!emptyMessage) {
        emptyMessage = document.createElement("p");
        emptyMessage.className = "load-hint";
        emptyMessage.textContent = "Chưa có liên kết nào.";
        linksContainer.appendChild(emptyMessage);
      }
      previousState = state;
      return;
    }
    if (emptyMessage) { emptyMessage.remove(); emptyMessage = null; }
    const next = new Map();
    const seen = new Set();
    links.forEach((data, index) => {
      let key = data.id ? "id:" + data.id : "index:" + index;
      if (seen.has(key)) key += ":" + index;
      seen.add(key);
      const old = cards.get(key);
      const node = old ? (changed(old.data, data) ? buildLinkCard(data, old.node) : old.node) : buildLinkCard(data);
      next.set(key, {node, data});
    });
    for (const [key, record] of cards) if (!next.has(key)) record.node.remove();
    let index = 0;
    next.forEach(({node}) => {
      const current = linksContainer.children[index];
      if (current !== node) linksContainer.insertBefore(node, current || null);
      index++;
    });
    cards = next;
    previousState = state;
  }

  /* Hiện khung xương "đang tải" (kiểu Facebook) cho tới khi có dữ liệu
     lần đầu, sau đó chuyển mượt sang nội dung thật. */
  let firstLoadDone = false;
  function markLoaded() {
    if (firstLoadDone) return;
    firstLoadDone = true;
    // Đợi 1 khung hình để trình duyệt kịp vẽ nội dung trước khi mờ dần khung xương
    pageCard.classList.add("is-loaded");
    if (boot) boot.ready();
    const showBio=()=>{
      if(bioVisible)return;
      bioVisible=true;
      if(window.__bioState?.stageBgType==="video")applyStageBackground(stage,null,window.__bioState,stageBgVideo);
      loadReviewsLater();
    };
    try {
      const close = window.JHWelcome?.open(window.__bioState, {onDone:showBio});
      if(close)return;
    } catch (err) { console.warn("Bỏ qua màn chào.",err); }
    showBio();
  }

  /* Phần Đánh giá chỉ bắt đầu tải KHI TRANG BIO ĐÃ HIỂN THỊ XONG (và trình duyệt rảnh),
     để hai phần không tranh băng thông và người xem không phải chờ lâu. */
  let reviewLoading = false, reviewScheduled = false, reviewCSS = null;
  const reviewTrigger = $("rvAvatarTrigger");
  function reviewLoadFailed() {
    reviewLoading = false;
    if ($("rvAvatarHint")) $("rvAvatarHint").textContent = "Chạm để tải lại đánh giá";
  }
  function loadReviewsLater(immediate = false) {
    const go = () => {
      if (reviewLoading || (reviewTrigger && reviewTrigger.dataset.reviewReady === "true")) return;
      reviewLoading = true;
      const loadScript = () => {
        const js = document.createElement("script");
        js.src = "reviews.js?v=avatar-score-33"; js.async = true;
        js.onerror = () => { js.remove(); reviewLoadFailed(); };
        js.onload = () => {
          if (reviewTrigger && reviewTrigger.dataset.reviewReady !== "true") {
            js.remove(); reviewLoadFailed();
          }
        };
        document.body.appendChild(js);
      };
      if (!reviewCSS) {
        reviewCSS = document.createElement("link");
        reviewCSS.rel = "stylesheet"; reviewCSS.href = "reviews.css?v=avatar-score-33";
        reviewCSS.onload = loadScript;
        reviewCSS.onerror = () => { reviewCSS.remove(); reviewCSS = null; reviewLoadFailed(); };
        document.head.appendChild(reviewCSS);
      } else loadScript();
    };
    if (immediate || (window.location && window.location.hash === "#danh-gia")) { go(); return; }
    if (reviewScheduled || reviewLoading) return;
    reviewScheduled = true;
    const idle = () => ("requestIdleCallback" in window) ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 400);
    setTimeout(idle, 600);
  }
  // Bấm avatar không cần chờ tác vụ tải nền.
  if (reviewTrigger) reviewTrigger.addEventListener("click", () => {
    if (reviewTrigger.dataset.reviewReady === "true") return;
    if (window.location.hash !== "#danh-gia") window.location.hash = "#danh-gia";
    $("rvAvatarHint").textContent = "Đang mở đánh giá…";
    loadReviewsLater(true);
  });

  /* Lắng nghe dữ liệu theo thời gian thực — hễ trang sửa lưu thay đổi,
     trang chính sẽ tự cập nhật ngay mà không cần tải lại trang. */
  let connectionStatus = null;
  let unsubscribe = null, initialTimer = null;
  let subscriptionId = 0;

  function showError(err, code) {
    console.error("J-HUSH tải trang", err);
    if (boot && !previousState) {
      const detail = code || err.code || "FIRESTORE_READ";
      const permission = detail === "permission-denied";
      boot.error(permission
        ? "Firebase không cho phép đọc dữ liệu trang chính. Kiểm tra cấu hình Firestore."
        : "Chưa tải được trang chính. Bấm Thử lại.", detail);
    } else if (!connectionStatus) {
      connectionStatus = document.createElement("button");
      connectionStatus.type = "button";
      connectionStatus.className = "tbtn small review-load-retry";
      connectionStatus.textContent = "Không cập nhật được dữ liệu — thử lại";
      connectionStatus.addEventListener("click", () => {
        connectionStatus.remove(); connectionStatus = null;
        subscribe();
      }, { once: true });
      $("realContent").appendChild(connectionStatus);
    }
  }

  function subscribe() {
    if (unsubscribe) { try { unsubscribe(); } catch (_) {} }
    const id = ++subscriptionId;
    clearTimeout(initialTimer);
    initialTimer = setTimeout(() => {
      if (id === subscriptionId && !previousState) showError(new Error("Quá thời gian đọc dữ liệu"), "DATA_TIMEOUT");
    }, 20000);
    try {
      unsubscribe = DOC_REF.onSnapshot(
        (snap) => {
          if (id !== subscriptionId) return;
          // Không dựng dữ liệu mặc định từ bộ nhớ đệm rỗng trước khi máy chủ trả lời.
          if (!snap.exists && snap.metadata && snap.metadata.fromCache) return;
          clearTimeout(initialTimer);
          if (connectionStatus) { connectionStatus.remove(); connectionStatus = null; }
          try {
            const state = readBio(snap.exists ? snap.data() : {});
            if (!snap.exists) { state.links = []; state.brandDesc = ""; }
            render(state);
            markLoaded();
          } catch (err) {
            showError(err, "VIEW_RENDER");
          }
        },
        (err) => {
          if (id !== subscriptionId) return;
          clearTimeout(initialTimer);
          showError(err);
        }
      );
    } catch (err) {
      clearTimeout(initialTimer);
      showError(err, "FIRESTORE_INIT");
    }
  }
  subscribe();

})();
