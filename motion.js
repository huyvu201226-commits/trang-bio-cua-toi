/* J-HUSH Motion 3D — three composited planes, adaptive quality, 60 Hz target.
   No API, model download, tracking or writes from public viewers. */
(() => {
  "use strict";
  const clamp = (n,a=0,b=1) => Math.max(a,Math.min(b,n));
  const smooth = (a,b,x) => {const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const touch = matchMedia("(pointer: coarse)");
  const fine = matchMedia("(pointer: fine)");
  const defaultInput=()=>fine.matches?"mouse":"tilt";
  const finite=(v,d,min,max)=>clamp(Number.isFinite(v)?v:d,min,max);
  const motionDefaults=Object.freeze({inputMode:"auto",axisX:100,axisY:100,invertX:false,invertY:false,tiltAngle:25,mouseSensitivity:100});
  function controls(m={}){return {
    inputMode:["auto","tilt","mouse"].includes(m.inputMode)?m.inputMode:"auto",
    axisX:finite(m.axisX,100,0,100),axisY:finite(m.axisY,100,0,100),
    invertX:m.invertX===true,invertY:m.invertY===true,
    tiltAngle:finite(m.tiltAngle,25,10,60),mouseSensitivity:finite(m.mouseSensitivity,100,50,200)
  };}
  const surfaceDefaults=Object.freeze({layerMode:"auto",farCut:40,nearCut:68,edgeFeather:42,holeBlur:62,depthSpread:78,shadowResponse:72,shadowReach:55,shadowSoftness:48,atmosphereStrength:75,edgeClean:80});
  function surfaceControls(m={}){
    const farCut=finite(m.farCut,40,9,80),nearCut=finite(m.nearCut,68,farCut+10,94);
    return {layerMode:["manual","depth"].includes(m.layerMode)?m.layerMode:"auto",farCut,nearCut,
      edgeFeather:finite(m.edgeFeather,42,0,100),holeBlur:finite(m.holeBlur,62,0,100),
      depthSpread:finite(m.depthSpread,78,0,100),shadowResponse:finite(m.shadowResponse,72,0,100),
      shadowReach:finite(m.shadowReach,55,0,100),shadowSoftness:finite(m.shadowSoftness,48,0,100),atmosphereStrength:finite(m.atmosphereStrength,75,0,100),edgeClean:finite(m.edgeClean,80,0,100)};
  }
  function surfaceKey(m){const c=surfaceControls(m);return [c.layerMode,c.layerMode==="manual"?c.farCut:0,c.layerMode==="manual"?c.nearCut:0,c.edgeFeather,c.holeBlur,c.shadowSoftness,c.atmosphereStrength,c.edgeClean].join(":");}
  // Raw inputs are screen-relative. Apply range, axis inversion and an independent
  // dead zone after normalizing each controller; never transform an already transformed target.
  function direction(m,x,y,source){
    const c=controls(m),gain=source==="mouse"?c.mouseSensitivity/100:source==="tilt"?25/c.tiltAngle:1;
    const axis=(n,amount,invert)=>{n=clamp(n*gain,-1,1);return n*smooth(.016,.065,Math.abs(n))*amount/100*(invert?-1:1);};
    return [axis(Number.isFinite(x)?x:0,c.axisX,c.invertX),axis(Number.isFinite(y)?y:0,c.axisY,c.invertY)];
  }
  const wrapped=(n)=>((n+180)%360+360)%360-180;
  function tiltVector(beta,gamma,base,angle){
    const a=angle*Math.PI/180,dx=wrapped(gamma-base[1]),dy=wrapped(beta-base[0]);
    return [(dx*Math.cos(a)+dy*Math.sin(a))/25,(dy*Math.cos(a)-dx*Math.sin(a))/25];
  }
  const canvas = (w,h) => { const c=document.createElement("canvas");c.width=w;c.height=h;return c; };
  const frame = () => new Promise(r=>requestAnimationFrame(r));
  const idle = () => new Promise(r=>typeof requestIdleCallback==="function"?requestIdleCallback(r,{timeout:300}):setTimeout(r,30));
  const readImage = (src) => new Promise((resolve,reject)=>{
    const im=new Image();
    if (/^https?:/i.test(src)) im.crossOrigin="anonymous";
    im.onload=()=>resolve(im); im.onerror=()=>reject(new Error("Không đọc được ảnh (ảnh từ URL cần cho phép CORS)."));
    im.src=src;
  });
  function fit(w,h,limit) {const r=Math.min(1,limit/Math.max(w,h));return [Math.max(1,Math.round(w*r)),Math.max(1,Math.round(h*r))];}
  function normalize(m={}){return {v:3,cutLayers:Array.isArray(m.cutLayers)&&m.cutLayers.length===3&&m.cutLayers.every(v=>typeof v==="string"&&/^data:image\/(webp|png);base64,/.test(v))?m.cutLayers.slice():null,strength:finite(m.strength,55,0,100),light:finite(m.light,18,0,100),shadow:finite(m.shadow,22,0,100),smoothness:finite(m.smoothness,70,0,100),...controls(m),...surfaceControls(m)};}
  async function importLayers(files,budget=800000){
    const images=[];try{for(const f of files){if(f.size>30000000)throw Error("Ảnh vượt 30 MB.");images.push(await createImageBitmap(f));}
    const {width:w,height:h}=images[0];if(images.length!==3||images.some(i=>i.width!==w||i.height!==h))throw Error("Ba ảnh phải cùng kích thước.");
    const c=canvas(...fit(w,h,1280)),ctx=c.getContext("2d",{willReadFrequently:true});
    for(let i=0;i<3;i++){ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(images[i],0,0,c.width,c.height);const a=ctx.getImageData(0,0,c.width,c.height).data;let clear=false,visible=false;for(let j=3;j<a.length;j+=4){if(a[j]<250)clear=true;if(a[j]>8)visible=true;}if(i===0&&clear)throw Error("Nền xa phải kín.");if(i>0&&(!clear||!visible))throw Error("Lớp giữa/gần cần nội dung và vùng trong suốt.");}
    for(const size of [1280,1120,960,800,640,480]){[c.width,c.height]=fit(w,h,size);const layers=[];for(const im of images){ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);layers.push(c.toDataURL("image/webp",.90));}ctx.clearRect(0,0,c.width,c.height);for(const im of images)ctx.drawImage(im,0,0,c.width,c.height);const src=c.toDataURL("image/webp",.84);if(layers.join("").length+src.length<budget)return {src,map:normalize({cutLayers:layers})};}throw Error("Không đủ dung lượng lưu 3 lớp.");
    }finally{images.forEach(i=>i.close());}}
  // The public renderer needs only 3 moving image textures. Shadows are a
  // fourth optional, small texture; no full-screen per-object DOM layers.
  const profiles=Object.freeze([
    {name:"lite",far:.66,mid:.78,near:.90,shadow:false,light:false},
    {name:"balanced",far:.85,mid:.92,near:1,shadow:true,light:false},
    {name:"full",far:1,mid:1,near:1,shadow:true,light:true}
  ]);
  function deviceProfile(nav=navigator){
    const mem=Number(nav.deviceMemory)||0,cores=Number(nav.hardwareConcurrency)||0;
    if(nav.connection?.saveData||(mem>0&&mem<=2)||(cores>0&&cores<=2))return 0;
    if((mem>0&&mem<=4)||(cores>0&&cores<=4))return 1;
    return 2;
  }
  function masterLimit(mobile,tier){
    return mobile?[640,800,960][tier]:[720,900,1080][tier];
  }
  // Pure decision logic, called only for windows of active animation, and
  // never on individual sensor events or idle gaps.
  function nextTier(tier,ceiling,avg,miss,goodWindows){
    if(avg>21.5||miss>.24)return Math.max(0,tier-1);
    if(avg<=18.5&&miss<.07&&goodWindows>=4)return Math.min(ceiling,tier+1);
    return tier;
  }
  function scaleCanvas(original,ratio){
    if(ratio>=.999)return original;
    const w=Math.max(1,Math.round(original.width*ratio)),h=Math.max(1,Math.round(original.height*ratio));
    if(w===original.width&&h===original.height)return original;
    const c=canvas(w,h),ctx=c.getContext("2d");ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.drawImage(original,0,0,w,h);return c;
  }
  async function buildLayers(im,m,limit,stillCurrent){const images=await Promise.all(m.cutLayers.map(readImage));if(!stillCurrent())throw Error("Đã đổi nền.");if(images.some(i=>i.naturalWidth!==images[0].naturalWidth||i.naturalHeight!==images[0].naturalHeight))throw Error("Sai kích thước lớp.");const [w,h]=fit(images[0].naturalWidth,images[0].naturalHeight,limit);const [far,mid,near,shadow]=Array.from({length:4},()=>canvas(w,h));[far,mid,near].forEach((c,i)=>c.getContext("2d").drawImage(images[i],0,0,w,h));const mask=canvas(w,h),mc=mask.getContext("2d");mc.drawImage(near,0,0);mc.globalCompositeOperation="source-in";mc.fillStyle="#000";mc.fillRect(0,0,w,h);const sc=shadow.getContext("2d");sc.filter="blur("+Math.max(2,Math.max(w,h)*.006)+"px)";sc.drawImage(mask,0,0);return {far,mid,near,shadow,stats:{method:"imported-alpha",texture:[w,h]}};}
  const engines=new WeakMap();
  class Engine {
    constructor(stage,staticLayer,tint){
      this.stage=stage;this.staticLayer=staticLayer;this.root=document.createElement("div");
      this.root.className="jh-motion";this.root.setAttribute("aria-hidden","true");
      stage.insertBefore(this.root,tint);
      this.scene=document.createElement("div");this.scene.className="jh-motion-scene";this.root.append(this.scene);
      this.glow=document.createElement("div");this.glow.className="jh-motion-glow";this.root.append(this.glow);
      this.btn=document.createElement("button");this.btn.type="button";this.btn.className="jh-motion-permission";this.btn.textContent="Bật chuyển động";this.btn.hidden=true;
      stage.append(this.btn);this.btn.addEventListener("click",()=>this.enable());
      this.generation=0;this.tx=this.ty=this.x=this.y=this.rawX=this.rawY=0;this.raf=0;this.last=0;
      this.base=null;this.allowed=false;this.active=false;this.ready=false;this.ceiling=deviceProfile();this.tier=this.ceiling;this.quality=profiles[this.tier].name;this.frameSum=0;this.frameCount=0;this.frameMiss=0;this.goodWindows=0;this.frameRate=0;this.cooldown=0;this.switches=0;this.lastCss=new WeakMap();
      this.shadowState={x:0,y:0,opacity:0};this.glowOpacity=0;this.pendingTier=null;this.shadowCanvas=null;this.inputSource=defaultInput();this.rawSource=this.inputSource;this.previewUntil=0;this.sensorSeen=false;
      this.ios=typeof window.DeviceOrientationEvent?.requestPermission==="function";
      this.onMotion=e=>this.orientation(e);this.onPointer=e=>this.pointer(e);
      this.onDown=e=>{
        if(!this.canInput()||this.opts.inputMode!=="auto")return;
        if(e.pointerType==="touch")this.chooseSource("tilt");
        else if(e.pointerType==="mouse")this.chooseSource("mouse");
      };
      this.onLeave=()=>{if(this.inputSource==="mouse"&&performance.now()>=this.previewUntil)this.target(0,0,"mouse");};
      this.onVisible=()=>{
        const suspended=document.hidden||document.body.classList.contains("tab-reviews");
        if(suspended){this.reset();this.btn.hidden=true;}
        else if(this.suspended){this.base=null;this.refreshPermission();}
        this.suspended=suspended;
      };
      this.onRotate=()=>{this.base=null;if(this.inputSource==="tilt")this.target(0,0,"tilt");};
      this.onFine=()=>{if(this.opts?.inputMode==="auto")this.chooseSource(defaultInput());};
      this.onReduced=()=>{
        if(reduced.matches){this.reset();this.btn.hidden=true;this.stage.classList.remove("jh-motion-active");}
        else if(this.active){this.stage.classList.add("jh-motion-active");this.refreshPermission();if(!this.ready&&this.src&&this.opts)this.apply(this.src,this.opts,this.root.style.filter);}
      };
      window.addEventListener("deviceorientation",this.onMotion,{passive:true});
      window.addEventListener("pointermove",this.onPointer,{passive:true});
      window.addEventListener("pointerdown",this.onDown,{passive:true});
      document.addEventListener("pointerleave",this.onLeave);document.addEventListener("visibilitychange",this.onVisible);
      window.addEventListener("orientationchange",this.onRotate);screen.orientation?.addEventListener?.("change",this.onRotate);
      fine.addEventListener?.("change",this.onFine);reduced.addEventListener?.("change",this.onReduced);
      this.mutation=new MutationObserver(this.onVisible);this.mutation.observe(document.body,{attributes:true,attributeFilter:["class"]});
    }
    canInput(){return this.active&&this.ready&&this.opts.strength>0&&!reduced.matches&&!document.hidden&&!document.body.classList.contains("tab-reviews");}
    chooseSource(source){
      if(this.inputSource===source)return;
      this.inputSource=source;this.root.dataset.input=source;this.base=null;this.previewUntil=0;
      this.target(0,0,source);this.refreshPermission();
    }
    refreshPermission(){
      const tilt=this.opts?.inputMode!=="mouse"&&this.inputSource==="tilt";
      const needsPermission=this.ios&&!this.allowed;
      this.btn.hidden=!this.active||reduced.matches||document.hidden||document.body.classList.contains("tab-reviews")||!tilt||(!needsPermission&&!this.sensorSeen);
      if(!this.btn.hidden)this.btn.textContent=needsPermission?"Bật chuyển động":"Cân bằng góc nghiêng";
    }
    async enable(){
      if(this.opts?.inputMode==="mouse")return false;
      try{
        if(this.ios&&!this.allowed){
          const result=await DeviceOrientationEvent.requestPermission();
          if(result!=="granted"){this.btn.textContent="Cảm biến chưa được cấp quyền";return false;}
        }
        if(!this.active)return false;
        this.allowed=true;this.chooseSource("tilt");this.base=null;this.previewUntil=0;this.target(0,0,"tilt");this.refreshPermission();
        return true;
      }catch(_){this.btn.textContent="Không mở được cảm biến";return false;}
    }
    orientation(e){
      if(!this.canInput()||this.inputSource!=="tilt"||this.opts.inputMode==="mouse"||
        (this.ios&&!this.allowed)||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma)||performance.now()<this.previewUntil)return;
      const angle=Number(screen.orientation?.angle??window.orientation??0)||0;
      if(!this.base||this.base[2]!==angle){
        this.base=[e.beta,e.gamma,angle];this.sensorSeen=true;this.target(0,0,"tilt");this.refreshPermission();return;
      }
      const [x,y]=tiltVector(e.beta,e.gamma,this.base,angle);
      this.target(x,y,"tilt");
    }
    pointer(e){
      if(!this.canInput()||this.opts.inputMode==="tilt"||e.pointerType!=="mouse"||performance.now()<this.previewUntil||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return;
      // Physical mouse/trackpad events win even on a coarse-pointer tablet. A
      // later intentional touch pointerdown returns auto mode to the sensors.
      this.chooseSource("mouse");
      this.target(e.clientX/Math.max(1,innerWidth)*2-1,e.clientY/Math.max(1,innerHeight)*2-1,"mouse");
    }
    target(x,y,source=this.inputSource,force=false){
      this.rawX=x;this.rawY=y;this.rawSource=source;
      const [tx,ty]=direction(this.opts||motionDefaults,x,y,source);
      // Ignore sensor noise while stationary instead of scheduling extra paints.
      if(!force&&Math.abs(tx-this.tx)+Math.abs(ty-this.ty)<.0008)return;
      this.tx=tx;this.ty=ty;
      if(this.active&&this.ready&&!this.raf) this.raf=requestAnimationFrame(t=>this.tick(t));
    }
    css(el,key,value){
      if(!el)return;let cache=this.lastCss.get(el);
      if(!cache){cache={};this.lastCss.set(el,cache);}
      if(cache[key]!==value){el.style[key]=value;cache[key]=value;}
    }
    setTier(tier,initial=false,prepared=null){
      if(!this.master)return;
      const p=profiles[tier],old=this.layers,master=this.master;
      const layers={...(prepared||{far:scaleCanvas(master.far,p.far),mid:scaleCanvas(master.mid,p.mid),near:scaleCanvas(master.near,p.near)}),
        shadow:old?.shadow||null,bands:master.bands,stats:{...master.stats}};
      if(p.shadow&&!layers.shadow){
        this.shadowCanvas=this.shadowCanvas||scaleCanvas(master.shadow,.7);
        layers.shadow=this.shadowCanvas;layers.shadow.className="jh-motion-plane jh-motion-shadow";
        layers.shadow.style.opacity="0";layers.shadow.style.transform="translate3d("+this.shadowState.x.toFixed(2)+"px,"+this.shadowState.y.toFixed(2)+"px,0)";
      }
      layers.stats.renderTextures=[layers.far,layers.mid,layers.near].map(c=>[c.width,c.height]);
      for(const kind of ["far","mid","near"]){
        const c=layers[kind];c.className="jh-motion-plane jh-motion-"+kind;
        if(old?.[kind]&&old[kind]!==c){c.style.transform=old[kind].style.transform||"";c.style.opacity=old[kind].style.opacity||"";}
      }
      if(initial||!old)this.scene.replaceChildren(...[layers.far,layers.mid,layers.shadow,layers.near].filter(Boolean));
      else {
        for(const kind of ["far","mid","near"])if(old[kind]!==layers[kind])this.scene.replaceChild(layers[kind],old[kind]);
        if(layers.shadow&&!old.shadow)this.scene.insertBefore(layers.shadow,layers.near);
      }
      this.layers=layers;this.tier=tier;this.quality=p.name;this.root.dataset.quality=this.quality;
      if(p.light)this.glow.style.display="";
      if(!initial)this.switches++;
      this.lastCss=new WeakMap();
      this.frameSum=this.frameCount=this.frameMiss=this.goodWindows=0;
      this.cooldown=performance.now()+3500;
      if(!initial)this.target(this.rawX,this.rawY,this.rawSource,true);
    }
    async requestTier(tier){
      if(this.pendingTier||tier===this.tier||!this.master)return;
      const token={tier,generation:this.generation};this.pendingTier=token;const p=profiles[tier],master=this.master,prepared={};
      const valid=()=>this.pendingTier===token&&this.generation===token.generation&&this.master===master;
      try{
        for(const kind of ["far","mid","near"]){await idle();if(!valid())return;prepared[kind]=scaleCanvas(master[kind],p[kind]);}
        if(p.shadow&&!this.shadowCanvas){await idle();if(!valid())return;this.shadowCanvas=scaleCanvas(master.shadow,.7);}
        if(valid())this.setTier(tier,false,prepared);
      }catch(e){this.cooldown=performance.now()+5000;console.warn("J-HUSH chuyển chất lượng:",e.message);}
      finally{if(this.pendingTier===token)this.pendingTier=null;}
    }
    monitor(elapsed,t){
      // Ignore first frame, tab jumps and periods where no animation runs.
      if(this.pendingTier||!this.last||elapsed<4||elapsed>250||!this.master||t<this.cooldown)return;
      this.frameSum+=elapsed;this.frameCount++;if(elapsed>21.5)this.frameMiss++;
      if(this.frameSum<1500||this.frameCount<12)return;
      const avg=this.frameSum/this.frameCount,miss=this.frameMiss/this.frameCount;
      this.frameRate=Math.round(10000/avg)/10;
      this.goodWindows=avg<=18.5&&miss<.07?this.goodWindows+1:0;
      const next=nextTier(this.tier,this.ceiling,avg,miss,this.goodWindows);
      this.frameSum=this.frameCount=this.frameMiss=0;
      // Fixed textures: no quality swaps during motion.
    }
    tick(t){
      this.raf=0;
      if(!this.active||!this.ready||document.hidden||document.body.classList.contains("tab-reviews")||reduced.matches)return;
      const elapsed=this.last?t-this.last:16.7;
      const delta=Math.min(100,elapsed);
      this.monitor(elapsed,t);
      this.last=t;const tau=55+this.opts.smoothness*2;
      const a=1-Math.exp(-delta/tau);this.x+=(this.tx-this.x)*a;this.y+=(this.ty-this.y)*a;
      const done=Math.abs(this.tx-this.x)+Math.abs(this.ty-this.y)<.002;
      if(done){this.x=this.tx;this.y=this.ty;}
      const radial=Math.hypot(this.x,this.y),gain=radial>1?1/radial:1;
      const x=this.x*gain,y=this.y*gain,mag=Math.min(1,radial);
      const overscan=clamp(Math.min(innerWidth,innerHeight)*.055,24,36);
      const max=(overscan-3)*this.opts.strength/100,spread=this.opts.depthSpread/100;
      const coefficient=z=>.55*(1-spread)+(.12+.88*z)*spread;
      const limit=overscan-2;
      const put=(el,k,offx=0,offy=0)=>{if(el)this.css(el,"transform","translate3d("+clamp(x*max*k+offx,-limit,limit).toFixed(2)+"px,"+clamp(y*max*k+offy,-limit,limit).toFixed(2)+"px,0)");};
      if(this.quality==="photo"){
        this.css(this.root,"opacity","0");this.css(this.staticLayer,"visibility","visible");put(this.staticLayer,.85);
        if(!done)this.raf=requestAnimationFrame(v=>this.tick(v));else this.last=0;
        return;
      }
      const alpha=1;
      // The static image is shown at rest, not blended behind the scene
      // on every frame when the far plane is already opaque.
      const showStatic=false;
      this.css(this.staticLayer,"visibility",showStatic?"visible":"hidden");
      if(showStatic)put(this.staticLayer,coefficient(.5));
      put(this.layers.far,coefficient(0));put(this.layers.mid,coefficient(.5));put(this.layers.near,coefficient(1));
      const p=profiles[this.tier], state=this.shadowState;
      // Smooth onset at neutral, stable offset and opacity independent of input jitter.
      const response=smooth(.022,.19,mag)*Math.pow(mag,1.28-.62*this.opts.shadowResponse/100);
      const reach=max*(this.opts.shadowReach/100)*.72*spread;
      const shadowOpacity=p.shadow?response*this.opts.shadow/100*.88:0;
      const sd=Math.min(delta,40),sa=1-Math.exp(-sd/105),oa=1-Math.exp(-sd/125);
      const sx=clamp(x*(max*coefficient(.82)-reach),-limit,limit);
      const sy=clamp(y*(max*coefficient(.82)-reach)+response*reach*.20,-limit,limit);
      state.x+=(sx-state.x)*sa;state.y+=(sy-state.y)*sa;state.opacity+=(shadowOpacity-state.opacity)*oa;
      const shadowDone=Math.abs(sx-state.x)+Math.abs(sy-state.y)<.045&&Math.abs(shadowOpacity-state.opacity)<.002;
      if(shadowDone){state.x=sx;state.y=sy;state.opacity=shadowOpacity;}
      if(this.layers.shadow){
        this.css(this.layers.shadow,"transform","translate3d("+state.x.toFixed(2)+"px,"+state.y.toFixed(2)+"px,0)");
        this.css(this.layers.shadow,"opacity",state.opacity.toFixed(3));
        if(!p.shadow&&state.opacity<.002){this.layers.shadow.remove();this.layers.shadow=null;this.shadowCanvas=null;}
      }
      const glowTarget=p.light?mag*this.opts.light/100*.35:0;
      this.glowOpacity+=(glowTarget-this.glowOpacity)*oa;
      const glowDone=Math.abs(glowTarget-this.glowOpacity)<.002;
      if(glowDone)this.glowOpacity=glowTarget;
      this.css(this.glow,"transform","translate3d("+(-x*3).toFixed(2)+"%,"+(-y*3).toFixed(2)+"%,0)");
      this.css(this.glow,"opacity",this.glowOpacity.toFixed(3));
      if(!p.light&&glowDone)this.glow.style.display="none";
      this.css(this.root,"opacity",alpha>=.999?"1":alpha.toFixed(3));
      if(!done||!shadowDone||!glowDone)this.raf=requestAnimationFrame(v=>this.tick(v));else this.last=0;
    }
    reset(){
      cancelAnimationFrame(this.raf);this.raf=0;this.last=0;this.x=this.y=this.tx=this.ty=this.rawX=this.rawY=0;this.base=null;this.previewUntil=0;this.shadowState={x:0,y:0,opacity:0};this.glowOpacity=0;if(this.layers?.shadow)this.layers.shadow.style.opacity="0";this.glow.style.opacity="0";this.root.style.opacity=0;this.staticLayer.style.transform="";this.staticLayer.style.visibility="";this.lastCss=new WeakMap();this.frameSum=this.frameCount=this.frameMiss=0;
    }
    clear(){
      this.generation++;this.active=false;this.ready=false;this.reset();this.btn.hidden=true;this.scene.replaceChildren();this.layers=null;this.master=null;this.pendingTier=null;this.shadowCanvas=null;this.src=null;this.depth=null;this.regionKey=null;this.surfaceKey=null;
    }
    async apply(src,m,filter){
      this.root.style.filter=filter||"none";
      const oldMode=this.opts?.inputMode;this.opts=normalize(m);
      if(oldMode!==this.opts.inputMode){
        this.inputSource=this.opts.inputMode==="auto"?defaultInput():this.opts.inputMode;
        this.root.dataset.input=this.inputSource;this.base=null;this.previewUntil=0;
        this.rawX=this.rawY=0;this.rawSource=this.inputSource;
      }
      if(!this.opts.cutLayers||!src){this.clear();return;}
      this.active=true;this.refreshPermission();
      const regionKey=m.v===2?String(m.regions||"")+String(m.effects||"")+String(m.matte||"")+String(m.detail||"")+JSON.stringify(m.objects||[])+String(m.manual)+String(m.geoSupport):"",skin=surfaceKey(this.opts);
      if(this.src===src&&this.depth===m.depth&&this.regionKey===regionKey&&this.cutKey===JSON.stringify(this.opts.cutLayers||[])&&this.surfaceKey===skin&&(this.ready||this.building)){
        if(reduced.matches){this.reset();this.stage.classList.remove("jh-motion-active");}
        else if(this.ready){this.stage.classList.add("jh-motion-active");this.target(this.rawX,this.rawY,this.rawSource,true);}
        return;
      }
      const generation=++this.generation;this.reset();this.ready=false;this.ceiling=deviceProfile();this.tier=this.ceiling;this.quality=profiles[this.tier].name;this.root.dataset.quality=this.quality;this.root.style.display="";this.glow.style.display="none";this.scene.replaceChildren();this.layers=null;this.master=null;this.pendingTier=null;this.shadowCanvas=null;this.frameRate=0;this.switches=0;this.src=src;this.depth=m.depth;this.regionKey=regionKey;this.cutKey=JSON.stringify(this.opts.cutLayers||[]);this.surfaceKey=skin;this.building=true;
      if(reduced.matches){this.building=false;this.stage.classList.remove("jh-motion-active");return;}
      this.stage.classList.remove("jh-motion-active");
      try{
        // Wait until content and static wallpaper can paint.
        await idle();const im=await readImage(src);if(generation!==this.generation)return;
        const layers=await buildLayers(im,this.opts,masterLimit(touch.matches,this.ceiling),()=>generation===this.generation);if(generation!==this.generation)return;
        this.master=layers;this.setTier(this.ceiling,true);
        this.ready=true;if(reduced.matches)this.stage.classList.remove("jh-motion-active");else {this.stage.classList.add("jh-motion-active");this.target(0,0,this.inputSource,true);}this.refreshPermission();
      }catch(e){if(generation===this.generation){this.fallbackPhoto();console.warn("J-HUSH 3D → chuyển động ảnh nhẹ:",e.message);}}
      finally{if(generation===this.generation)this.building=false;}
    }
    fallbackPhoto(){
      // No canvas required: even weak devices and images without CORS can use a
      // single composited transform. User reduced-motion still takes precedence.
      this.scene.replaceChildren();this.layers=null;this.master=null;this.pendingTier=null;this.shadowCanvas=null;this.quality="photo";this.root.dataset.quality="photo";
      this.root.style.opacity=0;this.root.style.display="none";this.ready=true;
      this.stage.classList.add("jh-motion-active");this.target(0,0,this.inputSource,true);this.refreshPermission();
    }
    destroy(){
      this.clear();window.removeEventListener("deviceorientation",this.onMotion);window.removeEventListener("pointermove",this.onPointer);window.removeEventListener("pointerdown",this.onDown);document.removeEventListener("pointerleave",this.onLeave);
      document.removeEventListener("visibilitychange",this.onVisible);window.removeEventListener("orientationchange",this.onRotate);screen.orientation?.removeEventListener?.("change",this.onRotate);
      fine.removeEventListener?.("change",this.onFine);reduced.removeEventListener?.("change",this.onReduced);this.mutation.disconnect();this.btn.remove();this.root.remove();
    }
  }
  function apply(stage,staticLayer,tint,state,filter){
    if(state.stageBgType!=="motion"||!state.stageBgMotion||!state.stageBgImage){const old=engines.get(stage);if(old){old.destroy();engines.delete(stage);}return;}
    let e=engines.get(stage);if(!e){e=new Engine(stage,staticLayer,tint);engines.set(stage,e);}
    e.apply(state.stageBgImage,state.stageBgMotion,filter);
  }
  window.JHUSHMotion={importLayers,apply,normalize,controls,direction,tiltVector,
    stop(stage){const e=engines.get(stage);if(e){e.destroy();engines.delete(stage);}},
    getInput(stage){const e=engines.get(stage);return e?{source:e.inputSource,ready:e.ready,quality:e.quality,mode:e.opts.inputMode,layers:e.layers?.stats||null,performance:{target:60,callbackRate:e.frameRate,tier:e.quality,switches:e.switches,ceiling:profiles[e.ceiling].name,planes:e.layers?3:0,shadow:!!e.layers?.shadow,pendingQuality:e.pendingTier?profiles[e.pendingTier.tier].name:null,shadowOpacity:e.shadowState.opacity,shadowOffset:[e.shadowState.x,e.shadowState.y]},position:[e.x,e.y],target:[e.tx,e.ty]}:null;},
    layerPreview(stage,kind,target){const e=engines.get(stage),c=e?.layers?.[kind]||e?.master?.[kind];if(!c||!target)return false;target.width=c.width;target.height=c.height;target.getContext("2d").drawImage(c,0,0);return true;},
    testMove(stage,x,y){const e=engines.get(stage);if(e&&e.canInput()){e.previewUntil=performance.now()+1200;e.target(clamp(x,-1,1),clamp(y,-1,1),"preview");return true;}return false;},
    recalibrate(stage){const e=engines.get(stage);if(e){e.base=null;e.previewUntil=0;e.target(0,0,e.inputSource);}},
    enable(stage){const e=engines.get(stage);return e?e.enable():Promise.resolve();}
  };
})();
