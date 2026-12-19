(() => {
  "use strict";
  window.JHUSH_PAGE_BUILD = "welcome-47";
  const boot = window.__bioBoot;
  const bootReady = () => { if (boot) boot.ready(); };

  /* ---------- DOM refs ---------- */
  const $ = (id) => document.getElementById(id);
  const loginOverlay    = $("loginOverlay");
  const loginEmail      = $("loginEmail");
  const loginPassword   = $("loginPassword");
  const btnLogin        = $("btnLogin");
  const loginError      = $("loginError");
  const btnLogout       = $("btnLogout");
  const appRoot         = $("app");
  const saveStatus      = $("saveStatus");

  const stage           = $("stage");
  const pageCard         = $("pageCard");
  const stageBgVideo     = $("stageBgVideo");
  const bgPanel          = $("bgPanel");
  const bgActiveHint     = $("bgActiveHint");
  const bgColorInput     = $("bgColorInput");
  const bgFileInput      = $("bgFileInput");
  const bgVideoInput     = $("bgVideoInput");
  const btnBg            = $("btnBg");
  const btnUploadBg      = $("btnUploadBg");
  const btnClearBg       = $("btnClearBg");
  const btnUseVideo      = $("btnUseVideo");
  const btnClearVideo    = $("btnClearVideo");
  const sizePanel        = $("sizePanel");
  const btnSize          = $("btnSize");
  const cardScaleInput   = $("cardScaleInput");
  const cardScaleValue   = $("cardScaleValue");
  const btnResetScale    = $("btnResetScale");
  const btnAddLink       = $("btnAddLink");
  const btnReset         = $("btnReset");
  const coverImg         = $("coverImg");
  const avatar           = $("avatar");
  const avatarFileInput  = $("avatarFileInput");
  const brandName        = $("brandName");
  const brandDesc        = $("brandDesc");
  const footerName       = $("footerName");
  const siteFooterText   = $("siteFooterText");
  const linksContainer   = $("linksContainer");
  const emptyState       = $("emptyState");
  const linkCardTemplate = $("linkCardTemplate");

  let state = defaultState();
  let ready = false, authEpoch = 0, loginBusy = false, logoutBusy = false, loadingAccount = null;
  let saveTimer = null, saveInFlight = null, saveWatch = null;
  const dirtyFields = new Set();
  let saveRetry = $("saveRetry");
  if (!saveRetry) {
    saveRetry = document.createElement("button");
    saveRetry.type = "button"; saveRetry.className = "tbtn small";
    saveRetry.textContent = "Lưu lại"; saveRetry.hidden = true;
    if (saveStatus && saveStatus.parentNode) saveStatus.parentNode.appendChild(saveRetry);
  }

  function setSaveStatus(text, retry = false) {
    if (saveStatus.textContent !== text) saveStatus.textContent = text;
    saveRetry.hidden = !retry;
  }

  // Gộp thay đổi, chỉ gửi trường đã sửa. Tối đa một yêu cầu đang ghi tại một thời điểm.
  // Không báo "Đã lưu" nếu trong lúc ghi đã có nội dung mới.
  function saveState(...keys) {
    if (!ready) return;
    (keys.length ? keys : Object.keys(state)).forEach((key) => dirtyFields.add(key));
    setSaveStatus("Đang lưu…");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flushSave, 240);
  }

  function flushSave() {
    clearTimeout(saveTimer);
    saveTimer = null;
    if (!ready || saveInFlight || !dirtyFields.size) return saveInFlight || Promise.resolve();
    const epoch = authEpoch;
    const fields = Array.from(dirtyFields);
    let patch;
    try {
      patch = JSON.parse(JSON.stringify(Object.fromEntries(fields.map(key => [key, state[key]]))));
    } catch (err) {
      setSaveStatus("Dữ liệu không hợp lệ — chưa lưu", true);
      return Promise.resolve();
    }
    fields.forEach(key => dirtyFields.delete(key));
    setSaveStatus("Đang lưu…");
    saveWatch = setTimeout(() => {
      if (epoch === authEpoch && saveInFlight) setSaveStatus("Đang chờ kết nối Firebase…", true);
    }, 5000);
    let succeeded = false;
    saveInFlight = Promise.resolve().then(() => {
      if (epoch !== authEpoch || !ready) throw new Error("Phiên đăng nhập đã đổi.");
      return DOC_REF.set(patch, { mergeFields: fields });
    })
      .then(() => { succeeded = true; })
      .catch(err => {
        if (epoch !== authEpoch) return;
        fields.forEach(key => dirtyFields.add(key));
        console.error("Lỗi lưu bio", err);
        setSaveStatus("Chưa lưu được — thử lại", true);
      })
      .finally(() => {
        if (epoch !== authEpoch) return;
        clearTimeout(saveWatch);
        saveInFlight = null;
        if (succeeded && dirtyFields.size) flushSave();
        else if (succeeded) setSaveStatus("Đã lưu ✓");
      });
    return saveInFlight;
  }

  saveRetry.addEventListener("click", async () => {
    if (saveInFlight) { setSaveStatus("Đang chờ Firebase phản hồi…", true); return; }
    if (dirtyFields.size) await flushSave();
    else if (window.RVAdmin && window.RVAdmin.waitForConfig) {
      const ok = await window.RVAdmin.waitForConfig();
      if (ok) setSaveStatus("Đã lưu ✓");
    }
  });
  window.addEventListener("online", () => { if (dirtyFields.size) flushSave(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && dirtyFields.size) flushSave(); });
  window.addEventListener("beforeunload", event => {
    if (!ready || (!dirtyFields.size && !saveInFlight)) return;
    flushSave();
    event.preventDefault();
    event.returnValue = "";
  });

  /* ---------- Hộp liên kết ---------- */
  function buildLinkCard(data) {
    const node = linkCardTemplate.content.firstElementChild.cloneNode(true);
    node.dataset.id = data.id;
    node.style.setProperty("--card-color", data.color || "#6C5CE0");

    const q = (selector) => node.querySelector(selector);
    const titleEl = q(".link-title");
    const descEl = q(".link-desc");
    const urlEl = q(".link-url");
    const urlError = q(".link-url-error");
    const mediaEl = q(".link-media");
    const mediaInput = q(".link-media-input");
    const colorInput = q(".link-color-input");
    const removeBtn = q(".link-remove");
    const layoutInput = q(".link-layout-select");
    const showUrlInput = q(".link-show-url-input");
    const clearImageBtn = q(".link-clear-image");
    const toggleImageUrl = q(".link-toggle-image-url");
    const imageUrlPanel = q(".link-image-url-panel");
    const imageUrlInput = q(".link-image-url");
    const imageStatus = q(".link-image-status");
    let imageRequest = 0;
    let busy = false;

    titleEl.value = data.title || "";
    descEl.value = data.desc || "";
    urlEl.value = data.url || "";
    colorInput.value = data.color || "#6C5CE0";
    showUrlInput.checked = data.showUrl === true;
    layoutInput.value = getLinkLayout(data);
    node.classList.add("layout-" + layoutInput.value);

    function message(el, text, error = false) {
      el.hidden = !text;
      el.textContent = text;
      el.classList.toggle("is-error", error);
    }
    function renderImage(value) {
      clearImageBtn.hidden = !value;
      clearImageBtn.disabled = false;
      applyLinkImage(mediaEl, value, () => {
        message(imageStatus, "Ảnh không tải được. Bạn có thể đổi hoặc bỏ ảnh.", true);
      });
      imageUrlInput.value = /^https?:/i.test(value || "") ? value : "";
    }
    function alive(request) {
      return request === imageRequest && node.isConnected && state.links.includes(data);
    }
    function setBusy(value) {
      busy = value;
      q(".link-pick-image").disabled = value;
      q(".link-apply-image-url").disabled = value;
      mediaEl.disabled = value;
    }
    function commitImage(value) {
      renderImage(value);
      updateLink(data.id, { image: value });
      message(imageStatus, value ? "Đã cập nhật ảnh." : "");
    }
    function imageBudget() {
      // Tính cả avatar, nền và các thẻ khác đang có; dự phòng overhead Firestore.
      const withoutOldImage = { ...state, links: state.links.map((link) => link === data ? { ...link, image: null } : link) };
      return Math.min(320000, 950000 - new TextEncoder().encode(JSON.stringify(withoutOldImage)).length);
    }
    function validateUrl() {
      const raw = urlEl.value.trim();
      const url = safeLinkUrl(raw);
      const invalid = !!raw && !url;
      message(urlError, invalid ? "Link chưa hợp lệ. Hãy nhập URL web, số điện thoại hoặc email dạng liên kết. Link đã lưu trước đó được giữ nguyên." : "", invalid);
      urlEl.setAttribute("aria-invalid", String(invalid));
      if (!invalid) updateLink(data.id, { url: raw });
    }
    renderImage(data.image);
    if (urlEl.value && !safeLinkUrl(urlEl.value)) message(urlError, "Link cũ chưa hợp lệ, hãy chỉnh lại.", true);

    titleEl.addEventListener("input", () => updateLink(data.id, { title: titleEl.value }));
    descEl.addEventListener("input", () => updateLink(data.id, { desc: descEl.value }));
    urlEl.addEventListener("input", validateUrl);
    showUrlInput.addEventListener("change", () => updateLink(data.id, { showUrl: showUrlInput.checked }));
    layoutInput.addEventListener("change", () => {
      node.classList.remove("layout-banner", "layout-compact");
      node.classList.add("layout-" + layoutInput.value);
      updateLink(data.id, { layout: layoutInput.value });
    });
    colorInput.addEventListener("input", () => {
      node.style.setProperty("--card-color", colorInput.value);
      updateLink(data.id, { color: colorInput.value });
    });

    const pickImage = () => { if (!busy) mediaInput.click(); };
    mediaEl.addEventListener("click", pickImage);
    q(".link-pick-image").addEventListener("click", pickImage);
    mediaInput.addEventListener("change", async () => {
      const file = mediaInput.files[0];
      mediaInput.value = "";
      if (!file) return;
      const request = ++imageRequest;
      setBusy(true);
      clearImageBtn.hidden = false;
      message(imageStatus, "Đang xử lý ảnh…");
      try {
        const image = await prepareLinkImage(file, imageBudget());
        if (alive(request)) {
          if (image.length > imageBudget()) throw new Error("Dữ liệu gần đầy. Hãy dùng link ảnh trực tiếp.");
          commitImage(image);
        }
      } catch (err) {
        if (alive(request)) message(imageStatus, err.message || "Không thể tải ảnh.", true);
      } finally {
        if (alive(request)) {
          setBusy(false);
          clearImageBtn.hidden = !data.image;
        }
      }
    });
    clearImageBtn.addEventListener("click", () => {
      ++imageRequest;
      setBusy(false);
      commitImage(null);
      imageUrlPanel.hidden = true;
      toggleImageUrl.setAttribute("aria-expanded", "false");
    });
    toggleImageUrl.addEventListener("click", () => {
      imageUrlPanel.hidden = !imageUrlPanel.hidden;
      toggleImageUrl.setAttribute("aria-expanded", String(!imageUrlPanel.hidden));
      if (!imageUrlPanel.hidden) imageUrlInput.focus();
    });
    q(".link-apply-image-url").addEventListener("click", async () => {
      const raw = imageUrlInput.value.trim();
      if (!/^https?:\/\//i.test(raw) || raw.length > 4096 || !safeLinkImage(raw)) {
        message(imageStatus, "Hãy nhập đường dẫn ảnh trực tiếp bắt đầu bằng https:// hoặc http://.", true);
        return;
      }
      const request = ++imageRequest;
      setBusy(true);
      clearImageBtn.hidden = false;
      message(imageStatus, "Đang kiểm tra ảnh…");
      try {
        await new Promise((resolve, reject) => {
          const probe = new Image();
          const timer = setTimeout(() => finish(false), 12000);
          function finish(ok) {
            clearTimeout(timer);
            probe.onload = probe.onerror = null;
            if (ok) resolve();
            else reject(new Error("Không tải được URL ảnh. Hãy kiểm tra link hoặc chọn ảnh từ máy."));
          }
          probe.onload = () => finish(true);
          probe.onerror = () => finish(false);
          probe.src = raw;
        });
        if (alive(request)) commitImage(raw);
      } catch (err) {
        if (alive(request)) message(imageStatus, err.message, true);
      } finally {
        if (alive(request)) {
          setBusy(false);
          clearImageBtn.hidden = !data.image;
        }
      }
    });

    removeBtn.addEventListener("click", () => {
      ++imageRequest;
      state.links = state.links.filter((l) => l.id !== data.id);
      node.remove();
      refreshEmptyState();
      saveState("links");
    });
    return node;
  }

  function updateLink(id, patch) {
    const link = state.links.find((l) => l.id === id);
    if (!link) return;
    if (Object.keys(patch).every(key => link[key] === patch[key])) return;
    Object.assign(link, patch);
    saveState("links");
  }

  function renderLinks() {
    linksContainer.innerHTML = "";
    state.links.forEach((data) => linksContainer.appendChild(buildLinkCard(data)));
    refreshEmptyState();
  }

  function refreshEmptyState() {
    emptyState.style.display = state.links.length === 0 ? "block" : "none";
  }

  /* ---------- Kéo thả để sắp xếp lại thứ tự liên kết ----------
     Giữ tay cầm (⋮⋮) rồi kéo: hộp đang kéo "nổi" lên trên (đổ bóng,
     phóng to nhẹ) và đi theo con trỏ/ngón tay; các hộp còn lại tự
     trượt sang chỗ trống mượt mà (kiểu FLIP). Dùng Pointer Events nên
     chạy tốt trên cả chuột lẫn cảm ứng (điện thoại/máy tính bảng). */
  function enableLinkReorder() {
    let draggingEl = null;
    let pointerId = null;
    let grabOffsetY = 0, frame = 0, latestY = 0;

    linksContainer.addEventListener("pointerdown", (e) => {
      if (draggingEl || !ready || (e.pointerType === "mouse" && e.button !== 0)) return;
      const handle = e.target.closest(".link-drag-handle");
      if (!handle) return;
      const card = handle.closest(".link-card");
      if (!card) return;
      e.preventDefault();

      draggingEl = card;
      pointerId = e.pointerId;
      handle.setPointerCapture(pointerId);

      const cardRect = card.getBoundingClientRect();
      grabOffsetY = e.clientY - cardRect.top;

      card.classList.add("is-dragging");
      linksContainer.classList.add("is-reordering");

      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerUp);
    });

    function onPointerMove(e) {
      if (!draggingEl || e.pointerId !== pointerId) return;
      latestY = e.clientY;
      if (!frame) frame = requestAnimationFrame(moveFrame);
    }

    function moveFrame() {
      frame = 0;
      if (!draggingEl) return;
      const containerTop = linksContainer.getBoundingClientRect().top;
      const desiredTop = latestY - grabOffsetY;
      const draggingMid = desiredTop + draggingEl.offsetHeight / 2;

      const siblings = Array.from(linksContainer.children).filter((el) => el !== draggingEl);

      // Tìm vị trí cần chèn tới dựa theo điểm giữa của các hộp khác
      let target = null;
      for (const sib of siblings) {
        const sibMid = containerTop + sib.offsetTop + sib.offsetHeight / 2;
        if (draggingMid < sibMid) { target = sib; break; }
      }
      const currentlyBefore = target ? target.previousElementSibling : linksContainer.lastElementChild;

      if (currentlyBefore !== draggingEl) {
        // FLIP: ghi lại vị trí cũ của các hộp sẽ bị dịch chuyển
        const firstTops = new Map();
        siblings.forEach((el) => firstTops.set(el, el.getBoundingClientRect().top));

        if (target) linksContainer.insertBefore(draggingEl, target);
        else linksContainer.appendChild(draggingEl);

        // Cho các hộp bị dịch trượt mượt từ vị trí cũ sang vị trí mới
        siblings.forEach((el) => {
          const firstTop = firstTops.get(el);
          const lastTop = el.getBoundingClientRect().top;
          const delta = firstTop - lastTop;
          if (delta) {
            el.style.transition = "none";
            el.style.transform = `translateY(${delta}px)`;
            requestAnimationFrame(() => {
              el.style.transition = "transform .2s ease";
              el.style.transform = "";
            });
          }
        });
      }

      // Hộp đang kéo luôn "nổi" theo đúng vị trí con trỏ, phóng to nhẹ
      const naturalTop = containerTop + draggingEl.offsetTop;
      draggingEl.style.transform = `translateY(${desiredTop - naturalTop}px) scale(1.025)`;
    }

    function onPointerUp(e) {
      if (!draggingEl || e.pointerId !== pointerId) return;
      if (frame) { cancelAnimationFrame(frame); moveFrame(); }
      const finishedEl = draggingEl;

      finishedEl.classList.remove("is-dragging");
      finishedEl.style.transform = "";
      linksContainer.classList.remove("is-reordering");

      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);

      // Đồng bộ lại thứ tự trong state theo đúng thứ tự hiện có trên DOM, rồi lưu
      const newOrder = Array.from(linksContainer.children)
        .map((el) => state.links.find((l) => l.id === el.dataset.id))
        .filter(Boolean);
      const changed = newOrder.some((v, i) => v !== state.links[i]);
      if (changed) { state.links = newOrder; saveState("links"); }

      draggingEl = null;
    }
  }

  /* ---------- Thanh công cụ: nền trang (màu / ảnh / hoạt ảnh) ---------- */
  const BG_TYPE_LABELS = { color: "Màu nền", image: "Ảnh nền tuỳ chỉnh", video: "Hoạt ảnh (video)", motion: "Hình nền 3D" };

  function refreshBgHint() {
    const type = state.stageBgType || "color";
    bgActiveHint.textContent = "Đang dùng: " + (BG_TYPE_LABELS[type] || BG_TYPE_LABELS.color);
  }

  let bgFrame = null;
  function updateStageBg(...fields) {
    if (bgFrame === null) bgFrame = requestAnimationFrame(() => {
      bgFrame = null;
      if(!ready)return;
      applyStageBackground(stage, bgColorInput, motionDraft ? motionState() : state, stageBgVideo);
      refreshBgHint();
    });
    saveState(...fields);
  }

  const bgLayoutPrefs={stageBgLayout:"full",stageBgFit:"cover",stageBgPositionX:50,stageBgPositionY:50,stageBgOverlay:.22};
  const bgLayoutFields={stageBgLayout:$("bgLayout"),stageBgFit:$("bgFit"),stageBgPositionX:$("bgPosX"),stageBgPositionY:$("bgPosY"),stageBgOverlay:$("bgOverlay")};
  function syncBgLayout(){
    const pct=(v,d,max=100)=>Number.isFinite(v)?Math.max(0,Math.min(max,v)):d;
    bgLayoutFields.stageBgLayout.value=state.stageBgLayout==="fade"?"fade":"full";
    bgLayoutFields.stageBgFit.value=state.stageBgFit==="contain"?"contain":"cover";
    bgLayoutFields.stageBgPositionX.value=pct(state.stageBgPositionX,50);
    bgLayoutFields.stageBgPositionY.value=pct(state.stageBgPositionY,50);
    bgLayoutFields.stageBgOverlay.value=Math.round(pct(state.stageBgOverlay,.22,.75)*100);
    $("bgPosXValue").value=bgLayoutFields.stageBgPositionX.value+"%";
    $("bgPosYValue").value=bgLayoutFields.stageBgPositionY.value+"%";
    $("bgOverlayValue").value=bgLayoutFields.stageBgOverlay.value+"%";
    bgLayoutFields.stageBgOverlay.disabled=bgLayoutFields.stageBgLayout.value==="fade";
    const url=String(state.stageBgImage||"");$("bgImageUrl").value=/^https:\/\//i.test(url)?url:"";
  }
  for(const [key,node] of Object.entries(bgLayoutFields))node.addEventListener(node.type==="range"?"input":"change",()=>{
    if(!ready)return;
    state[key]=node.type==="range"?Number(node.value)/(key==="stageBgOverlay"?100:1):node.value;
    $("bgPosXValue").value=bgLayoutFields.stageBgPositionX.value+"%";$("bgPosYValue").value=bgLayoutFields.stageBgPositionY.value+"%";$("bgOverlayValue").value=bgLayoutFields.stageBgOverlay.value+"%";
    bgLayoutFields.stageBgOverlay.disabled=bgLayoutFields.stageBgLayout.value==="fade";
    updateStageBg(key);
  });
  $("bgLayoutReset").addEventListener("click",()=>{if(!ready)return;Object.assign(state,bgLayoutPrefs);syncBgLayout();updateStageBg(...Object.keys(bgLayoutPrefs));});
  btnBg.addEventListener("click", () => {
    bgPanel.classList.toggle("open");
    if(bgPanel.classList.contains("open"))bgPanel.scrollTop=0;
    if(!bgPanel.classList.contains("open") && (motionDraft||motionBusy))cancelMotionDraft();
    sizePanel.classList.remove("open");
  });
  btnSize.addEventListener("click", () => {
    sizePanel.classList.toggle("open");
    if(motionDraft||motionBusy)cancelMotionDraft();
    bgPanel.classList.remove("open");
  });

  bgColorInput.addEventListener("input", () => {
    cancelMotionDraft(false);
    ++backgroundRequest;
    state.stageBgColor = bgColorInput.value;
    state.stageBgType = "color";
    updateStageBg("stageBgColor", "stageBgType");
    syncMotionControls();
  });

  let backgroundRequest = 0, avatarRequest = 0, coverRequest = 0;
  function mediaBudget(field) {
    const other = { ...state, [field]: null };
    if(field==="stageBgImage")other.stageBgMotion=null;
    return Math.min(320000, 950000 - new TextEncoder().encode(JSON.stringify(other)).length);
  }
  async function processMedia(file, field, token, current, callback) {
    if (!file || !ready) return;
    const epoch = authEpoch;
    const valid = () => ready && epoch === authEpoch && token === current();
    try {
      const image = await prepareLinkImage(file, mediaBudget(field), field === "avatar" ? 400 : 1280);
      if (!valid()) return;
      if (image.length > mediaBudget(field)) throw new Error("Dữ liệu gần đầy, hãy dùng ảnh nhẹ hoặc URL ảnh.");
      state[field] = image;
      callback();
    } catch (err) {
      if (valid()) window.alert(err.message || "Không thể xử lý ảnh.");
    }
  }
  btnUploadBg.addEventListener("click", () => bgFileInput.click());
  bgFileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    cancelMotionDraft();
    const request = ++backgroundRequest;
    processMedia(file, "stageBgImage", request, () => backgroundRequest, () => {
      state.stageBgType = "image";
      state.stageBgMotion = null;
      updateStageBg("stageBgImage", "stageBgType", "stageBgMotion");
      syncMotionControls();$("bgImageUrl").value="";$("bgUrlStatus").textContent="Đã tải ảnh nền toàn trang.";
    });
  });
  function validatedBgUrl(){
    const text=$("bgImageUrl").value.trim();
    if(!text||text.length>4000||!/^https:\/\//i.test(text)||/[\u0000-\u001f\u007f]/.test(text))throw new Error("Nhập đường dẫn HTTPS trực tiếp đến ảnh.");
    const u=new URL(text);if(u.protocol!=="https:"||u.username||u.password)throw new Error("Đường dẫn ảnh HTTPS không hợp lệ.");
    return u.href;
  }
  function verifyBgImage(url){
    return new Promise((resolve,reject)=>{
      const img=new Image();img.referrerPolicy="no-referrer";
      const done=(ok)=>{clearTimeout(timer);img.onload=img.onerror=null;ok?resolve():reject(new Error("Không tải được ảnh từ liên kết. Hãy dùng đường dẫn ảnh trực tiếp hoặc tải ảnh từ máy."));};
      const timer=setTimeout(()=>done(false),12000);
      img.onload=()=>done(img.naturalWidth>0&&img.naturalHeight>0);img.onerror=()=>done(false);img.src=url;
    });
  }
  $("btnUseBgUrl").addEventListener("click",async()=>{
    if(!ready)return;const status=$("bgUrlStatus");let url;
    try{url=validatedBgUrl();}catch(e){status.textContent=e.message;return;}
    cancelMotionDraft();const req=++backgroundRequest,epoch=authEpoch;
    status.textContent="Đang kiểm tra ảnh…";
    try{
      await verifyBgImage(url);if(!ready||req!==backgroundRequest||epoch!==authEpoch)return;
      state.stageBgImage=url;state.stageBgType="image";state.stageBgMotion=null;
      updateStageBg("stageBgImage","stageBgType","stageBgMotion");syncMotionControls();status.textContent="Đã áp dụng ảnh tĩnh toàn trang.";
    }catch(e){if(ready&&req===backgroundRequest&&epoch===authEpoch)status.textContent=e.message;}
  });
  btnClearBg.addEventListener("click", () => {
    cancelMotionDraft(false);
    ++backgroundRequest;
    state.stageBgImage = null; state.stageBgMotion = null;$("bgImageUrl").value="";$("bgUrlStatus").textContent="";
    if (["image","motion"].includes(state.stageBgType)) state.stageBgType = "color";
    updateStageBg("stageBgImage", "stageBgType", "stageBgMotion");
    syncMotionControls();
  });
  btnUseVideo.addEventListener("click", () => {
    const url = safeLinkUrl(bgVideoInput.value);
    if (!/^https?:/i.test(url)) { window.alert("Hãy nhập đường dẫn video HTTP(S) hợp lệ."); bgVideoInput.focus(); return; }
    cancelMotionDraft(false);
    ++backgroundRequest;
    state.stageBgVideo = url;
    state.stageBgType = "video";
    updateStageBg("stageBgVideo", "stageBgType");
    syncMotionControls();
  });
  btnClearVideo.addEventListener("click", () => {
    cancelMotionDraft(false);
    ++backgroundRequest;
    if (state.stageBgType === "video") state.stageBgType = "color";
    updateStageBg("stageBgType");
    syncMotionControls();
  });

  // Settings are kept local until Apply. Import, URL and login changes cancel stale work.
  let motionDraft=null, motionRequest=0, motionBusy=false, motionTestTimers=[], motionFrame=0;
  const motionEditor=$("motionEditor"),motionStatus=$("motionStatus");
  const previewNodes=Array.from($("motionPreview").querySelectorAll("img"));
  const inputs={strength:"motionStrength",drift:"motionDrift",period:"motionPeriod",depthSpread:"motionDepthSpread",
    light:"motionLight",shadow:"motionShadow",smoothness:"motionSmooth"};
  const slots=["Far","Mid","Near"];
  const slotUrls=new Map();
  function motionState(){
    return {...state,stageBgType:"motion",stageBgImage:motionDraft.src,stageBgMotion:motionDraft.map};
  }
  function stopMotionTest(){
    motionTestTimers.forEach(clearTimeout);motionTestTimers=[];
  }
  function hasSet(){
    const a=state.stageBgMotion?.cutLayers;
    return !!state.stageBgImage && Array.isArray(a) && a.length===3 &&
      a.every(v=>typeof v==="string" && /^data:image\/(png|webp|jpeg);base64,/i.test(v));
  }
  function syncMotionControls(){
    $("motionExisting").hidden=!hasSet();
    $("cutImport").textContent=hasSet() && !slotUrls.size?"Chọn bộ ảnh mới":"Ghép và xem thử";
    $("motionOff").hidden=state.stageBgType!=="motion" || !state.stageBgImage;
    if(motionDraft)return;
    if(!slotUrls.size && hasSet() && auth.currentUser)slots.forEach((k,i)=>showSlot(k,state.stageBgMotion.cutLayers[i]));
    else if(!slotUrls.size)slots.forEach(k=>showSlot(k,null));
    motionEditor.hidden=true;
    const m=state.stageBgMotion;
    motionStatus.textContent=state.stageBgType!=="motion"?"":!hasSet()?
      "Đang dùng ảnh ghép dự phòng. Chọn 3 ảnh để tạo chiều sâu.":
      m.strength===0?"Đã đặt cường độ bằng 0.":m.drift===0?"Chỉ chuyển động khi tương tác.":"Tự chuyển động khi mở trang.";
  }
  function setMotionBusy(value){
    motionBusy=value;
    for(const id of ["cutImport","motionExisting","motionApply","motionTest","motionReset","motionSensor","motionPanorama",...Object.values(inputs),...slots.map(k=>"cut"+k)])$(id).disabled=value;
    $("motionSensor").hidden=!window.DeviceOrientationEvent || window.isSecureContext===false || !(navigator.maxTouchPoints || matchMedia("(any-pointer: coarse)").matches);
  }
  function showSlot(k,url){
    const im=$("thumb"+k);
    im.hidden=!url;
    if(url)im.src=url;
    else im.removeAttribute("src");
    im.nextElementSibling.hidden=!!url;
  }
  function clearFiles(){
    for(const k of slots){
      $("cut"+k).value="";
      const url=slotUrls.get(k);
      if(url)URL.revokeObjectURL(url);
      showSlot(k,null);
    }
    slotUrls.clear();
  }
  function cancelMotionDraft(redraw=true,keepFiles=false){
    ++motionRequest;motionDraft=null;stopMotionTest();setMotionBusy(false);
    cancelAnimationFrame(motionFrame);motionFrame=0;
    if(!keepFiles)clearFiles();
    previewNodes.forEach(node=>node.removeAttribute("src"));
    if(redraw)applyStageBackground(stage,bgColorInput,state,stageBgVideo);
    syncMotionControls();
  }
  for(const k of slots)$("cut"+k).addEventListener("change",()=>{
    const f=$("cut"+k).files[0];
    if(motionDraft)cancelMotionDraft(true,true);
    $("cutImport").textContent="Ghép và xem thử";
    if(slotUrls.has(k))URL.revokeObjectURL(slotUrls.get(k));
    slotUrls.set(k,f?URL.createObjectURL(f):null);
    for(const key of slots)showSlot(key,slotUrls.get(key));
    motionStatus.textContent=slots.every(key=>slotUrls.get(key))?"Đã chọn đủ 3 ảnh. Bấm Ghép và xem thử.":"Chọn đủ ba lớp để ghép.";
  });
  function syncPreview(){
    const m=motionDraft.map,amount=8*m.strength/100*m.drift/100;
    $("motionPreview").style.setProperty("--jh-period",m.period+"s");
    previewNodes.forEach((node,i)=>{
      const z=.56+([.15,.55,1][i]-.56)*m.depthSpread/100;
      node.style.setProperty("--jh-swing",amount*z+"px");
    });
    for(const [key,id] of Object.entries(inputs)){
      $(id).value=m[key];
      $(id+"Value").value=m[key]+(key==="period"?" giây":"%");
    }
    $("motionPanorama").checked=m.panorama;
    $("motionPanorama").parentElement.hidden=!!m.ratio && m.ratio<1.3;
    $("motionInfo").textContent=m.strength===0?"Nền đứng yên. Tăng cường độ để bật lại.":
      m.drift===0?"Chỉ phản hồi thao tác. Tăng Tự chuyển động để nền tự chạy.":
      "Nền tự chạy khi mở trang. Người bật Giảm chuyển động có thể nhấn nút phát.";
  }
  function renderMotionDraft(){
    motionEditor.hidden=false;
    motionDraft.map.cutLayers.forEach((url,i)=>{
      previewNodes[i].src=url;
      showSlot(slots[i],url);
    });
    syncPreview();
    applyStageBackground(stage,bgColorInput,motionState(),stageBgVideo);
  }
  async function openDraft(existing){
    if(!ready || motionBusy)return;
    const files=slots.map(k=>$("cut"+k).files[0]);
    if(!existing && files.some(f=>!f)){motionStatus.textContent="Hãy chọn đủ 3 ảnh.";return;}
    const epoch=authEpoch,id=++motionRequest;
    const valid=()=>ready && epoch===authEpoch && id===motionRequest;
    ++backgroundRequest;
    setMotionBusy(true);stopMotionTest();
    motionStatus.textContent=existing?"Đang mở các lớp đã lưu…":"Đang ghép và nén ảnh…";
    try{
      const engine=await loadMotionEngine();
      if(!valid())return;
      if(existing){
        if(!hasSet() || !engine.validLayers(state.stageBgMotion.cutLayers))throw Error("Dữ liệu cũ thiếu lớp ảnh. Hãy chọn lại ba ảnh.");
        const current=engine.getInput(stage);
        if(current?.fallback && state.stageBgType==="motion")throw Error("Không mở được một lớp đã lưu. Hãy chọn lại ba ảnh.");
        clearFiles();
        motionDraft={src:state.stageBgImage,map:engine.normalize(state.stageBgMotion)};
      }else{
        const other={...state,stageBgImage:null,stageBgMotion:null};
        const budget=Math.min(800000,900000-new TextEncoder().encode(JSON.stringify(other)).length);
        const draft=await engine.importLayers(files,budget,valid);
        if(!valid())return;
        motionDraft=draft;
      }
      renderMotionDraft();
      motionStatus.textContent=(existing?"Đang chỉnh bản đã lưu":motionDraft.width+" × "+motionDraft.height+" px · "+Math.round(motionDraft.bytes/1024)+" KiB")+" · Chưa áp dụng";
    }catch(e){if(valid())motionStatus.textContent=e.message||"Không ghép được ảnh.";}
    finally{if(valid())setMotionBusy(false);}
  }
  $("cutImport").addEventListener("click",()=>{
    if(hasSet() && !slotUrls.size){$("cutFar").click();return;}
    openDraft(false);
  });
  $("motionExisting").addEventListener("click",()=>openDraft(true));
  function updateDraft(partial){
    if(!motionDraft || motionBusy)return;
    stopMotionTest();
    motionDraft.map={...motionDraft.map,...partial};
    syncPreview();
    if(!motionFrame)motionFrame=requestAnimationFrame(()=>{
      motionFrame=0;
      if(ready && motionDraft)applyStageBackground(stage,bgColorInput,motionState(),stageBgVideo);
    });
  }
  for(const [k,id] of Object.entries(inputs))$(id).addEventListener("input",()=>updateDraft({[k]:Number($(id).value)}));
  $("motionPanorama").addEventListener("change",()=>updateDraft({panorama:$("motionPanorama").checked}));
  previewNodes[0].addEventListener("load",()=>{
    if(motionDraft && !motionDraft.map.ratio){
      motionDraft.map.ratio=previewNodes[0].naturalWidth/previewNodes[0].naturalHeight;
      syncPreview();
    }
  });
  $("motionReset").addEventListener("click",()=>{
    if(motionDraft)updateDraft(window.JHUSHMotion.normalize({cutLayers:motionDraft.map.cutLayers,ratio:motionDraft.map.ratio,panorama:motionDraft.map.panorama}));
  });
  $("motionTest").addEventListener("click",()=>{
    if(!motionDraft || motionBusy)return;
    stopMotionTest();
    const move=(x,y)=>window.JHUSHMotion?.testMove(stage,x,y);
    if(!move(-.86,.5)){
      motionStatus.textContent="Chưa thể thử. Kiểm tra nút phát, cường độ và trạng thái ảnh.";return;
    }
    motionStatus.textContent="Đang thử hai hướng nghiêng · Chưa lưu";
    motionTestTimers=[setTimeout(()=>move(.86,-.5),850),setTimeout(()=>move(0,0),1700),
      setTimeout(()=>{motionStatus.textContent="Đã thử nghiêng. Bấm Áp dụng và lưu để cập nhật.";},2450)];
  });
  $("motionSensor").addEventListener("click",async()=>{
    const id=motionRequest;
    const ok=await window.JHUSHMotion?.enable(stage);
    if(id===motionRequest)motionStatus.textContent=ok?"Giữ máy cân bằng rồi nghiêng nhẹ.":"Cảm biến chưa khả dụng. Nền vẫn dùng chế độ đã chọn.";
  });
  $("motionCancel").addEventListener("click",()=>cancelMotionDraft());
  $("motionApply").addEventListener("click",()=>{
    if(!motionDraft || motionBusy || !ready)return;
    const status=window.JHUSHMotion?.getInput(stage);
    if(!status?.ready || status.fallback){motionStatus.textContent="Ba lớp chưa sẵn sàng. Hãy đợi ảnh tải xong hoặc chọn lại ảnh.";return;}
    const next=motionState();
    if(new TextEncoder().encode(JSON.stringify(next)).length>950000){motionStatus.textContent="Dữ liệu trang quá lớn. Hãy dùng ảnh nhẹ hơn.";return;}
    ++backgroundRequest;
    state.stageBgType="motion";state.stageBgImage=next.stageBgImage;state.stageBgMotion=next.stageBgMotion;
    $("bgImageUrl").value="";$("bgUrlStatus").textContent="";
    cancelMotionDraft(false);updateStageBg("stageBgType","stageBgImage","stageBgMotion");
    flushSave();
  });
  $("motionOff").addEventListener("click",()=>{
    if(!ready)return;
    ++backgroundRequest;
    cancelMotionDraft(false);state.stageBgType=state.stageBgImage?"image":"color";
    // Keep the last three layers available for an immediate switch back.
    updateStageBg("stageBgType");syncMotionControls();
  });
  $("closeBg").addEventListener("click",()=>{if(bgPanel.classList.contains("open")){btnBg.click();btnBg.focus();}});
  document.addEventListener("keydown",e=>{if(e.key==="Escape" && bgPanel.classList.contains("open"))$("closeBg").click();});
  const fitPanel=()=>document.documentElement.style.setProperty("--jh-bar",$("toolbar").offsetHeight+"px");
  if(window.ResizeObserver)new ResizeObserver(fitPanel).observe($("toolbar"));
  window.addEventListener("resize",fitPanel,{passive:true});
  btnBg.addEventListener("click",fitPanel);

  /* ---------- Chỉnh màu nền (phủ màu / đổi sắc / độ sáng) ---------- */
  const tintColorInput   = $("tintColorInput");
  const tintOpacityInput = $("tintOpacityInput");
  const hueInput         = $("hueInput");
  const brightInput      = $("brightInput");
  const btnResetTint     = $("btnResetTint");

  function syncTintControls() {
    tintColorInput.value   = state.stageBgTint || "#6C5CE0";
    tintOpacityInput.value = state.stageBgTintOpacity || 0;
    hueInput.value         = state.stageBgHue || 0;
    brightInput.value      = (state.stageBgBright == null) ? 1 : state.stageBgBright;
  }
  [tintColorInput, tintOpacityInput, hueInput, brightInput].forEach((el) => {
    el.addEventListener("input", () => {
      state.stageBgTint        = tintColorInput.value;
      state.stageBgTintOpacity = parseFloat(tintOpacityInput.value);
      state.stageBgHue         = parseFloat(hueInput.value);
      state.stageBgBright      = parseFloat(brightInput.value);
      updateStageBg("stageBgTint", "stageBgTintOpacity", "stageBgHue", "stageBgBright");
    });
  });
  btnResetTint.addEventListener("click", () => {
    state.stageBgTint = "#6C5CE0"; state.stageBgTintOpacity = 0;
    state.stageBgHue = 0; state.stageBgBright = 1;
    syncTintControls();
    updateStageBg("stageBgTint", "stageBgTintOpacity", "stageBgHue", "stageBgBright");
  });

  /* ---------- Kho nền trên Git: tự liệt kê ảnh/video mới commit ---------- */
  const bgRepoList     = $("bgRepoList");
  const btnRefreshRepo = $("btnRefreshRepo");
  const linkRepoAdd    = $("linkRepoAdd");
  linkRepoAdd.href = BG_REPO_GIT;
  let repoItems = [], repoLoaded = false, repoLoading = false;

  function renderRepoList() {
    bgRepoList.innerHTML = "";
    if (!repoItems.length) { bgRepoList.textContent = "Kho chưa có ảnh/video nào."; return; }
    repoItems.forEach((it) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "repo-item";
      const tag = document.createElement("span");
      tag.className = "repo-tag"; tag.textContent = it.kind === "video" ? "▶ video" : "🖼 ảnh";
      const nm = document.createElement("span");
      nm.className = "repo-name"; nm.textContent = it.name;
      b.append(tag, nm);
      const active = it.kind === "video"
        ? (state.stageBgType === "video" && state.stageBgVideo === it.url)
        : (state.stageBgType === "image" && state.stageBgImage === it.url);
      if (active) b.classList.add("active");
      b.addEventListener("click", () => {
        cancelMotionDraft(false);
        ++backgroundRequest;
        if (it.kind === "video") {
          state.stageBgVideo = it.url; state.stageBgType = "video"; bgVideoInput.value = it.url;
        } else {
          state.stageBgImage = it.url; state.stageBgType = "image"; state.stageBgMotion = null;$("bgImageUrl").value=it.url;
        }
        updateStageBg("stageBgType", it.kind === "video" ? "stageBgVideo" : "stageBgImage", ...(it.kind === "image" ? ["stageBgMotion"] : []));
        syncMotionControls();
        renderRepoList();
      });
      bgRepoList.appendChild(b);
    });
  }
  function loadRepoList(force) {
    if (repoLoading) return;
    repoLoading = true;
    btnRefreshRepo.disabled = true;
    bgRepoList.textContent = "Đang tải danh sách…";
    loadRepoBackgrounds(force)
      .then((items) => { repoItems = items; repoLoaded = true; renderRepoList(); })
      .catch(() => { repoLoaded = false; bgRepoList.textContent = "Không tải được danh sách. Bấm làm mới để thử lại."; })
      .finally(() => { repoLoading = false; btnRefreshRepo.disabled = false; });
  }
  btnBg.addEventListener("click", () => {
    if (bgPanel.classList.contains("open") && !repoLoaded) loadRepoList(false);
  });
  btnRefreshRepo.addEventListener("click", () => loadRepoList(true));

  /* ---------- Thanh công cụ: kích cỡ khung trang ----------
     Một hệ số duy nhất (--card-scale) điều khiển mọi kích thước bên trong
     (ảnh bìa, avatar, chữ, hộp liên kết) nên khung luôn co giãn đồng bộ. */
  function refreshScaleLabel() {
    cardScaleValue.textContent = Math.round((state.cardScale || 1) * 100) + "%";
  }
  cardScaleInput.addEventListener("input", () => {
    state.cardScale = parseFloat(cardScaleInput.value);
    applyCardScale(stage, state);
    refreshScaleLabel();
    saveState("cardScale");
  });
  btnResetScale.addEventListener("click", () => {
    state.cardScale = 1;
    cardScaleInput.value = "1";
    applyCardScale(stage, state);
    refreshScaleLabel();
    saveState("cardScale");
  });

  /* ---------- Chân trang phủ mờ (văn bản tuỳ chỉnh) ---------- */
  siteFooterText.addEventListener("input", () => {
    state.footerText = siteFooterText.textContent;
    saveState("footerText");
  });

  btnAddLink.addEventListener("click", () => {
    const data = { id: genId(), title: "", desc: "", url: "", color: "#6C5CE0", image: null, layout: "banner", showUrl: true };
    state.links.push(data);
    const card = buildLinkCard(data);
    linksContainer.appendChild(card);
    refreshEmptyState();
    saveState("links");
    card.scrollIntoView({ block: "nearest", behavior: "instant" });
    card.querySelector(".link-title").focus({ preventScroll: true });
  });

  btnReset.addEventListener("click", () => {
    if (!confirm("Xoá toàn bộ nội dung và làm lại từ đầu? (Áp dụng cho cả trang chính)")) return;
    ++backgroundRequest; ++avatarRequest; ++coverRequest;
    cancelMotionDraft(false);
    state = defaultState();
    welcomeEditor?.reset();
    initFromState();
    saveState();
  });

  coverImg.addEventListener("click", () => {
    const input = document.createElement("input");
    input.type = "file"; input.accept = "image/*";
    input.addEventListener("change", (e) => {
      const request = ++coverRequest;
      processMedia(e.target.files[0], "cover", request, () => coverRequest, () => {
        applyCover(coverImg, state);
        saveState("cover");
      });
    });
    input.click();
  });

  avatar.addEventListener("click", () => avatarFileInput.click());
  avatarFileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    const request = ++avatarRequest;
    processMedia(file, "avatar", request, () => avatarRequest, () => {
      applyAvatar(avatar, state);
      saveState("avatar");
    });
  });

  brandName.addEventListener("input", () => {
    state.brandName = brandName.textContent;
    footerName.textContent = brandName.textContent || "Tên Thương Hiệu";
    saveState("brandName");
  });
  brandDesc.addEventListener("input", () => {
    state.brandDesc = brandDesc.textContent;
    saveState("brandDesc");
  });

  /* ---------- Khởi tạo giao diện từ state đã tải ---------- */
  function initFromState() {
    brandName.textContent = state.brandName;
    brandDesc.textContent = state.brandDesc;
    footerName.textContent = state.brandName || "Tên Thương Hiệu";
    try { applyAvatar(avatar, state); applyCover(coverImg, state); }
    catch (err) { console.warn("J-HUSH ảnh đầu trang", err); }
    try { applyStageBackground(stage, bgColorInput, state, stageBgVideo); }
    catch (err) { console.warn("J-HUSH nền trang", err); }
    applyCardScale(stage, state);
    applyFooterText(siteFooterText, state);
    bgVideoInput.value = state.stageBgVideo || "";
    syncTintControls();
    syncBgLayout();
    cardScaleInput.value = state.cardScale || 1;
    refreshBgHint();
    syncMotionControls();
    refreshScaleLabel();
    renderLinks();
  }

  /* ---------- Tab "Trang bio | Đánh giá" + nạp trễ khu quản trị đánh giá ---------- */
  let rvLoading = null, rvCss = null;
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src; s.onload = resolve; s.onerror = () => reject(new Error("Không tải được " + src));
      document.body.appendChild(s);
    });
  }
  function loadReviewAdmin(immediate) {
    const go = () => {
      if (!ready || !auth.currentUser) return;
      if (!rvLoading) {
        if (!rvCss) {
          rvCss = document.createElement("link"); rvCss.rel = "stylesheet";
          rvCss.href = "reviews.css?v=avatar-score-33"; document.head.appendChild(rvCss);
        }
        rvLoading = (window.RV ? Promise.resolve() : loadScript("reviews.js?v=avatar-score-33"))
          .then(() => loadScript("reviews-admin.js?v=stable-3"))
          .then(() => { if (!window.RVAdmin) throw new Error("Không khởi tạo được phần đánh giá."); })
          .catch((e) => {
            console.error(e); rvLoading = null;
            const root = $("rvAdmin");
            root.textContent = "Không tải được phần đánh giá. ";
            const retry = document.createElement("button");
            retry.className = "tbtn"; retry.type = "button"; retry.textContent = "Thử lại";
            retry.addEventListener("click", () => { retry.disabled = true; loadReviewAdmin(true); });
            root.appendChild(retry);
          });
      }
      rvLoading.then(() => { if (window.RVAdmin && auth.currentUser) window.RVAdmin.start(); });
    };
    if (immediate) go();
    else setTimeout(() => {
      if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 2500 });
      else go();
    }, 2200);
  }
  const welcomeEditor=window.JHWelcomeEditor?.create({
    getState:()=>state,
    save:async next=>{
      if(!ready || !auth.currentUser)throw Error("Hãy đăng nhập lại.");
      const epoch=authEpoch;
      state.welcome=next;
      saveState("welcome");
      await flushSave();
      while(epoch===authEpoch && saveInFlight)await saveInFlight;
      if(epoch!==authEpoch || dirtyFields.has("welcome"))throw Error("Chưa lưu được. Kiểm tra kết nối rồi bấm Lưu lại.");
    }
  });
  const tabs=Array.from(document.querySelectorAll("#mainTabs .tab"));
  const hashes={welcome:"#man-chao",reviews:"#danh-gia",bio:"#bio"};
  function showTab() {
    if(!ready)return;
    const tab=Object.keys(hashes).find(k=>hashes[k]===location.hash)||"bio";
    tabs.forEach(b=>{
      b.classList.toggle("active",b.dataset.tab===tab);
      b.setAttribute("aria-selected",String(b.dataset.tab===tab));
    });
    document.body.classList.toggle("tab-reviews",tab==="reviews");
    document.body.classList.toggle("tab-welcome",tab==="welcome");
    if(motionDraft||motionBusy)cancelMotionDraft();
    bgPanel.classList.remove("open");sizePanel.classList.remove("open");
    $("welcomePage").hidden=tab!=="welcome";
    $("weMissing").hidden=!!welcomeEditor;
    welcomeEditor?.show(tab==="welcome");
    if(tab==="reviews"){
      loadReviewAdmin(true);
      if(rvLoading)rvLoading.then(()=>{if(window.RVAdmin)window.RVAdmin.onShow();});
    }else if(window.RVAdmin)window.RVAdmin.onShow();
  }
  tabs.forEach(btn=>btn.addEventListener("click",()=>{
    if(!ready)return;
    const hash=hashes[btn.dataset.tab];
    if(location.hash!==hash)history.pushState(null,"",hash);
    showTab();
    window.scrollTo({top:0,behavior:"instant"});
  }));
  window.addEventListener("hashchange",showTab);

  /* ---------- Đăng nhập / đăng xuất ---------- */
  btnLogin.addEventListener("click", doLogin);
  loginPassword.addEventListener("keydown", (e) => { if (e.key === "Enter") doLogin(); });

  function explainAuthError(err) {
    const code = String(err && err.code || "");
    if (code === "auth/network-request-failed") return "Không kết nối được Firebase Auth. Kiểm tra mạng rồi thử lại.";
    if (code === "auth/invalid-email") return "Email không đúng định dạng.";
    if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") return "Email hoặc mật khẩu không đúng.";
    if (code === "auth/operation-not-allowed") return "Firebase chưa bật đăng nhập Email/Mật khẩu.";
    if (code === "auth/user-disabled") return "Tài khoản đã bị vô hiệu hóa.";
    if (code === "auth/too-many-requests") return "Đăng nhập quá nhiều lần. Hãy thử lại sau.";
    return "Không đăng nhập được" + (code ? " (" + code + ")" : "") + ".";
  }
  async function doLogin() {
    if (loginBusy || btnLogin.disabled) return;
    if (auth.currentUser && !ready) { await loadAccount(auth.currentUser); return; }
    const email = loginEmail.value.trim();
    if (!email || !loginPassword.value) { loginError.textContent = "Nhập email và mật khẩu trước khi đăng nhập."; return; }
    loginError.textContent = "";
    loginBusy = true;
    btnLogin.disabled = true;
    btnLogin.textContent = "Đang đăng nhập…";
    const watch = setTimeout(() => {
      if (loginBusy) loginError.textContent = "Firebase Auth đang phản hồi chậm. Nếu chờ quá lâu, tải lại trang rồi thử lại.";
    }, 12000);
    try {
      const credential = await auth.signInWithEmailAndPassword(email, loginPassword.value);
      // Auth observer thường thực hiện việc tải. Nếu observer đến muộn, dùng kết quả đăng nhập thật.
      if (!ready && !loadingAccount && credential && credential.user && auth.currentUser) loadAccount(credential.user);
    } catch (err) {
      loginError.textContent = explainAuthError(err);
      console.error("J-HUSH auth", err);
    } finally {
      clearTimeout(watch);
      loginBusy = false;
      if (!auth.currentUser) {
        btnLogin.disabled = false;
        btnLogin.textContent = "Đăng nhập";
      }
    }
  }

  btnLogout.addEventListener("click", async () => {
    if (logoutBusy) return;
    logoutBusy = true;
    btnLogout.disabled = true;
    appRoot.inert = true;
    try {
      // Chờ ghi dữ liệu hiện tại, kể cả thay đổi được xếp sau một lần ghi cũ.
      const queue = async () => {
        while (dirtyFields.size || saveInFlight) {
          await flushSave();
          if (!saveInFlight && dirtyFields.size) return false;
        }
        return window.RVAdmin && window.RVAdmin.waitForConfig ? await window.RVAdmin.waitForConfig() : true;
      };
      let timeout;
      const saved = await Promise.race([queue(), new Promise(resolve => { timeout = setTimeout(() => resolve(false), 6000); })]);
      clearTimeout(timeout);
      if (!saved) {
        setSaveStatus("Chưa lưu xong. Hãy thử lại trước khi đăng xuất.", true);
        return;
      }
      await auth.signOut();
    } catch (err) {
      console.error(err);
      setSaveStatus("Không đăng xuất được — thử lại");
    } finally {
      logoutBusy = false;
      btnLogout.disabled = false;
      appRoot.inert = !ready;
    }
  });

  enableLinkReorder();

  async function loadAccount(user) {
    if (loadingAccount && loadingAccount.uid === user.uid) return;
    btnLogin.disabled = true;
    const epoch = ++authEpoch;
    loadingAccount = {uid: user.uid, epoch};
    ready = false;
    appRoot.inert = true;
    loginOverlay.classList.add("hidden");
    appRoot.classList.remove("app-hidden");
    pageCard.classList.remove("is-loaded");
    setSaveStatus("Đang tải dữ liệu…");
    if (boot) boot.wait("Đang đọc dữ liệu quản trị", 22000);
    try {
      let timer;
      const snap = await Promise.race([DOC_REF.get(), new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Quá thời gian tải dữ liệu.")), 20000);
      })]).finally(() => clearTimeout(timer));
      if (epoch !== authEpoch || !auth.currentUser) return;
      if (!snap.exists && snap.metadata && snap.metadata.fromCache) {
        throw new Error("Chưa xác minh được tài liệu site/data trên máy chủ.");
      }
      state = { ...defaultState(), ...(snap.exists ? snap.data() : {}) };
      if (!Array.isArray(state.links)) state.links = [];
      const linkIds = new Set();
      state.links = state.links.filter(v => v && typeof v === "object").map(v => {
        let id = typeof v.id === "string" && v.id && !linkIds.has(v.id) ? v.id : genId();
        linkIds.add(id);
        return { ...v, id };
      });
      initFromState();
      ready = true;
      welcomeEditor?.reset();
      showTab();
      appRoot.inert = false;
      pageCard.classList.add("is-loaded");
      setSaveStatus("");
      bootReady();
      loadReviewAdmin(false);
    } catch (err) {
      if (epoch !== authEpoch) return;
      console.error(err);
      appRoot.classList.add("app-hidden");
      loginOverlay.classList.remove("hidden");
      bootReady();
      const code = err && err.code;
      loginError.textContent = code === "permission-denied"
        ? "Đăng nhập được nhưng Firebase từ chối đọc site/data. Kiểm tra Firestore Rules hiện tại."
        : "Đăng nhập được nhưng chưa tải được dữ liệu: " + (code || String(err.message || "Lỗi kết nối")) + ". Bấm Tải lại dữ liệu.";
      btnLogin.textContent = "Tải lại dữ liệu";
      btnLogin.disabled = false;
    } finally {
      if (loadingAccount && loadingAccount.epoch === epoch) loadingAccount = null;
    }
  }
  auth.onAuthStateChanged((user) => {
    if (user) loadAccount(user);
    else {
      ++authEpoch;
      ready = false;
      cancelMotionDraft(false);
      stage._motionStamp = (stage._motionStamp || 0) + 1;
      if(window.JHUSHMotion)window.JHUSHMotion.stop(stage);
      loadingAccount = null;
      dirtyFields.clear();
      clearTimeout(saveTimer);
      clearTimeout(saveWatch);
      saveInFlight = null;
      appRoot.inert = true;
      appRoot.classList.add("app-hidden");
      loginOverlay.classList.remove("hidden");
      loginPassword.value = "";
      btnLogin.textContent = "Đăng nhập";
      btnLogin.disabled = false;
      pageCard.classList.remove("is-loaded");
      bootReady();
      document.body.classList.remove("tab-reviews","tab-welcome");
      $("welcomePage").hidden=true;welcomeEditor?.show(false);
      if (window.RVAdmin) window.RVAdmin.stop();
    }
  }, (err) => {
    console.error("J-HUSH auth observer", err);
    appRoot.inert = true;
    appRoot.classList.add("app-hidden");
    loginOverlay.classList.remove("hidden");
    loginError.textContent = "Không khởi tạo được đăng nhập Firebase (" + (err.code || "auth-init") + ").";
    btnLogin.disabled = true;
    if (boot) boot.error("Không khởi tạo được Firebase Auth. Bấm thử lại.", err.code || "AUTH_INIT");
  });

})();
