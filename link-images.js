// Hai vùng ảnh của một liên kết. Mỗi vùng tự quản lý yêu cầu đọc tệp và kiểm tra URL.
function bindLinkImages(node, data, getState, update, isCurrent) {
  const show = node.querySelector(".link-show-banner");
  const top = node.querySelector(".link-banner-editor");
  const label = node.querySelector(".link-banner-text");
  top.id = "link-banner-" + genId();
  show.setAttribute("aria-controls", top.id);
  const syncTop = () => {
    show.checked = !!data.showBanner;
    top.hidden = !show.checked;
    label.textContent = data.bannerImage ? "Hiện ảnh phía trên" : "Thêm ảnh phía trên";
  };
  show.addEventListener("change", () => {
    update({showBanner: show.checked});
    syncTop();
  });
  syncTop();

  for (const slot of node.querySelectorAll("[data-slot]")) {
    const key = slot.dataset.slot;
    const small = key === "image";
    const find = sel => slot.querySelector(sel);
    const media = find(".link-media");
    const file = find(".link-media-input");
    const pick = find(".link-pick-image");
    const clear = find(".link-clear-image");
    const toggle = find(".link-toggle-image-url");
    const panel = find(".link-image-url-panel");
    const url = find(".link-image-url");
    const apply = find(".link-apply-image-url");
    const status = find(".link-image-status");
    let ticket = 0;

    function message(text = "", error = false) {
      status.textContent = text;
      status.hidden = !text;
      status.classList.toggle("is-error", error);
    }
    function render() {
      const value = data[key];
      clear.hidden = !value;
      pick.textContent = (value ? "Đổi " : "Chọn ") + (small ? "ảnh nhỏ" : "ảnh trên");
      applyLinkImage(media, value, () => message("Ảnh không tải được. Hãy đổi hoặc bỏ ảnh.", true));
      url.value = /^https?:/i.test(value || "") ? value : "";
    }
    function busy(on) {
      media.disabled = pick.disabled = apply.disabled = url.disabled = on;
      clear.hidden = !on && !data[key];
      clear.textContent = on ? "Hủy" : (small ? "Bỏ ảnh nhỏ" : "Bỏ ảnh trên");
    }
    function showPanel(open) {
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      if (open) url.focus();
    }
    function commit(value) {
      update({[key]: value});
      render();
      if (!small) syncTop();
      showPanel(false);
      message();
    }
    function budget() {
      const state = getState();
      // Chỉ trừ ảnh đang thay. Vẫn tính cả ảnh kia và các thẻ khác.
      const links = state.links.map(link => link === data ? {...link, [key]: null} : link);
      return 950000 - new TextEncoder().encode(JSON.stringify({...state, links})).length;
    }
    async function load(task, text) {
      const request = ++ticket;
      const active = () => request === ticket && node.isConnected && isCurrent();
      busy(true);
      message(text);
      try {
        const value = await task();
        if (!active()) return;
        if (new TextEncoder().encode(JSON.stringify(value)).length > budget()) {
          throw new Error("Dữ liệu gần đầy. Hãy dùng ảnh nhẹ hơn hoặc link ảnh trực tiếp.");
        }
        commit(value);
      } catch (err) {
        if (active()) message(err.message || "Không thể thêm ảnh.", true);
      } finally {
        if (active()) busy(false);
      }
    }

    render();
    media.onclick = pick.onclick = () => file.click();
    file.addEventListener("change", () => {
      const selected = file.files[0];
      file.value = "";
      if (!selected) return;
      load(() => prepareLinkImage(selected, Math.min(budget(), small ? 110000 : 320000),
        small ? 384 : 1280), "Đang xử lý ảnh…");
    });
    clear.addEventListener("click", () => {
      ++ticket;
      if (pick.disabled) {
        busy(false);
        render();
        message();
      } else {
        commit(null);
      }
    });
    toggle.addEventListener("click", () => showPanel(panel.hidden));
    url.addEventListener("keydown", event => {
      if (event.key === "Enter") { event.preventDefault(); apply.click(); }
    });
    apply.addEventListener("click", () => {
      const raw = url.value.trim();
      if (!/^https?:\/\//i.test(raw) || raw.length > 4096 || !safeLinkImage(raw)) {
        message("Hãy nhập đường dẫn ảnh trực tiếp bắt đầu bằng https:// hoặc http://.", true);
        return;
      }
      load(() => new Promise((resolve, reject) => {
        const probe = new Image();
        const timer = setTimeout(() => finish(false), 12000);
        function finish(ok) {
          clearTimeout(timer);
          probe.onload = probe.onerror = null;
          if (ok) resolve(raw);
          else reject(new Error("Không tải được ảnh. Hãy kiểm tra link hoặc chọn ảnh từ máy."));
        }
        probe.onload = () => finish(true);
        probe.onerror = () => finish(false);
        probe.src = raw;
      }), "Đang kiểm tra ảnh…");
    });
  }
}
