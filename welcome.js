/* Màn chào chung cho trang công khai và khung xem trước. */
(() => {
  "use strict";
  const defaultURL = "https://huyvu201226-commits.github.io/N-n-ng/video.mp4";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const phone = matchMedia("(any-pointer: coarse)");
  const str = (s,n) => typeof s === "string" ? Array.from(s.trim()).slice(0,n).join("") : "";
  const pct = (x,d) => Number.isFinite(x) ? Math.max(0,Math.min(100,Math.round(x))) : d;
  function mediaURL(s) {
    try {
      if (typeof s !== "string" || s.length > 2048) return "";
      const u = new URL(s.trim());
      if (u.protocol !== "https:" || u.username || u.password) return "";
      if (u.hostname === "github.com" || u.hostname === "www.github.com") {
        const m = u.pathname.match(/^\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+)$/);
        if (!m) return "";
        u.hostname = "raw.githubusercontent.com";
        u.pathname = "/"+m[1]+"/"+m[2]+"/"+m[3];
        u.search = "";
      }
      u.hash = "";
      return /\.(mp4|webm|jpe?g|png|webp|gif|avif)$/i.test(u.pathname) ? u.href : "";
    } catch (_) { return ""; }
  }
  function normalize(raw) {
    const s = raw || {};
    return {
      enabled:s.enabled!==false, tilt:s.tilt!==false,
      name:str(s.name,40), label:str(s.label,42)||"Chạm để tiếp tục",
      url:s.url==null ? defaultURL : mediaURL(s.url),
      accent:/^#[a-f0-9]{6}$/i.test(s.accent) ? s.accent : "#63e8ff",
      dim:pct(s.dim,48), focus:pct(s.focus,50),
      effect:["orbit","spark","quiet"].includes(s.effect) ? s.effect : "orbit"
    };
  }
  function title(config,brand) {
    const text=str(brand,40);
    return config.name || (text && text!=="Tên Thương Hiệu" ? text : "J-HUSH");
  }
  let serial=0;
  // Chữ ký J-HUSH vẽ bằng đường vector để giữ nét trên mọi mật độ điểm ảnh.
  function signature(id) {
    return `<svg class="jw-sign" viewBox="0 0 613 106" fill="none" aria-hidden="true">
      <defs><linearGradient id="jwInk${id}" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#fff"/><stop offset=".54" stop-color="#fbfdff"/><stop offset="1" stop-color="#c6dcf7"/>
      </linearGradient></defs>
      <g transform="translate(23 4) skewX(-12)" fill="url(#jwInk${id})">
        <path d="M26 0H94V70L67 98H0V76H54L66 64V22H4Z"/>
        <path fill="var(--jw-color)" d="M93 60L111 39H151L133 60Z"/>
        <path id="jwH${id}" d="M152 0H180V37H221V0H249V98H221V60H180V98H152Z"/>
        <path d="M261 0H289V69L295 76H324L331 69V0H359V76L337 98H283L261 76Z"/>
        <path d="M393 0H466L445 22H402L396 28V38H446L463 55V77L442 98H363L385 76H430L436 70V60H385L369 44V23Z"/>
        <use href="#jwH${id}" x="323"/>
      </g></svg>`;
  }
  function artwork(id) {
    return `<svg class="jw-orbit" aria-hidden="true" viewBox="0 0 820 352" fill="none">
      <defs>
        <linearGradient id="jwComet${id}" x1="0" x2="1">
          <stop stop-color="var(--jw-color)" stop-opacity="0"/><stop offset=".28" stop-color="var(--jw-color)" stop-opacity=".25"/>
          <stop offset=".84" stop-color="var(--jw-color)"/><stop offset=".98" stop-color="white"/>
        </linearGradient>
        <g id="jwArc${id}">
          <path d="M90 263C212 115 730 -25 777 47C791 68 765 107 707 145C755 105 788 71 774 49C730 -17 218 116 90 263Z" fill="url(#jwComet${id})"/>
          <path d="M300 119C548 17 723 7 766 26M643 174Q778 96 766 61" stroke="var(--jw-color)" opacity=".45" stroke-width=".9"/>
        </g>
      </defs>
      <use href="#jwArc${id}"/><use href="#jwArc${id}" transform="rotate(180 410 176)"/>
    </svg><i class="jw-star jw-leading"></i><i class="jw-star jw-tail"></i>`;
  }
  function scene(root, config, brand, report = ()=>{}, interactive=false) {
    const id=++serial;
    root.classList.add("jw");
    root.innerHTML=`<div class="jw-sky" aria-hidden="true"></div>
      <div class="jw-media" aria-hidden="true"></div><div class="jw-shade" aria-hidden="true"></div>
      <div class="jw-dust" aria-hidden="true"></div>
      <div class="jw-lockup"><div class="jw-swirl">${artwork(id)}</div>
        <div class="jw-mark">${signature(id)}<span class="jw-name"></span></div>
      </div>
      <div class="jw-action"><span class="jw-caption"></span>
        <svg class="jw-phone" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" aria-hidden="true">
          <rect x="6" y="2.3" width="12" height="19.4" rx="2.5"/><path d="M11 18.7h2M3.4 8q-3 4 0 8M20.6 8q3 4 0 8"/></svg>
        <svg class="jw-arrow" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 12h17m-7-7 7 7-7 7"/></svg>
      </div>`;
    const q=sel=>root.querySelector(sel);
    const media=q(".jw-media"), text=q(".jw-name"), mark=q(".jw-sign");
    let current, name="", asset, cleared=false;
    const dust=q(".jw-dust");
    for(let i=1;i<=45;i++) {
      const p=document.createElement("i");
      p.style.cssText="left:"+((i*71.97)%100)+"%;top:"+((i*i*12.7+i*61.3)%99)+"%;--d:"+(-i*.618)+"s";
      if(i%9===0)p.className="jw-star";
      dust.append(p);
    }
    function drop() {
      const old=asset;
      asset=null;
      if (!old)return;
      old.onplaying=old.onerror=old.onload=null;
      old.remove();
      if(old.tagName==="VIDEO") {
        old.pause();old.removeAttribute("src");old.load();
      }
    }
    function play(el) {
      if(document.hidden || reduce.matches || cleared || el!==asset)return;
      try {
        el.play()?.catch(()=>{if(asset===el && !document.hidden && el.paused)report("blocked");});
      }catch(_){report("blocked");}
    }
    function load() {
      drop();
      const url=current.url;
      if(!url)return report("art");
      const movie=/\.(mp4|webm)(?:$|[?])/i.test(new URL(url).pathname);
      if(reduce.matches && (movie||/\.gif$/i.test(new URL(url).pathname)))return report("reduced");
      report("loading");
      const el=asset=document.createElement(movie?"video":"img");
      el.referrerPolicy="no-referrer";
      el.onerror=()=>{if(asset===el){drop();report("error");}};
      const reveal=()=>{if(asset===el){el.classList.add("jw-ready");report("ok");}};
      if(movie) {
        el.muted=el.defaultMuted=true;el.loop=el.playsInline=true;
        el.disablePictureInPicture=true;el.setAttribute("playsinline","");el.onplaying=reveal;
        el.setAttribute("muted","");el.tabIndex=-1;
      }else{el.alt="";el.draggable=false;el.onload=reveal;}
      media.append(el);el.src=url;
      if(movie)play(el);
    }
    function fit() {
      if (text.hidden || !root.clientWidth) return;
      const box=q(".jw-mark");
      text.style.fontSize="64px";
      const scale=Math.min(1.65,box.clientWidth/Math.max(1,text.scrollWidth),root.clientHeight*.17/Math.max(1,text.scrollHeight));
      text.style.fontSize=Math.max(8,Math.floor(64*scale))+"px";
    }
    function update(raw,brand) {
      const prev=current;
      current=normalize(raw);
      root.dataset.effect=current.effect;
      root.style.setProperty("--jw-color",current.accent);
      root.style.setProperty("--jw-dim",current.dim/100);
      root.style.setProperty("--jw-focus",current.focus+"%");
      name=title(current,brand);
      q(".jw-caption").textContent=current.label;
      const logo=name==="J-HUSH";
      mark.style.display=logo?"block":"none";
      text.hidden=logo;text.textContent=logo?"":name;
      if(interactive)root.setAttribute("aria-label",name+". "+current.label);
      fit();
      if(!prev || current.url!==prev.url)load();
      else if(current.effect!==prev.effect && asset?.tagName==="VIDEO")visibility();
    }
    function visibility(){
      if(asset?.tagName!=="VIDEO")return;
      if(document.hidden)asset.pause();else play(asset);
    }
    const observer=window.ResizeObserver ? new ResizeObserver(fit) : null;
    observer?.observe(root);
    window.addEventListener("resize",fit);
    document.addEventListener("visibilitychange",visibility);
    reduce.addEventListener?.("change",load);
    update(config,brand);
    return {update,destroy(){
      cleared=true;observer?.disconnect();drop();
      window.removeEventListener("resize",fit);
      document.removeEventListener("visibilitychange",visibility);
      reduce.removeEventListener?.("change",load);
      root.replaceChildren();root.classList.remove("jw");
    }};
  }
  function mayAsk(stage,state) {
    const m=state.stageBgMotion;
    const info=window.JHUSHMotion?.getInput(stage);
    return state.stageBgType==="motion" && !!state.stageBgImage && m?.cutLayers?.length===3 &&
      m.strength!==0 && m.inputMode!=="mouse" && !reduce.matches && !info?.paused && !info?.fallback &&
      (!info || info.sensor==="unknown") && window.isSecureContext!==false &&
      (phone.matches || navigator.maxTouchPoints>0) &&
      typeof window.DeviceOrientationEvent?.requestPermission==="function";
  }
  // Lệnh xin quyền phải nằm trong chính lần chạm. Bộ dựng nền có thể vẫn đang tải.
  function useGesture(stage,state) {
    stage.classList.add("jh-entered");
    if(stage._jhWelcomePermission || !mayAsk(stage,state))return;
    let answer;
    try {answer=window.DeviceOrientationEvent.requestPermission();}
    catch (_) {answer="denied";}
    stage._jhWelcomePermission=Promise.resolve(answer).then(
      value=>value==="granted"?"granted":"denied",()=>"denied");
    stage.dispatchEvent(new Event("jh:welcome-permission"));
  }
  function open(state,{preview=false,onDone=()=>{}}={}) {
    const config=normalize(state.welcome);
    if(!preview && !config.enabled)return null;
    if (!getComputedStyle(document.documentElement).getPropertyValue("--jw-installed").trim())return null;
    const stage=document.getElementById("stage");
    const previous=document.activeElement;
    const modal=document.createElement("dialog");
    const hit=document.createElement("button");
    modal.className="jw-dialog";
    modal.setAttribute("aria-label","Chào mừng đến với "+title(config,state.brandName));
    hit.type="button";hit.className="jw-hit";hit.autofocus=true;
    modal.append(hit);
    document.body.append(modal);
    let content,leaving=false,done=false;
    function finish() {
      if(done)return;
      done=true;
      document.documentElement.classList.remove("jw-open");
      if(modal.open) modal.close?.();
      modal.remove();
      content?.destroy();
      if(preview && previous?.isConnected)previous.focus({preventScroll:true});
      onDone();
    }
    function enter(gesture) {
      if(leaving || done)return;
      leaving=true;
      if(!preview && stage && config.tilt && gesture) {
        try {useGesture(stage,window.__bioState||state);}catch(_){}
      }
      modal.classList.add("jw-out");
      setTimeout(finish,reduce.matches?0:440);
    }
    try {
      content=scene(hit,config,state.brandName,undefined,true);
      if(!preview && config.tilt && stage && mayAsk(stage,state)) {
        hit.title="Tiếp tục và xin quyền nghiêng điện thoại";
        hit.setAttribute("aria-label",hit.getAttribute("aria-label")+". Có thể yêu cầu quyền cảm biến nghiêng.");
        hit.classList.add("jw-can-tilt");
      }
      document.documentElement.classList.add("jw-open");
      hit.addEventListener("click",e=>{e.stopPropagation();enter(e.isTrusted);});
      modal.addEventListener("cancel",e=>{e.preventDefault();enter(false);});
      modal.addEventListener("close",finish);
      if(modal.showModal)modal.showModal();else modal.setAttribute("open","");
      hit.focus({preventScroll:true});
      content.update(config,state.brandName);
      return finish;
    }catch(err) {finish();console.warn("Mở trực tiếp trang bio.",err);return null;}
  }
  window.JHWelcome=Object.freeze({normalize,scene,open,mediaURL,defaultURL});
})();
