/* J-HUSH Bio 4.7. CSS drives idle motion. JS only eases live input.
   No sensor permissions are requested during initialization. */
(() => {
  "use strict";
  const engines = new WeakMap();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const coarse = matchMedia("(any-pointer: coarse)");
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const number = (n, d, lo=0, hi=100) => Number.isFinite(n) ? clamp(n, lo, hi) : d;
  const px = n => n.toFixed(3) + "px";
  
  const titles = ["Nền xa", "Hiệu ứng", "Nhân vật"];
  const sameSet = (a,b) => a && b && a.length === b.length && a.every((v,i) => v === b[i]);
  const nextTask = () => new Promise(resolve => setTimeout(resolve,0));
  const make = (tag,cls) => {
    const el = document.createElement(tag);
    if (cls) el.className=cls;
    return el;
  };
  const canvas = (w,h) => {
    const c = make("canvas");
    c.width=w; c.height=h;
    return c;
  };
  const fit = (w,h,longSide) => {
    const s=Math.min(1,longSide/Math.max(w,h));
    return [Math.max(1, Math.round(w*s)),Math.max(1, Math.round(h*s))];
  };
  const isLayer = v => typeof v==="string" && v.length<=1200000 && /^data:image\/(?:png|webp|jpeg);base64,/i.test(v);
  function validLayers(a) {
    return Array.isArray(a) && a.length===3 && [0,1,2].every(i=>isLayer(a[i]));
  }
  function normalize(m={}) {
    m=m||{};
    return {
      v:4, panorama:m.panorama===true,ratio:number(m.ratio,0,0,16),cutLayers:validLayers(m.cutLayers)?m.cutLayers.slice():null,
      strength:number(m.strength,65), drift:number(m.drift,62), period:number(m.period,14,8,32),
      depthSpread:number(m.depthSpread,80), shadow:number(m.shadow,24), light:number(m.light,18),
      smoothness:number(m.smoothness,62), tiltAngle:number(m.tiltAngle,25,10,60),
      shadowReach:number(m.shadowReach,55), shadowSoftness:number(m.shadowSoftness,48),
      mouseSensitivity:number(m.mouseSensitivity,100,50,200),
      inputMode:["mouse","tilt"].includes(m.inputMode)?m.inputMode:"auto",
      axisX:number(m.axisX,100),axisY:number(m.axisY,100),invertX:m.invertX===true,invertY:m.invertY===true
    };
  }
  function image(src) {
    return new Promise((resolve,reject)=>{
      const im=new Image();
      im.alt=""; im.decoding="async"; im.draggable=false;
      const timer=setTimeout(()=>finish(false),12000);
      function finish(ok) {
        clearTimeout(timer); im.onload=im.onerror=null;
        if(ok && im.naturalWidth && im.naturalHeight)resolve(im);
        else reject(Error("Không đọc được ảnh. Hãy thử PNG hoặc WebP khác."));
      }
      im.onload=()=>finish(true); im.onerror=()=>finish(false); im.src=src;
    });
  }
  // Safari may export PNG even when asked for WebP. Preserve alpha and budget in both cases.
  async function encode(c,quality,opaque=false) {
    const type=opaque?"image/jpeg":"image/webp";
    if(!c.toBlob)return c.toDataURL(type,quality);
    const blob=await new Promise(r=>c.toBlob(r,type,quality));
    if(!blob)throw Error("Không thể nén ảnh trên thiết bị này.");
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onerror=()=>reject(Error("Không đọc được ảnh sau khi nén."));
      reader.onload=()=>resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  }
  function validateAlpha(ctx,i) {
    const {width:w,height:h}=ctx.canvas;
    const a=ctx.getImageData(0,0,w,h).data;
    let visible=false, clear=false;
    for(let j=3;j<a.length;j+=4) {
      if(a[j]<255)clear=true;
      if(a[j]>0)visible=true;
      if(visible && clear)break;
    }
    if(!i && clear)throw Error("Nền xa phải phủ kín ảnh. Hãy dùng nền không có vùng trong suốt.");
    if(i && !visible)throw Error(titles[i]+" đang trống hoàn toàn.");
    if(i && !clear)throw Error(titles[i]+" cần vùng trong suốt. Chọn PNG hoặc WebP đã tách nền.");
  }
  // Only used when the editor explicitly requests an import. No segmentation or inference.
  async function importLayers(files,budget=800000,current=()=>true) {
    if(!files || files.length!==3 || ![0,1,2].every(i=>files[i]))throw Error("Hãy chọn đủ 3 ảnh.");
    if(!Number.isFinite(budget)||budget<5000)throw Error("Trang gần đầy. Hãy giảm dung lượng ảnh đã lưu.");
    const check=()=>{if(!current())throw Error("Đã hủy ghép ảnh.");};
    const urls=[],images=[],buffers=[];
    try {
      for(let i=0;i<3;i++) {
        check();
        const file=files[i];
        if(!file.size || file.size>30*1024*1024)throw Error(titles[i]+" trống hoặc vượt 30 MB.");
        if(file.type && !/^image\/(png|webp|jpeg)$/i.test(file.type))throw Error("Hãy chọn ảnh PNG, WebP hoặc JPG.");
        const url=URL.createObjectURL(file);
        urls.push(url);
        const im=await image(url);
        const w=im.naturalWidth,h=im.naturalHeight;
        if(w*h>24000000 || w>10000 || h>10000)throw Error("Ảnh quá lớn. Hãy giảm xuống dưới 24 triệu điểm ảnh.");
        if(i && (w!==images[0].naturalWidth || h!==images[0].naturalHeight))throw Error("Ba ảnh phải cùng kích thước. "+titles[i]+" có kích thước "+w+" × "+h+".");
        images.push(im);
      }
      const w=images[0].naturalWidth,h=images[0].naturalHeight;
      const c=canvas(1,1),poster=canvas(1,1);
      buffers.push(c,poster);
      const ctx=c.getContext("2d",{willReadFrequently:true}), flat=poster.getContext("2d");
      if(!ctx||!flat)throw Error("Trình duyệt không có Canvas 2D.");
      const sizes=[...new Set([1600,1280,1024,848,688,544,416].map(x=>Math.min(x,Math.max(w,h))))];
      for(const size of sizes) {
        check();
        [c.width,c.height]=fit(w,h,size);
        [poster.width,poster.height]=fit(w,h,Math.min(size,1024));
        ctx.imageSmoothingQuality=flat.imageSmoothingQuality="high";
        const layers=[];
        let bytes=0;
        for(let i=0;i<3;i++) {
          check();
          ctx.clearRect(0,0,c.width,c.height);
          ctx.drawImage(images[i],0,0,c.width,c.height);
          validateAlpha(ctx,i);
          flat.drawImage(c,0,0,poster.width,poster.height);
          const encoded=await encode(c,size>=1024 ? .89 : .84,i===0);
          if(!isLayer(encoded))break;
          bytes+=encoded.length;
          if(bytes>=budget)break;
          layers.push(encoded);
        }
        if(layers.length===3) {
          const src=await encode(poster,.81,true);
          check();
          if(src.length+bytes<=budget && isLayer(src)) {
            return {src,map:normalize({cutLayers:layers,ratio:c.width/c.height,panorama:c.width/c.height>=1.3}),width:c.width,height:c.height,bytes:bytes+src.length};
          }
        }
        await nextTask();
      }
      throw Error("Ba ảnh vượt dung lượng còn lại của trang. Thu nhỏ ảnh hoặc giảm dung lượng các ảnh khác.");
    } finally {
      urls.forEach(url=>URL.revokeObjectURL(url));
      buffers.forEach(c=>{c.width=c.height=1;});
    }
  }

  function shadowFor(im,softness) {
    // Rasterize a single soft, dark silhouette once, also on browsers lacking Canvas filters.
    const [w,h]=fit(im.naturalWidth,im.naturalHeight,480);
    const layer=canvas(w,h),ctx=layer.getContext("2d");
    if(!ctx)return null;
    ctx.shadowOffsetX=w*2; ctx.shadowColor="black";
    ctx.shadowBlur=1+Math.max(w,h)*(.004+.00024*softness);
    ctx.drawImage(im,-w*2,0,w,h);
    return layer;
  }
  function direction(m,x,y,source) {
    const k=source==="mouse"?m.mouseSensitivity/100:source==="tilt"?25/m.tiltAngle:1;
    x=clamp(x*k,-1,1)*m.axisX/100*(m.invertX?-1:1);
    y=clamp(y*k,-1,1)*m.axisY/100*(m.invertY?-1:1);
    const length=Math.hypot(x,y);
    if(length<.025)return [0,0];
    const gain=Math.min(1,(length-.025)/.975)/length;
    return [x*gain,y*gain];
  }
  function tiltVector(beta,gamma,base,angle) {
    const a=angle*Math.PI/180;
    const dx=((gamma-base[1]+540)%360)-180,dy=((beta-base[0]+540)%360)-180;
    return [(dx*Math.cos(a)+dy*Math.sin(a))/25,(dy*Math.cos(a)-dx*Math.sin(a))/25];
  }
  const interactive="button,a,input,select,textarea,[contenteditable],.bg-panel,.toolbar,.size-panel,.rv-modal";
  class Motion {
    constructor(stage,still,tint) {
      this.stage=stage; this.still=still;
      this.root=make("div","jh-motion");
      this.root.setAttribute("aria-hidden","true");
      stage.insertBefore(this.root,tint);
      this.toolbar=make("div","jh-motion-actions");
      this.toolbar.setAttribute("role","group");
      this.toolbar.setAttribute("aria-label","Điều khiển nền");
      this.toggle=make("button","jh-toggle");
      this.tilt=make("button","jh-tilt");
      this.note=make("span","jh-notice");this.note.setAttribute("role","status");
      this.toggle.type=this.tilt.type="button";
      this.toolbar.append(this.tilt,this.toggle,this.note);
      stage.append(this.toolbar);
      this.unlisten=[];
      this.paused=reduced.matches;
      this.epoch=0; this.alive=true; this.suspended=false; this.inCache=false;
      this.x=this.y=this.tx=this.ty=0; this.frame=0; this.last=0;
      this.input="auto"; this.previewUntil=0; this.touchId=null;
      this.rights="unknown"; this.base=null; this.ready=false; this.parts={};
      this.low=Boolean(navigator.connection?.saveData || navigator.deviceMemory<=2 || navigator.hardwareConcurrency<=2);
      this.hasSensor=window.isSecureContext!==false && !!window.DeviceOrientationEvent && (coarse.matches || navigator.maxTouchPoints>0);
      this.needsTap=typeof window.DeviceOrientationEvent?.requestPermission==="function";
      this.listen(this.toggle,"click",()=>this.pause(!this.paused));
      this.listen(this.tilt,"click",()=>this.enable());
      this.listen(window,"pointermove",e=>this.pointer(e));
      this.listen(window,"pointerdown",e=>this.down(e));
      for(const name of ["pointerup","pointercancel"])this.listen(window,name,e=>{
        if(this.touchId===e.pointerId){this.touchId=null;this.release(340);}
      });
      this.listen(document,"pointerleave",()=>{if(this.input==="mouse")this.release(0);});
      this.listen(window,"blur",()=>this.center());
      this.listen(document,"visibilitychange",()=>this.syncVisibility());
      this.listen(window,"pagehide",()=>{this.inCache=true;this.syncVisibility();});
      this.listen(window,"pageshow",()=>{this.inCache=false;this.syncVisibility();});
      this.listen(window,"orientationchange",()=>this.center());
      this.listen(window,"resize",()=>this.reframe());
      if(window.ResizeObserver)this.sizeWatch=new ResizeObserver(()=>this.reframe());
      if(screen.orientation?.addEventListener)this.listen(screen.orientation,"change",()=>this.center());
      this.onSensor=e=>this.orientation(e);
      if(this.hasSensor) {
        this.listen(window,"deviceorientation",this.onSensor);
        this.listen(stage,"jh:welcome-permission",()=>{ this.takeWelcomePermission();this.refresh(); });
        this.takeWelcomePermission();
      }
      this.listen(reduced,"change",()=>this.pause(reduced.matches));
      this.watch=new MutationObserver(()=>this.syncVisibility());
      this.watch.observe(document.body,{attributes:true,attributeFilter:["class"]});
      this.syncVisibility();
    }
    listen(target,key,fn) {
      if(target.addEventListener) {
        target.addEventListener(key,fn,{passive:true});
        this.unlisten.push(()=>target.removeEventListener(key,fn));
      } else if(target.addListener) {
        target.addListener(fn);
        this.unlisten.push(()=>target.removeListener(fn));
      }
    }
    message(s) {
      clearTimeout(this.noticeTimer);
      this.note.textContent=s;
      this.noticeTimer=setTimeout(()=>{this.note.textContent="";},3900);
    }
    takeWelcomePermission() {
      const pending=this.stage._jhWelcomePermission;
      if(!pending || this.pendingWelcome===pending)return;
      this.pendingWelcome=pending;
      this.rights="waiting";
      this.refresh();
      pending.then(answer=>{
        if(!this.alive || this.pendingWelcome!==pending)return;
        this.rights=answer;
        if(answer==="granted"){
          this.base=null;
          window.removeEventListener("deviceorientation",this.onSensor);
          window.addEventListener("deviceorientation",this.onSensor,{passive:true});
        }
        this.refresh();
      });
    }
    get running() {
      return this.alive && !this.paused && !this.suspended && this.opts?.strength>0;
    }
    syncVisibility() {
      const off=this.inCache || document.hidden || document.body.classList.contains("tab-reviews") || document.body.classList.contains("tab-welcome") || document.body.classList.contains("rv-open");
      if(off===this.suspended)return;
      this.suspended=off; this.freeze(off); this.refresh();
    }
    freeze(frozen) {
      cancelAnimationFrame(this.frame);this.frame=0;this.last=0;
      clearTimeout(this.returnTimer);this.base=null;this.touchId=null;this.previewUntil=0;
      this.tx=this.x; this.ty=this.y;
      if(!frozen && this.running)this.target(0,0,"auto");
    }
    pause(value) {
      this.paused=Boolean(value);
      this.freeze(this.paused); this.refresh();
    }
    refresh() {
      if(!this.opts)return;
      const label=this.paused?"Bật chuyển động nền":"Tạm dừng chuyển động nền";
      this.toggle.setAttribute("aria-label",label);
      this.toggle.title=label;
      this.toggle.dataset.paused=String(this.paused);
      this.toolbar.hidden=this.suspended || this.opts.strength===0;
      this.tilt.hidden=this.stage.classList.contains("jh-entered") || !this.running || !this.ready || this.fallback || !this.hasSensor ||
        this.opts.inputMode==="mouse";
      this.tilt.textContent=this.sensorSeen?"Cân bằng":this.rights==="granted"?"Thử lại cảm biến":"Bật nghiêng";
      this.tilt.disabled=this.rights==="waiting";
      this.root.classList.toggle("is-paused",!this.running);
      this.stage.classList.toggle("jh-motion-paused",!this.running);
    }
    async enable() {
      if(!this.running || !this.hasSensor || this.opts.inputMode==="mouse" || this.rights==="waiting") {
        this.message("Nghiêng máy chưa khả dụng. Bạn có thể dùng chuột hoặc chạm.");
        return false;
      }
      try {
        if(this.needsTap && this.rights!=="granted" && !this.sensorSeen) {
          this.rights="waiting"; this.refresh();
          const answer=await window.DeviceOrientationEvent.requestPermission();
          if(!this.alive)return false;
          if(answer!=="granted")throw Error("denied");
          // Reattach when an earlier unprivileged listener was ignored by the browser.
          window.removeEventListener("deviceorientation",this.onSensor);
          window.addEventListener("deviceorientation",this.onSensor,{passive:true});
        }
        this.rights="granted"; this.center(); this.refresh();
        this.message("Giữ máy ở góc cân bằng rồi nghiêng nhẹ.");
        clearTimeout(this.sensorTimer);
        this.sensorTimer=setTimeout(()=>{
          if(!this.base && this.running)this.message("Chưa có tín hiệu nghiêng. Nền vẫn chạy tự động.");
        },3000);
        return true;
      } catch(err) {
        if(this.alive) {
          this.rights="denied";this.refresh();
          this.message("Không có quyền cảm biến. Nền vẫn chạy tự động.");
        }
        return false;
      }
    }
    orientation(e) {
      if(!this.running || !this.ready || this.fallback || this.opts.inputMode==="mouse" ||
         this.rights==="denied" || this.rights==="waiting" || !Number.isFinite(e.beta) || !Number.isFinite(e.gamma))return;
      const angle=Number(screen.orientation?.angle ?? window.orientation ?? 0)||0;
      if(!this.base || this.base[2]!==angle) {
        this.base=[e.beta,e.gamma,angle]; this.sensorSeen=true; this.rights="granted"; this.refresh();
        return;
      }
      if(this.touchId!==null || this.input==="mouse" || performance.now()<this.previewUntil)return;
      const [x,y]=tiltVector(e.beta,e.gamma,this.base,angle);
      this.target(x,y,"tilt");
    }
    canPoint(e) {
      return this.running && this.ready && !this.fallback && performance.now()>=this.previewUntil &&
        Number.isFinite(e.clientX) && Number.isFinite(e.clientY) && e.isPrimary!==false;
    }
    down(e) {
      if(!this.canPoint(e) || e.pointerType==="mouse" || e.target?.closest?.(interactive))return;
      this.touchId=e.pointerId;
      this.pointer(e);
    }
    pointer(e) {
      if(!this.canPoint(e))return;
      const mouse=e.pointerType==="mouse";
      if(mouse && (this.opts.inputMode==="tilt" || e.target?.closest?.(".bg-panel,.toolbar,.jh-motion-actions")))return;
      if(!mouse && this.touchId!==e.pointerId)return;
      const x=e.clientX/Math.max(1,innerWidth)*2-1,y=e.clientY/Math.max(1,innerHeight)*2-1;
      this.target(x,y,mouse?"mouse":"touch");
      if(mouse)this.release(1700);
    }
    release(ms) {
      clearTimeout(this.returnTimer);
      this.returnTimer=setTimeout(()=>this.target(0,0,"auto"),ms);
    }
    target(x,y,source) {
      if(!this.running || !this.ready || this.fallback)return;
      if(source!=="mouse")clearTimeout(this.returnTimer);
      const [tx,ty]=direction(this.opts,x,y,source);
      this.input=source;
      if(Math.abs(tx-this.tx)+Math.abs(ty-this.ty)<(source==="tilt" ? .009 : .0005))return;
      this.tx=tx;this.ty=ty;
      if(!this.frame)this.frame=requestAnimationFrame(t=>this.tick(t));
    }
    preview(x,y) {
      if(!this.running || !this.ready || this.fallback)return false;
      this.previewUntil=performance.now()+1100;
      this.target(x,y,"preview"); this.release(1060); return true;
    }
    center() {
      clearTimeout(this.returnTimer);
      cancelAnimationFrame(this.frame);this.frame=0;this.last=0;
      this.x=this.y=this.tx=this.ty=0;this.base=null;this.input="auto";this.touchId=null;this.previewUntil=0;
      if(this.ready)this.position();
    }
    tick(t) {
      this.frame=0;
      if(!this.running || !this.ready)return;
      const dt=this.last?clamp(t-this.last,1,60):16;
      this.last=t;
      const a=1-Math.exp(-dt/(48+this.opts.smoothness*1.95));
      this.x+=(this.tx-this.x)*a;this.y+=(this.ty-this.y)*a;
      if(Math.abs(this.tx-this.x)+Math.abs(this.ty-this.y)<.0015) {
        this.x=this.tx; this.y=this.ty; this.last=0;
      } else this.frame=requestAnimationFrame(v=>this.tick(v));
      this.position();
    }
    position() {
      if(!this.scale)return;
      const mag=Math.min(1,Math.hypot(this.x,this.y));
      for(const [key,part] of Object.entries(this.parts)) {
        const dx=this.x*this.scale[key];
        const dy=this.y*this.scale[key]+(key==="shadow"?this.shadowLift:0);
        part.holder.style.transform="translate3d("+px(dx)+","+px(dy)+",0)";
        if(key==="shadow")part.holder.style.opacity=String(this.shadowAlpha*(.60+.40*mag));
        if(key==="light")part.holder.style.opacity=String(this.glowAlpha*(.68+.32*mag));
      }
    }
    // A common crop, computed only after resize/position changes, hides moving edges
    // when "contain" leaves letterboxing. Keep original aspect and the editor anchor.
    framing() {
      const scene=this.scene;
      if(!scene)return 1;
      const wide=this.stage.classList.contains("jh-wide") && document.body.classList.contains("mode-preview") &&
        matchMedia("(max-width:760px) and (orientation:portrait)").matches;
      if(!this.stage.classList.contains("jh-contain") || wide){
        scene.style.clipPath="";
        return wide ? .48 : 1;
      }
      const im=this.parts.near?.plane;
      const ratio=im?im.naturalWidth/im.naturalHeight:this.opts.ratio;
      const w=scene.clientWidth,h=scene.clientHeight;
      if(!w || !h || !ratio)return .5;
      const [x,y]=(this.stage.style.getPropertyValue("--wallpaper-position")||"50% 50%").split(" ").map(n=>parseFloat(n)/100);
      const blankW=Math.max(0,w-ratio*h),blankH=Math.max(0,h-w/ratio);
      const edge=Math.min(33,Math.min(w-blankW,h-blankH)*.036);
      const inset=[blankH*y,blankW*(1-x),blankH*(1-y),blankW*x].map(v=>px(v+edge+1));
      scene.style.clipPath="inset("+inset.join(" ")+" round 10px)";
      return edge/33;
    }
    reframe() {
      if(!this.ready || !this.alive)return;
      const scale=this.framing();
      if(this.frameScale!==scale)this.configure();
    }
    configure() {
      const m=this.opts, power=m.strength/100,spread=m.depthSpread/100;
      const k=z=>.56+(z-.56)*spread;
      const depth={far:k(.15),mid:k(.55),near:k(1),shadow:k(1)-.8*spread*m.shadowReach/100,light:-.65};
      const near=this.parts.near?.plane;
      const ratio=near?near.naturalWidth/near.naturalHeight:m.ratio;
      this.stage.classList.toggle("jh-wide",m.panorama && ratio>=1.3);
      if(ratio)this.stage.style.setProperty("--jh-banner-height",clamp(100/ratio,38,76).toFixed(3)+"vw");
      this.frameScale=this.framing();
      const automatic=power*m.drift/100*(this.low?12:16)*this.frameScale;
      this.scale={};
      this.shadowLift=power*spread*3*this.frameScale;
      this.shadowAlpha=m.shadow/100*power*spread;
      this.glowAlpha=m.light/100*power*.52;
      this.root.style.setProperty("--jh-period",m.period+"s");
      this.root.classList.toggle("is-still",automatic===0);
      for(const [key,part] of Object.entries(this.parts)) {
        this.scale[key]=depth[key]*power*17*this.frameScale;
        part.plane.style.setProperty("--jh-swing",px(depth[key]*automatic));
        part.holder.hidden=(key==="shadow" && !this.shadowAlpha) || (key==="light" && !this.glowAlpha);
      }
      this.position();
      this.refresh();
    }
    mount(images) {
      const scene=make("div","jh-motion-scene"), parts={};
      function add(key,plane) {
        const holder=make("div","jh-carrier jh-carrier-"+key);
        plane.className="jh-motion-plane jh-motion-"+key;
        holder.append(plane); scene.append(holder);
        parts[key]={holder,plane};
      }
      if(images) {
        add("far",images[0]); add("mid",images[1]);
        const shadow=shadowFor(images[2],this.opts.shadowSoftness);
        if(shadow)add("shadow",shadow);
        add("near",images[2]);
        if(!this.low)add("light",make("div"));
      } else {
        const photo=make("div"); photo.style.backgroundImage=this.still.style.backgroundImage;
        add("mid",photo);
      }
      this.fallback=!images;
      this.parts=parts;
      this.ready=true;
      // Commit all aligned layers at the same paint, leaving the poster visible until now.
      this.sizeWatch?.disconnect();
      this.scene=scene;
      this.root.replaceChildren(scene);
      this.configure();
      this.sizeWatch?.observe(scene);
      this.root.classList.add("is-ready");
      this.stage.classList.add("jh-rendered");
      this.root.dataset.mode=images?"layers":"poster";
      this.stage.dispatchEvent(new CustomEvent("jh:motion-ready",{detail:{fallback:this.fallback}}));
    }
    async apply(src,m,filter) {
      const opts=normalize(m),prev=this.opts;
      const reuse=this.src===src && sameSet(prev?.cutLayers,opts.cutLayers);
      this.opts=opts;this.src=src;
      this.root.style.filter=filter||"none";
      this.stage.classList.add("jh-motion-active");
      if(reuse && (this.ready || this.loading)) {
        if(this.ready)this.configure();
        return;
      }
      const id=++this.epoch;
      this.loading=true; this.ready=false;
      this.center();this.refresh();
      try {
        if(!opts.cutLayers)throw Error("Nền chưa có đủ 3 lớp.");
        const images=await Promise.all(opts.cutLayers.map(image));
        if(!this.alive || this.epoch!==id)return;
        const w=images[0].naturalWidth,h=images[0].naturalHeight;
        if(images.some(im=>im.naturalWidth!==w || im.naturalHeight!==h))throw Error("Sai kích thước lớp.");
        this.mount(images);
      } catch(err) {
        if(!this.alive || this.epoch!==id)return;
        this.mount(null);
        console.warn("J-HUSH dùng ảnh ghép dự phòng.",err.message);
      } finally {
        if(this.epoch===id)this.loading=false;
      }
    }
    destroy() {
      this.alive=false; this.epoch++;
      this.center();this.watch.disconnect();this.sizeWatch?.disconnect();
      clearTimeout(this.noticeTimer);clearTimeout(this.sensorTimer);
      this.unlisten.forEach(f=>f()); this.unlisten=[];
      this.toolbar.remove();this.root.remove();
      this.stage.classList.remove("jh-rendered","jh-motion-active","jh-motion-paused","jh-poster-only","jh-wide");
      this.stage.style.removeProperty("--jh-banner-height");
      this.parts={};
    }
  }
  function stop(stage) {
    engines.get(stage)?.destroy();
    engines.delete(stage);
  }
  function apply(stage,still,tint,state,filter) {
    if(state.stageBgType!=="motion" || !state.stageBgImage) {stop(stage);return;}
    let e=engines.get(stage);
    if(!e){e=new Motion(stage,still,tint);engines.set(stage,e);}
    return e.apply(state.stageBgImage,state.stageBgMotion,filter);
  }
  function getInput(stage) {
    const e=engines.get(stage);
    if(!e)return null;
    return {
      source:e.input,ready:e.ready,paused:e.paused,suspended:e.suspended,
      automatic:!!(e.ready && e.running && e.opts.drift),fallback:!!e.fallback,
      sensor:e.rights,position:[e.x,e.y],target:[e.tx,e.ty],
      layers:e.ready && !e.fallback?{method:"imported-alpha",texture:[e.parts.near.plane.naturalWidth,e.parts.near.plane.naturalHeight]}:null,
      performance:{planes:e.ready&&!e.fallback?3:0,shadow:!!e.shadowAlpha && !!e.parts.shadow,animatingInput:!!e.frame}
    };
  }
  window.JHUSHMotion=Object.freeze({
    version:"4.7",normalize,validLayers,importLayers,apply,stop,getInput,tiltVector,
    testMove:(stage,x,y)=>engines.get(stage)?.preview(x,y)??false,
    enable:stage=>engines.get(stage)?.enable()??Promise.resolve(false),
    recalibrate:stage=>engines.get(stage)?.center(),
    pause:(stage,value)=>engines.get(stage)?.pause(value)
  });
})();
