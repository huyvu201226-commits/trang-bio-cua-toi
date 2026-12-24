(() => {
  'use strict';
  const S=window.JHSchedule;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const mark='jh.svg';
  const $=x=>document.getElementById(x);
  const brand=s=>s&&s!=='Tên Thương Hiệu'?s:'J-HUSH';
  const make=(node,tag,cls)=>{
    const el=document.createElement(tag);el.className=cls;node.append(el);return el;
  };
  const attr=(el,k,v)=>el.setAttribute(k,v);
  const glyphs={
    facebook:'<path fill="currentColor" d="M14.5 23V13.2h3.3l.5-3.8h-3.8V7c0-1.1.3-1.8 1.9-1.8h2V1.7c-.4-.05-1.6-.17-3-.17-3.2 0-5.3 1.92-5.3 5.47v2.4H7v3.8h3.1V23z"/>',
    tiktok:'<path fill="currentColor" d="M14 2h3a5 5 0 0 0 5 5v3.5q-3 0-5-1.5v7a6.8 6.8 0 1 1-7-6.9v3.6a3.3 3.3 0 1 0 3.3 3.3V2Z"/>',
    instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.5" cy="6.5" r=".65" fill="currentColor"/>',
    youtube:'<rect x="2" y="5" width="20" height="14" rx="4"/><path fill="currentColor" stroke="none" d="M10 8l6 4-6 4Z"/>',
    zalo:'<path d="M21 11q0 9-11 9l-6 1 1-4Q2 14 3 9q1-6 9-6 9 0 9 8Z"/><path d="M9 8h6l-6 7h6"/>',
    default:'<path d="m9 14 6-6M7 9l-3 3a5 5 0 1 0 7 7l3-3m-4-9 3-3a5 5 0 0 1 7 7l-3 3"/>'
  };
  function linkIcon(node,data,url){
    const el=node.querySelector('.platform-icon');
    if(!el)return;
    el.hidden=!url||!node.querySelector('.link-media').hidden;
    if(el.hidden)return;
    const key=Object.keys(glyphs).find(k=>(url+' '+data.title).toLowerCase().includes(k))||'default';
    el.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+glyphs[key]+'</svg>';
  }
  function logoOf(c,state){
    return c.logoMode==='avatar' ? S.media(state.avatar) : c.logoMode==='upload'?S.media(c.logo):'';
  }
  // Chỉ dùng nguồn do chủ trang chọn. Không có dữ liệu nền trong chủ đề.
  function scene(parent,c,state,onEnter,report=()=>{}){
    const root=make(parent,'div','jw-scene');
    root.dataset.layout=c.layout;root.dataset.effect=c.lights.join(' ');
    root.style.setProperty('--jw-accent',c.accent);root.style.setProperty('--jw-zoom',c.scale/100);
    root.style.backgroundColor=state.stageBgColor||'#10192b';
    const hex=String(state.stageBgColor||'').match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
    const pale=hex&&(Number('0x'+hex[1])*.299+Number('0x'+hex[2])*.587+Number('0x'+hex[3])*.114>155);
    const video=/\.(webm|mp4)([?#]|$)/i.test(c.url);
    let media=null;
    if(c.url&&!(video&&(reduce.matches||navigator.connection?.saveData))){
      media=make(root,video?'video':'img','jw-source');
      if(video){media.autoplay=true;media.muted=true;media.loop=true;media.playsInline=true;}
      else{media.alt='';media.referrerPolicy='no-referrer';}
      media.onerror=()=>{media.hidden=true;root.classList.toggle('jw-light',!!pale);root.querySelector('.jw-dim')?.remove();report('Không mở được nền đã chọn. Đang dùng màu nền trang.');};
      media.style.objectPosition=c.focus+'% 50%';media.src=c.url;
      make(root,'div','jw-dim').style.opacity=c.dim/100;
    }
    root.classList.toggle('jw-light',!!pale&&!media);
    const dust=make(root,'div','jw-dust');attr(dust,'aria-hidden','true');
    if(c.lights.includes('spark')){
      for(let i=0;i<30;i++){
        const p=make(dust,'i','');
        p.style.cssText='left:'+((i*37.1+8)%96+2)+'%;top:'+((i*i*2.43+i*30.31+8)%94+3)+'%;--lag:-'+(i*.517)+'s;--dot:'+(i%4===0?4.5:1.9)+'px';
      }
    }
    const group=make(root,'div','jw-center');
    const lockup=make(group,'div','jw-logo-title');
    const sign=make(lockup,'div','jw-sign');
    const src=logoOf(c,state);
    function resizeBrand(conf){
      root.style.setProperty('--jw-type',conf.titleScale/100);
      root.style.setProperty('--jw-cut',conf.logoZoom/100);
      root.style.setProperty('--jw-x',conf.logoX+'%');
      root.style.setProperty('--jw-y',conf.logoY+'%');
    }
    resizeBrand(c);
    const showNameOnly=()=>{
      sign.hidden=true;
      root.dataset.logo='none';
    };
    if(src){
      const clip=make(sign,'div','jw-round');
      const logo=make(clip,'img','jw-logo');
      logo.alt='';logo.referrerPolicy='no-referrer';
      logo.onerror=()=>{
        if(!root.isConnected)return;
        showNameOnly();sign.replaceChildren();report('Không mở được logo. Trang sẽ chỉ hiện tên.');
      };
      logo.src=src;
    }else showNameOnly();
    const title=make(lockup,'div','jw-name');
    title.textContent=c.name||brand(state.brandName);
    if(title.textContent.length>12)title.classList.add('jw-long');
    const intro=make(group,'p','jw-intro');intro.textContent=c.intro;intro.hidden=!c.intro;
    const hint=make(group,'small','jw-hint');
    root.tabIndex=0;
    attr(root,'role','button');
    function setReminder(conf){
      hint.textContent=conf.label;
      attr(root,'aria-label',[title.textContent,conf.intro,conf.label].filter(Boolean).join(' · '));
    }
    setReminder(c);
    // Chỉ vào trang khi trình duyệt xác nhận cú chạm. Cuộn hoặc phóng to không kích hoạt.
    let used=false;
    function activate(e){
      if(e.type==='click'&&e.button>0)return;
      e.preventDefault();
      e.stopPropagation();
      if(used||!root.isConnected)return;
      used=true;
      onEnter();
    }
    function onKey(e){
      if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&(e.key==='Enter'||e.key===' '))activate(e);
    }
    root.addEventListener('click',activate);
    root.addEventListener('keydown',onKey);
    const manageVideo=()=>{
      if(!media||!video)return;
      if(document.hidden||reduce.matches)media.pause();else media.play()?.catch(()=>{});
    };
    if(video)document.addEventListener('visibilitychange',manageVideo);
    function sync(next){
      if(c.url!==next.url||logoOf(c,state)!==logoOf(next,state)||c.lights.join()!==next.lights.join())return false;
      root.dataset.layout=next.layout;resizeBrand(next);
      root.style.setProperty('--jw-accent',next.accent);
      root.style.setProperty('--jw-zoom',next.scale/100);
      if(media){media.style.objectPosition=next.focus+'% 50%';const dim=root.querySelector('.jw-dim');if(dim)dim.style.opacity=next.dim/100;}
      title.textContent=next.name||brand(state.brandName);
      title.classList.toggle('jw-long',title.textContent.length>12);
      intro.textContent=next.intro;intro.hidden=!next.intro;
      setReminder(next);
      return true;
    }
    return {hint,root,sync,stop(){
      used=true;
      root.removeEventListener('click',activate);
      root.removeEventListener('keydown',onKey);
      document.removeEventListener('visibilitychange',manageVideo);
      if(video&&media){media.onerror=null;media.pause();media.removeAttribute('src');media.load();}
      root.remove();
    }};
  }
  function modal(label){
    const dialog=make(document.body,'dialog','jw-dialog');attr(dialog,'aria-label',label);
    if(dialog.showModal)dialog.showModal();else attr(dialog,'open','');
    document.documentElement.classList.add('jw-open');
    return {dialog,close(){
      if(dialog.open)dialog.close?.();
      dialog.remove();document.documentElement.classList.remove('jw-open');
    }};
  }
  let state,config,gate=null,layer=null,entered=false,timer,active=null,signature='',readyCallback;
  function refresh(force=false){
    if(!entered)return;
    clearTimeout(timer);
    const chosen=S.pick(config);
    if(force||chosen!==active){
      const expire=!!active&&!chosen;
      const effective=S.combine(config.daily,chosen);
      const key=JSON.stringify(effective);
      active=chosen;
      if(key!==signature){
        signature=key;layer?.();
        layer=window.JHCelebrate?.display($('stage'),effective,true,!expire);
      }
    }
    if(config.events.some(e=>e.enabled&&e.mode!=='always')&&!document.hidden){
      timer=setTimeout(()=>refresh(),60015-Date.now()%60000);
    }
  }
  function enter(){
    if(entered)return;
    entered=true;
    if(gate){
      const g=gate;gate=null;
      g.dialog.classList.add('jw-out');
      const done=()=>{g.content.stop();g.close();};
      if(reduce.matches)done();else setTimeout(done,310);
    }
    try{refresh(true);}finally{readyCallback?.();}
  }
  function paintGate(){
    gate.content?.stop();
    gate.content=scene(gate.dialog,config,state,enter);
    gate.dialog.focus({preventScroll:true});
  }
  function open(raw,{onDone}={}){
    state=raw;config=S.normalize(raw.welcome);readyCallback=onDone;
    document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else refresh();});
    window.addEventListener('pageshow',()=>refresh());
    if(!config.enabled){enter();return enter;}
    try{
      gate=modal('Chào mừng đến với '+(config.name||brand(state.brandName)));
      gate.dialog.addEventListener('keydown',e=>{
        if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&e.target===gate?.dialog&&['Enter',' '].includes(e.key)){e.preventDefault();enter();}
      });
      gate.dialog.addEventListener('cancel',e=>{e.preventDefault();enter();});
      paintGate();
    }catch(err){gate?.close();gate=null;enter();console.warn(err);}
    return enter;
  }
  function update(raw){
    if(!config)return;
    const next=S.normalize(raw.welcome);
    const changed=next.lights.join()!==config.lights.join()||state.avatar!==raw.avatar||state.brandName!==raw.brandName||state.stageBgColor!==raw.stageBgColor||
      Object.keys(next).some(k=>!['events','daily','lights'].includes(k)&&config[k]!==next[k]);
    state=raw;
    config=next;
    if(gate&&!config.enabled)enter();
    else if(gate&&changed)paintGate();
    else refresh(true);
  }
  window.JHWelcome=Object.freeze({normalize:S.normalize,open,update,scene,modal,linkIcon,logoOf,mark});
})();
