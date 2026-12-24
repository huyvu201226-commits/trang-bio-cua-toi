(() => {
  'use strict';
  const S=window.JHSchedule, W=window.JHWelcome;
  if(!S||!W)return;
  const corners=['Trên trái','Trên phải','Dưới phải','Dưới trái'];
  const lights={
    glow:['Ánh sáng dịu','Sau tên hoặc logo'],spark:['Bụi sao','Lấp lánh xung quanh'],
    orbit:['Quỹ đạo sáng','Bao quanh logo'],pulse:['Nhịp sáng','Dòng nhắc sáng nhẹ'],reveal:['Hiện dần','Logo và lời chào']
  };
  const glyph={
    play:'M8 5v14l11-7z', phone:'M7 2h10q1 0 1 2v16q0 2-1 2H7q-1 0-1-2V4q0-2 1-2M11 19h2',
    wide:'M3 4h18v13H3zM8 21h8M12 17v4',full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
    replay:'M4 10a8 8 0 1 1 1 7M4 4v6h6',close:'M5 5l14 14M19 5 5 19',back:'m10 5-7 7 7 7M3 12h18',
    check:'M4 12l5 5L20 6',
    tune:'M3 7h10m4 0h4M3 17h4m4 0h10M13 5h4v4h-4zM7 15h4v4H7z',
    clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2',
    star:'M12 2q0 10 10 10-10 0-10 10 0-10-10-10Q12 12 12 2Z',frame:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M8 8h8v8H8z'
  };
  const icon=k=>`<svg viewBox="0 0 24 24" width="17" height="17" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${glyph[k]}"/></svg>`;
  const opts=obj=>Object.entries(obj).map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
  const btn=(id,body,cls='')=>`<button type="button" id="${id}" class="${cls}">${body}</button>`;
  const range=(key,label,min,max,unit='px')=>`<label class="wd-range">${label}<output data-unit="${unit}"></output><input type="range" min="${min}" max="${max}" data-key="${key}" id="wd-${key}"></label>`;
  const select=(key,label,options)=>`<label>${label}<select data-key="${key}" id="wd-${key}">${opts(options)}</select></label>`;
  const check=(id,caption)=>`<label class="wd-switch"><input type="checkbox" id="${id}"><i></i><span>${caption}</span></label>`;
  const choices=(obj,group)=>Object.entries(obj).map(([k,[title,detail]])=>`<label class="wd-choice"><input type="checkbox" id="fx-${k}" data-group="${group}" value="${k}"><span>${title}<small>${detail}</small></span></label>`).join('');
  const photo=(key,caption)=>`<div class="wd-photo" data-asset="${key}">
    <label>${caption}<input type="url" maxlength="4096" placeholder="https://…" data-key="${key}" id="wd-${key}"></label>
    <div class="wd-inline"><img hidden alt="Ảnh đã chọn"><label class="wd-pick">Tải ảnh<input type="file" hidden accept="image/png,image/webp,image/jpeg,image/gif,image/avif" id="file-${key}"></label>
    ${btn('clear-'+key,'Bỏ ảnh','wd-text')}</div><p class="wd-error" role="alert"></p></div>`;
  const listCorners=corners.map((n,i)=>`<label><input id="corner-${i+1}" type="checkbox" data-corner="${i+1}"><b>${i+1}</b> ${n}</label>`).join('');
  const lightColors=[['#72ddff','Xanh băng'],['#77f3bd','Ngọc bích'],['#b29aff','Tím'],['#ff94cd','Hồng'],['#ff665c','Đỏ'],['#ffd37b','Vàng'],['#ffffff','Trắng']];
  const toneNames={edge:'Màu viền thẻ',halo:'Màu hào quang avatar',frame:'Màu viền trang'};
  const tonePicker=k=>`<section id="wdTone-${k}" class="wd-tone" aria-label="${toneNames[k]}" hidden>
    <div class="wd-tone-top"><label for="wd-${k}Color">${toneNames[k]}</label>
      <button type="button" aria-label="${toneNames[k]} theo màu chủ đạo" class="wd-auto" id="wdAuto-${k}">Theo chủ đạo</button>
    </div>
    <div class="wd-tone-row">
      <div class="wd-tone-edit">
        <input type="color" id="wd-${k}Color" aria-label="${toneNames[k]}" title="Chọn màu tùy ý">
        <input id="wdHex-${k}" type="text" aria-label="Mã HEX · ${toneNames[k]}" maxlength="7" spellcheck="false" autocomplete="off">
        <label for="wd-${k}Color">Chọn màu</label>
      </div>
      <div class="wd-swatches">${lightColors.map(([color,name])=>`<button type="button" data-swatch="${color}" style="--swatch:${color}" aria-label="${toneNames[k]} · ${name}" title="${name}"></button>`).join('')}</div>
    </div>
    <p class="wd-error" hidden id="wdErr-${k}" role="status">Nhập 6 ký tự HEX, ví dụ #72DDFF.</p>
    </section>`;
  const template=`
    <div class="wd-title"><div><h1 id="wdTitle"></h1><p id="wdSub"></p></div>
      ${check('wdEnabled','Đang bật')}</div>
    <div class="wd-grid">
      <section class="wd-preview">
        <div class="wd-toolbar"><div class="wd-seg">${btn('wdPhone',icon('phone')+'Điện thoại')}${btn('wdDesktop',icon('wide')+'Máy tính')}</div>
        ${btn('wdExpand',icon('full')+'Phóng to','wd-text')}</div>
        <div class="wd-screen"><div id="wdDevice"><div id="wdFrame"></div></div></div>
        <div class="wd-actions">${btn('wdReplay',icon('replay')+'Phát lại')}${btn('wdTry',icon('play')+'Thử từ màn chào')}</div>
        <p id="wdNote"></p>
      </section>
      <section class="wd-settings">
        <div id="wdIntro">
          <h2>Nhận diện thương hiệu</h2>
          <div class="wd-pair">${select('logoMode','Logo tròn', {none:'Ẩn logo',upload:'Ảnh của bạn',avatar:'Dùng avatar bio'})}
          ${select('layout','Bố cục',{center:'Căn giữa',inline:'Logo ngang tên',low:'Gần cuối màn hình',symbol:'Ẩn tên, giữ logo'})}</div>
          <div id="wdLogo">${photo('logo','Liên kết logo')}</div>
          <div id="wdRoundLogo">
            ${range('scale','Kích thước logo',55,165,'%')}
            <details><summary>Căn ảnh trong khung tròn</summary>
              ${range('logoZoom','Phóng ảnh',100,250,'%')}
              <div class="wd-pair">${range('logoX','Trái → Phải',0,100,'%')}${range('logoY','Trên → Dưới',0,100,'%')}</div>
              ${btn('wdRecenter','Đặt lại vị trí và độ phóng','wd-text')}
            </details>
          </div>
          <label>Tên hiển thị<input type="text" data-key="name" maxlength="40" placeholder="Dùng tên trên trang bio" id="wdName"></label>
          ${range('titleScale','Cỡ chữ tên',65,145,'%')}
          <label>Lời giới thiệu<textarea maxlength="150" rows="2" id="wdCopy" data-key="intro" placeholder="Viết vài lời đón khách…"></textarea></label>
          <label>Dòng nhắc nhỏ<input type="text" data-key="label" maxlength="42" placeholder="Chạm để tiếp tục" id="wdLabel"></label>
          <hr><h2>Ánh sáng và chuyển động</h2>
          <div class="wd-choices">${choices(lights,'lights')}
            <label class="wd-choice wd-color"><input data-key="accent" type="color"><span>Màu nhấn<small>Logo, tên và sao</small></span></label></div>
          <details><summary>Nền màn chào</summary>
            <p>Chọn nền riêng hoặc để trống để dùng màu nền bio. Hiệu ứng không đổi nền.</p>
            <div class="wd-inline"><select id="wdRepo" aria-label="Kho ảnh trên GitHub"><option value="">Kho GitHub · N-n-ng</option></select>${btn('wdFetch','Tải danh sách')}</div>
            <label>Link ảnh hoặc video MP4, WebM<input id="wdURL" data-key="url" maxlength="4096" type="url" placeholder="https://…"></label>
            <div class="wd-pair">${range('dim','Độ tối',0,100,'%')}${range('focus','Tâm ảnh',0,100,'%')}</div>
          </details>
        </div>
        <div id="wdParty">
          <div class="st-event-row"><select id="wdSelect" aria-label="Chọn sự kiện"></select>
            <button type="button" id="stNewEvent">＋ Thêm sự kiện</button></div>
          <div class="wd-inline wd-preset">
            <select id="wdAdd" aria-label="Tạo từ mẫu"><option value="">Hoặc dùng mẫu có sẵn…</option>${opts(S.presets.map(p=>p[0]))}</select>
          </div>
          <p id="wdNow"></p>
          <div class="wd-seg wd-pages">${btn('wdFx',icon('star')+'Hiệu ứng')}${btn('wdCorners',icon('frame')+'Viền & góc')}${btn('wdTime',icon('clock')+'Lịch')}</div>
          <div id="wdEffects">
            <div id="wdMixLine"><label class="wd-choice"><input type="checkbox" id="wdMix"><span>Kèm hiệu ứng thường ngày<small>Gộp các mục đã tích và chỉ phát mỗi hiệu ứng một lần.</small></span></label></div>
            <h2>Ánh sáng và tương tác</h2>
            <div class="wd-choices">${choices(Object.fromEntries(Object.entries(S.effects).slice(7)),'fx')}</div>
            ${tonePicker('edge')}${tonePicker('halo')}
            <h2>Khi vào trang</h2>
            <div class="wd-choices">${choices(Object.fromEntries(Object.entries(S.effects).slice(0,7)),'fx')}</div>
            <div id="wdStickers" class="wd-section">
              ${window.JHStickerEditor.markup}
            </div>
            <hr><h2>Bảng màu</h2>
            <div class="wd-palette">${[0,1,2].map((n)=>`<label><input type="color" data-color="${n}">${['Chủ đạo','Phụ','Nhấn'][n]}</label>`).join('')}</div>
            <p>Pháo và hạt dùng bảng màu này. Bạn có thể chọn màu riêng cho viền và hào quang.</p>
            <div class="wd-pair">${range('duration','Thời gian rơi',2,15,' giây')}${range('density','Mật độ',10,100,'%')}</div>
          </div>
          <div id="wdDecor">
            ${select('frame','Kiểu trang trí',{none:'Tắt trang trí',tile:'Một ảnh cho các góc',image:'Ảnh khung toàn màn hình',line:'Viền mảnh',corners:'Góc ánh sao',frost:'Góc bông tuyết'})}
            ${tonePicker('frame')}
            <div id="wdCustom">
              ${photo('border','Link ảnh trang trí')}
              <p>Dùng PNG hoặc WebP trong suốt. <a href="https://www.google.com/search?tbm=isch&amp;q=transparent+corner+decoration+png" target="_blank" rel="noopener noreferrer">Tìm ảnh góc</a></p>
              <div id="wdOrient" class="wd-pair">
                ${select('origin','Góc ban đầu',Object.fromEntries(corners.map((n,i)=>[i+1,(i+1)+' · '+n])))}
                ${select('orient','Tự chỉnh hướng',{mirror:'Lật đối xứng',rotate:'Xoay theo góc',fixed:'Giữ nguyên'})}
              </div>
            </div>
            <div id="wdCornerSet">
              <h2>Góc hiển thị</h2>
              <div class="wd-corners">${listCorners}</div>
              <p>Tích các góc cần hiện. Ảnh tự co theo màn hình và giữ tỉ lệ gốc.</p>
              ${range('width','Kích thước tối đa',16,420)}
            </div>
            <div id="wdEdge">
              ${range('inset','Cách mép',0,60)}
              ${range('opacity','Độ hiện rõ',10,100,'%')}
              <div id="wdRound">${range('radius','Bo góc khung',0,56)}</div>
            </div>
          </div>
          <div id="wdSchedule">
            <div id="wdDates">
              <label>Tên sự kiện<input type="text" maxlength="40" data-key="name" id="wdEventName"></label>
              ${select('mode','Lặp lại',{annual:'Hằng năm · dương lịch',once:'Một lần',always:'Luôn bật'})}
              <div id="wdDatesRange">
                <label>Bắt đầu<input type="datetime-local" data-key="from" id="wdFrom"></label>
                <label>Kết thúc<input type="datetime-local" data-key="to" id="wdTo"></label>
                <p id="wdCalendarInfo"></p>
              </div>
              <div class="wd-inline">${btn('wdFirst','Ưu tiên sự kiện')}${btn('wdDelete','Xóa sự kiện','wd-delete')}</div><hr>
            </div>
            <h2>Kiểm tra lịch</h2>
            <label>Chọn thời điểm · giờ Việt Nam<input type="datetime-local" id="wdClock"></label>
            <p id="wdForecast"></p>${btn('wdSim',icon('play')+'Thử theo lịch')}
            <h2>Thứ tự ưu tiên</h2>
            <p>Dịp đang bật đứng trước sẽ được chọn nếu trùng lịch. Tích “Kèm hiệu ứng thường ngày” nếu muốn dùng cả hai.</p>
            <div id="wdAgenda"></div>
          </div>
        </div>
      </section>
    </div>
    <div class="wd-import">
      <button id="wdExport" type="button" class="wd-text">Xuất hiệu ứng</button>
      <label class="wd-pick">Nhập hiệu ứng<input type="file" hidden id="wdImport" accept=".json,application/json"></label>
      <small>Gồm sticker, ánh sáng, chuyển động, khung và lịch.</small>
    </div>
    <div class="wd-savebar">
      <span id="wdStatus" role="status" aria-live="polite"></span>
      ${btn('wdUndo','Hoàn tác','wd-text')}${btn('wdQuick',icon('full')+'Xem thử','wd-mobile')}
      ${btn('wdSave',icon('check')+'Lưu thay đổi','wd-primary')}
    </div>`;


  function previewBio(host,state,draft){
    host.innerHTML=`<div class="jr-area mode-preview"><div class="jr-wall"></div>
      <div class="jr-wrap"><div class="jr-card page-card">
        <div class="jr-cover"></div>
        <div class="jr-photo"><img alt=""></div>
        <h2 class="brand-name"></h2><p class="brand-desc"></p>
        <div class="links"></div>
      </div></div></div>`;
    const el=host.firstElementChild, find=sel=>el.querySelector(sel);
    el.style.setProperty('--card-scale',state.cardScale||1);
    el.style.backgroundColor=state.stageBgColor||'#10192b';
    const setImage=(target,src)=>{const url=S.media(src);if(url)target.style.backgroundImage='url('+JSON.stringify(url)+')';};
    const wall=find('.jr-wall');
    let video;
    if(state.stageBgType==='image'){
      setImage(wall,state.stageBgImage);wall.style.backgroundSize=state.stageBgFit==='contain'?'contain':'cover';
      wall.style.backgroundPosition=(state.stageBgPositionX??50)+'% '+(state.stageBgPositionY??50)+'%';
    }else if(state.stageBgType==='video'&&S.media(state.stageBgVideo,true)&&!navigator.connection?.saveData&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      video=document.createElement('video');video.muted=true;video.autoplay=true;video.playsInline=true;video.loop=true;video.src=state.stageBgVideo;wall.append(video);
    }
    wall.style.opacity=1-(state.stageBgOverlay??.22);
    setImage(find('.jr-cover'),state.cover);
    find('.jr-photo img').src=S.media(state.avatar)||W.mark;
    if(!S.media(state.avatar))find('.jr-photo img').classList.add('jr-monogram');
    find('.brand-name').textContent=state.brandName||'J-HUSH';
    find('.brand-desc').textContent=state.brandDesc||'';
    for(const link of (state.links||[]).slice(0,8)){
      const card=document.createElement('div');card.className='link-card layout-compact';
      card.innerHTML='<span class="platform-icon"></span><div class="link-body"><div class="link-title"></div><div class="link-desc"></div></div>';
      card.querySelector('.link-title').textContent=link.title||'';
      card.querySelector('.link-desc').textContent=link.desc||'';
      card.style.setProperty('--card-color',link.color||'#86baff');
      if(S.media(link.image)){
        const img=document.createElement('img');img.src=S.media(link.image);img.alt='';card.firstChild.replaceWith(img);
        if(link.layout==='banner')card.className='link-card layout-banner';
      }else W.linkIcon(card,link,link.url);
      find('.links').append(card);
    }
    const syncVideo=()=>{if(document.hidden)video.pause();else video.play()?.catch(()=>{});};
    if(video)document.addEventListener('visibilitychange',syncVideo);
    return ()=>{if(video){document.removeEventListener('visibilitychange',syncVideo);video.pause();video.removeAttribute('src');video.load();}el.remove();};
  }
  function create({getState,save,demo=false}){
    const root=document.getElementById('designer');
    const $=id=>document.getElementById(id);
    root.innerHTML=template;
    root.querySelectorAll('.wd-pick').forEach(label=>{
      label.tabIndex=0;label.setAttribute('role','button');
      label.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();label.querySelector('input').click();}};
    });
    const all=sel=>Array.from(root.querySelectorAll(sel));
    const on=(id,fn)=>$(id).addEventListener('click',fn);
    const hide=(id,no)=>$(id).hidden=!!no;
    const pressed=(id,yes)=>$(id).setAttribute('aria-pressed',String(yes));
    let draft,idx=-1,tab=false,page='effects',wide=false,dirty=false,pending=0,busy=false,revision=0,serial=0;
    let previewCleanup,liveScene,stopFx,previewTimer,mode,expanded,lastBio,photoToken=0;
    const current=()=>idx<0?draft.daily:draft.events[idx];
    const data=()=>tab==='welcome'?draft:current();
    function status(s,error=false){$('wdStatus').textContent=s;$('wdStatus').classList.toggle('bad',error);}
    function changed(){
      dirty=true;++revision;status('Chưa lưu');
    }
    function reset(){
      ++serial;photoToken++;draft=S.normalize(getState().welcome);dirty=false;idx=-1;page='effects';
      $('wdClock').value=S.wall();status(demo?'Bản thử · không ghi Firebase':'');
      if(tab)fill();
    }
    const sample=()=>tab==='welcome'?S.pick(draft):idx<0?null:{...current(),enabled:true};
    function combined(event){
      const daily=tab==='events'&&idx===-1?{...draft.daily,enabled:true}:draft.daily;
      return S.combine(S.normalizeEvent(daily,5),event?S.normalizeEvent(event,idx):null);
    }
    function stopPreview(){
      clearTimeout(previewTimer);stopFx?.();previewCleanup?.();liveScene=stopFx=previewCleanup=null;
      $('wdFrame').replaceChildren();lastBio=null;
    }
    function draw(kind=tab==='welcome'?'welcome':'bio',play=true){
      clearTimeout(previewTimer);
      if(!tab||expanded)return;
      const host=$('wdFrame'),state=getState();
      stopFx?.();stopFx=null;
      if(mode==='welcome'&&kind==='welcome'&&!play&&liveScene?.sync(S.normalize(draft)))return;
      if(mode!==kind||kind==='welcome'||lastBio!==state){
        stopPreview();mode=kind;
        if(mode==='welcome'){liveScene=W.scene(host,S.normalize(draft),state,()=>draw('bio'),t=>$('wdNote').textContent=t);previewCleanup=liveScene.stop;}
        else{previewCleanup=previewBio(host,state,draft);lastBio=state;}
      }
      if(kind==='bio')stopFx=JHCelebrate.display(host,combined(sample()),play);
      $('wdNote').textContent=matchMedia('(prefers-reduced-motion: reduce)').matches?'Thiết bị đang bật Giảm chuyển động.':
        tab==='events'?'Xem thử '+(idx<0?'hiệu ứng thường ngày':current().name)+' kể cả khi đang tắt.':'Chạm bất kỳ đâu trong màn chào để xem bio.';
    }
    function resize(){
      if(!tab)return;
      const device=$('wdDevice'),frame=$('wdFrame'),w=wide?1280:390,h=wide?800:814;
      const width=Math.max(1,Math.min(device.parentElement.clientWidth-14,wide?900:Math.max(168,Math.min(290,innerHeight*(innerWidth<761?.235:.246)))));
      device.style.width=width+'px';device.style.height=width*h/w+'px';
      frame.style.width=w+'px';frame.style.height=h+'px';frame.style.transform='scale('+width/w+')';
    }
    function switchDevice(isWide){
      pressed('wdPhone',!isWide);pressed('wdDesktop',isWide);wide=isWide;
      $('wdDevice').classList.toggle('wide',wide);resize();draw(mode);
    }
    function fullscreen(fromGate=false,simulate=false){
      stopPreview();expanded=W.modal('Xem thử giao diện');
      const {dialog,close}=expanded;
      const area=document.createElement('div');area.className='wd-big';dialog.append(area);
      let remove,release;
      const resetArea=()=>{remove?.();release?.();remove=release=null;area.replaceChildren();};
      function run(gate){
        resetArea();
        if(gate)remove=W.scene(area,S.normalize(draft),getState(),()=>run(false)).stop;
        else{
          remove=previewBio(area,getState(),draft);
          const fx=simulate?S.combine(draft.daily,S.pick(draft,$('wdClock').value)):combined(sample());
          release=JHCelebrate.display(area,fx);
        }
      }
      const controls=document.createElement('div');controls.className='wd-floating';
      controls.innerHTML=btn('wdAgain',icon('replay')+'Phát lại')+btn('wdClose',icon('close')+'Đóng');
      dialog.append(controls);
      function done(){
        resetArea();close();expanded=null;
        if(tab)draw(undefined,false);
      }
      on('wdClose',done);on('wdAgain',()=>run(fromGate));dialog.addEventListener('cancel',ev=>{ev.preventDefault();done();});
      expanded.done=done;run(fromGate);$('wdClose').focus({preventScroll:true});
    }
    const tones=Object.keys(toneNames).map(k=>{
      const section=$('wdTone-'+k),picker=$('wd-'+k+'Color'),hex=$('wdHex-'+k),auto=$('wdAuto-'+k),err=$('wdErr-'+k);
      const swatches=[...section.querySelectorAll('[data-swatch]')];
      const key=k+'Color';
      function showColor(){
        const e=current();
        section.hidden=k==='frame'?!['line','corners','frost'].includes(e.frame):
          k==='edge'?!e.fx.includes('edge')&&!e.fx.includes('lift'):!e.fx.includes('halo');
        const color=(e[key]||e.colors[0]).toLowerCase();
        if(picker.value!==color)picker.value=color;
        if(document.activeElement!==hex)hex.value=color.toUpperCase();
        section.style.setProperty('--tone',color);
        auto.setAttribute('aria-pressed',String(!e[key]));
        swatches.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.swatch===color)));
      }
      function setColor(value){
        if(tab!=='events'||(value&&!/^#[0-9a-f]{6}$/i.test(value)))return;
        const e=current();
        err.hidden=true;hex.removeAttribute('aria-invalid');
        if(e[key]!==value){
          e[key]=value;
          changed();
          // Chỉ thay biến màu. Không tạo lại nội dung, canvas hoặc hình sticker.
          if(mode==='bio')JHCelebrate.updateTones($('wdFrame'),idx<0?e:S.combine(draft.daily,e));
        }
        showColor();
      }
      auto.onclick=()=>setColor('');
      swatches.forEach(b=>b.onclick=()=>setColor(b.dataset.swatch));
      picker.oninput=picker.onchange=()=>setColor(picker.value);
      hex.oninput=()=>{
        const color=hex.value.trim().replace(/^#/,'');
        err.hidden=true;hex.removeAttribute('aria-invalid');
        if(/^[a-f0-9]{6}$/i.test(color))setColor('#'+color.toLowerCase());
      };
      hex.onblur=()=>{
        if(!/^#?[0-9a-f]{6}$/i.test(hex.value.trim())){
          hex.value=picker.value.toUpperCase();err.hidden=false;
        }else{hex.value=picker.value.toUpperCase();err.hidden=true;}
      };
      hex.onkeydown=e=>{
        if(e.key==='Enter'){e.preventDefault();hex.blur();}
        if(e.key==='Escape'){e.preventDefault();hex.value=picker.value.toUpperCase();hex.blur();}
      };
      return ()=>{err.hidden=true;showColor();};
    });
    function meta(){
      const d=data(),live=S.pick(draft),isIntro=tab==='welcome',holiday=idx>=0;
      $('wdEnabled').checked=d.enabled;
      $('wdEnabled').nextElementSibling.nextElementSibling.textContent=d.enabled?'Đang bật':'Đang tắt';
      $('wdTitle').textContent=isIntro?'Màn chào':'Hiệu ứng';
      $('wdSub').textContent=isIntro?'Chỉnh logo và dòng nhắc. Khách chạm bất kỳ đâu để vào bio.':'Dùng hàng ngày hoặc tự tạo sự kiện và hẹn giờ.';
      hide('wdIntro',!isIntro);hide('wdParty',isIntro);
      hide('wdLogo',draft.logoMode!=='upload');
      hide('wdRoundLogo',draft.logoMode==='none');
      const ava=$('wd-logoMode').querySelector('[value=avatar]');
      if(isIntro){
        ava.disabled=!S.media(getState().avatar);
        ava.textContent=ava.disabled?'Chưa có avatar bio':'Dùng avatar bio';
      }
      const noLogo=isIntro&&!W.logoOf(draft,getState());
      $('wd-layout').querySelectorAll('option').forEach(opt=>{opt.disabled=noLogo&&['inline','symbol'].includes(opt.value);});
      $('fx-orbit').closest('label').hidden=noLogo;
      if(isIntro&&noLogo&&['inline','symbol'].includes(draft.layout)){
        draft.layout='center';$('wd-layout').value='center';
      }
      hide('wdEffects',page!=='effects');hide('wdDecor',page!=='decor');hide('wdSchedule',page!=='time');
      pressed('wdFx',page==='effects');pressed('wdCorners',page==='decor');pressed('wdTime',page==='time');
      const ev=current();
      if(!isIntro)tones.forEach(refresh=>refresh());
      hide('wdMixLine',!holiday);$('wdMix').checked=ev.mix;
      hide('wdStickers',!ev.fx.includes('stickers'));
      if(!isIntro&&ev.fx.includes('stickers'))stickerUI.render();
      hide('wdEdge',ev.frame==='none');
      hide('wdCustom',!['image','tile'].includes(ev.frame));
      hide('wdOrient',ev.frame!=='tile');hide('wdCornerSet',!['tile','corners','frost'].includes(ev.frame));
      hide('wdRound',!['line','image','frost'].includes(ev.frame));
      hide('wdDates',!holiday);hide('wdDatesRange',ev.mode==='always');
      $('wdFirst').disabled=idx<=0;
      $('wdCalendarInfo').textContent=!S.valid(ev)?'Kiểm tra lại thời gian bắt đầu và kết thúc.':
        ev.mode==='annual'?'Giờ Việt Nam. Chỉ lấy ngày, tháng và giờ. Nếu kết thúc sớm hơn ngày bắt đầu, lịch kéo sang năm sau.':'Giờ Việt Nam. Hiệu ứng tự tắt ngay khi đến giờ kết thúc.';
      $('wdNow').textContent=holiday?(ev.enabled?(live===ev?'Đang trong lịch phát.':'Đã bật lịch. Đang áp dụng '+(live?.name||'chế độ thường ngày')+'.'):'Sự kiện đang tắt. Bật công tắc để áp dụng theo lịch.'):'Dùng mỗi ngày. Các dịp lễ có thể thêm hiệu ứng riêng.';
      if(!isIntro&&holiday&&ev.enabled&&!ev.mix&&!ev.fx.length&&ev.frame==='none')$('wdNow').textContent+=' Chưa chọn hiệu ứng hoặc viền cho sự kiện này.';
      $('wdForecast').textContent='Sẽ hiện '+(S.pick(draft,$('wdClock').value)?.name||'chế độ thường ngày')+' theo cài đặt hiện tại.';
      $('wdAgenda').replaceChildren();
      draft.events.forEach((e,i)=>{
        const b=document.createElement('button');b.type='button';b.textContent=(i+1)+'. '+e.name;
        const badge=document.createElement('small');badge.textContent=e.enabled?(live===e?'Đang hiện':'Đã bật'):'Tắt';
        b.append(badge);b.onclick=()=>{idx=i;fill();};$('wdAgenda').append(b);
      });
      for(const option of $('wdSelect').options){
        if(option.value!=='-1'){
          const e=draft.events[+option.value];if(e)option.textContent=e.name+(e.enabled?' · Bật':'');
        }
      }
      for(const box of all('[data-asset]')){
        const val=d[box.dataset.asset],img=box.querySelector('img'),msg=box.querySelector('p');
        const src=S.media(val);
        img.hidden=!src;msg.textContent=val&&!src?'Dùng ảnh trực tiếp qua HTTPS.':'';
        if(src&&img.getAttribute('src')!==src){
          img.onerror=()=>{img.hidden=true;msg.textContent='Ảnh không mở được. Kiểm tra đường dẫn hoặc tải tệp từ máy.';};
          img.referrerPolicy='no-referrer';img.src=src;
        }else if(!src){img.onerror=null;img.removeAttribute('src');}
      }
    }
    function fill(){
      const dropdown=$('wdSelect');dropdown.replaceChildren(new Option('Thường ngày','-1'));
      draft.events.forEach((ev,i)=>dropdown.add(new Option(ev.name,i)));
      dropdown.value=String(idx);
      for(const el of all((tab==='welcome'?'#wdIntro':'#wdParty')+' [data-key]')){
        const k=el.dataset.key,value=data()[k];
        el.value=el.type==='url'&&String(value).startsWith('data:')?'':value??'';
        if(el.type==='range')el.previousElementSibling.value=el.value+el.previousElementSibling.dataset.unit;
      }
      all('[data-group]').forEach(el=>el.checked=(el.dataset.group==='lights'?draft.lights:current().fx).includes(el.value));
      all('[data-corner]').forEach(el=>el.checked=current().corners.includes(+el.dataset.corner));
      all('[data-color]').forEach(el=>el.value=current().colors[+el.dataset.color]);
      meta();resize();draw();
    }
    const show=next=>{
      if(expanded)expanded.done();
      tab=next;
      if(!tab){stopPreview();return;}
      if(!draft)reset();
      fill();
    };
    function update(el){
      if(!tab)return;
      const k=el.dataset.key,d=data();
      if(k){
        d[k]=['range','number'].includes(el.type)||k==='origin'?+el.value:el.value;
        if(k==='size')stickerUI.ratios();
        if(el.type==='range'){
          el.previousElementSibling.value=el.value+el.previousElementSibling.dataset.unit;
          if(page==='decor'&&tab==='events'){
            const css={width:'--jf-size',inset:'--jf-pad',radius:'--jf-round'};
            const edge=$('wdFrame').querySelector('.jf-frame');
            if(edge&&(css[k]||k==='opacity')){
              if(k==='opacity')edge.style.opacity=el.value/100;
              else edge.style.setProperty(css[k],el.value+'px');
              changed();return;
            }
          }
        }
        if(el.type==='url')photoToken++;
      }else if(el.dataset.group){
        const g=el.dataset.group;
        d[g]=all('[data-group="'+g+'"]:checked').map(item=>item.value);
      }else if(el.dataset.corner){
        d.corners=all('[data-corner]:checked').map(x=>+x.dataset.corner);
      }else if(el.dataset.color!=null)d.colors[+el.dataset.color]=el.value;
      else if(el.id==='wdMix')d.mix=el.checked;
      else if(el.id==='wdEnabled')d.enabled=el.checked;
      else return;
      changed();
      if(el.type==='url'){
        clearTimeout(previewTimer);
        previewTimer=setTimeout(()=>{meta();draw(undefined,page!=='decor');},450);
        return;
      }
      if(el.dataset.color==='0')tones.forEach(refresh=>refresh());
      if(el.type!=='range'&&el.type!=='color')meta();
      clearTimeout(previewTimer);
      const delay=el.type==='range'?(page==='effects'&&tab==='events'?140:16):65;
      previewTimer=setTimeout(()=>draw(undefined,tab!=='welcome'&&page!=='decor'),delay);
    }
    root.addEventListener('input',ev=>{
      const el=ev.target;
      if(el.id==='wdClock'){meta();return;}
      if(el.type!=='file')update(el);
    });
    $('wdSelect').onchange=()=>{idx=+$('wdSelect').value;fill();};
    $('wdAdd').onchange=()=>{
      if(!$('wdAdd').value)return;
      const i=+$('wdAdd').value;const e=S.preset(i);
      if(i===5){e.name='Dịp mới';e.from=S.wall();e.to=S.wall(Date.now()+86400000);e.mode='once';}
      idx=draft.events.push(e)-1;page='time';$('wdAdd').value='';changed();fill();
    };
    on('wdDelete',()=>{
      if(idx<0||!confirm('Xóa lịch “'+current().name+'” khỏi bản chỉnh sửa?'))return;
      photoToken++;draft.events.splice(idx,1);idx=-1;changed();fill();
    });
    on('wdFirst',()=>{if(idx>0){draft.events.unshift(...draft.events.splice(idx,1));idx=0;changed();fill();}});
    for(const [id,p] of [['wdFx','effects'],['wdTime','time'],['wdCorners','decor']])on(id,()=>{page=p;meta();draw(undefined,page==='effects');});
    on('wdSim',()=>{if(S.dateOK($('wdClock').value))fullscreen(false,true);else status('Chọn thời điểm cần thử.',true);});
    on('wdPhone',()=>switchDevice(false));on('wdDesktop',()=>switchDevice(true));
    on('wdReplay',()=>draw());on('wdTry',()=>fullscreen(true));on('wdQuick',()=>fullscreen(tab==='welcome'));
    on('wdExpand',()=>fullscreen(tab==='welcome'));
    on('wdUndo',()=>{if(!dirty||confirm('Bỏ các chỉnh sửa chưa lưu ở Màn chào và Hiệu ứng?'))reset();});
    function controlPhoto(key){
      const input=$('file-'+key);
      input.onchange=async()=>{
        const file=input.files[0];input.value='';if(!file)return;
        const d=data(),ticket=++photoToken;
        pending++;status('Đang xử lý ảnh…');
        try{
          const src=await prepareLinkImage(file,key==='border'?245000:130000,key==='border'?1600:512,true);
          if(ticket!==photoToken)return;
          d[key]=src;changed();if(data()===d)fill();
        }catch(err){if(ticket===photoToken)status(err.message,true);}
        finally{pending--;}
      };
      on('clear-'+key,()=>{
        ++photoToken;data()[key]='';
        if(key==='logo')draft.logoMode='none';
        changed();fill();
      });
    }
    ['border','logo'].forEach(controlPhoto);
    on('wdRecenter',()=>{Object.assign(draft,{logoX:50,logoY:50,logoZoom:100});changed();fill();});
    const stickerUI=JHStickerEditor.create({
      current,changed,
      valid:ev=>!!draft&&(draft.daily===ev||draft.events.includes(ev)),
      visible:()=>tab==='events'&&page==='effects'&&!expanded&&current().fx.includes('stickers'),
      budget:()=>950000-new TextEncoder().encode(JSON.stringify({...getState(),welcome:draft})).length,
      pending:delta=>{pending+=delta;},
      redraw:()=>draw('bio'),replay:()=>fullscreen(false)
    });
    on('stNewEvent',()=>{
      const ticket=serial;
      JHStickerEditor.newEvent(event=>{
        if(serial!==ticket||!tab)return;
        idx=draft.events.push(event)-1;page='effects';changed();fill();
        status('Đã tạo bản nháp. Tích các hiệu ứng rồi bấm Lưu thay đổi.');
        $('wdSelect').focus({preventScroll:true});
        $('wdParty').scrollIntoView({block:'nearest',behavior:'instant'});
      });
    });
    on('wdFetch',async()=>{
      $('wdFetch').disabled=true;
      try{
        const list=await loadRepoBackgrounds(true);
        $('wdRepo').replaceChildren(new Option('Kho GitHub · N-n-ng',''));
        list.forEach(it=>$('wdRepo').add(new Option(it.name,it.url)));
        status(list.length?'Đã tải danh sách.':'Kho chưa có ảnh hoặc video.');
      }catch{status('Không mở được kho. Bạn có thể dán link trực tiếp.',true);}
      finally{$('wdFetch').disabled=false;}
    });
    $('wdRepo').onchange=()=>{if($('wdRepo').value){draft.url=$('wdRepo').value;changed();fill();}};
    async function commit(){
      if(busy)return;
      if(pending){status('Chờ ảnh xử lý xong.',true);return;}
      if(draft.url&&!S.media(draft.url,true)){status('Kiểm tra link nền màn chào HTTPS.',true);return;}
      if(draft.logoMode==='upload'&&!S.media(draft.logo)){status('Tải ảnh hoặc chọn Ẩn logo.',true);return;}
      for(const e of [draft.daily,...draft.events]){
        const invalid=s=>status(e.name+' · '+s,true);
        if(e.enabled&&!S.valid(e)){invalid('Kiểm tra thời gian trên thẻ Lịch.');return;}
        if(e.stickers.some(v=>!S.stickerSource(v))){invalid('Kiểm tra lại ảnh sticker.');return;}
        if(['tile','image'].includes(e.frame)&&!S.media(e.border)){invalid('Cần ảnh trang trí hoặc chọn Tắt trang trí.');return;}
      }
      const snapshot=S.normalize(draft),ticket=serial,version=revision;
      if(new TextEncoder().encode(JSON.stringify({...getState(),welcome:snapshot})).length>950000){
        status('Trang gần đầy. Giảm số ảnh tải lên hoặc dùng link HTTPS.',true);return;
      }
      busy=true;$('wdSave').disabled=true;status('Đang lưu…');
      try{
        await save(snapshot);
        if(ticket!==serial)return;
        if(revision===version){dirty=false;status(demo?'Đã áp dụng trong bản thử':'Đã lưu màn chào và hiệu ứng');}
        else status('Còn thay đổi chưa lưu');
      }catch(err){if(ticket===serial)status(err.message||'Không lưu được.',true);}
      finally{busy=false;$('wdSave').disabled=false;}
    }
    on('wdSave',commit);
    on('wdExport',()=>{
      const {daily,events,lights,accent}=S.normalize(draft);
      if(pending){status('Chờ ảnh xử lý xong.',true);return;}
      const url=URL.createObjectURL(new Blob([JSON.stringify({kind:'jh-effects-v5',daily,events,lights,accent})],{type:'application/json'}));
      const a=document.createElement('a');a.href=url;a.download='J-HUSH-Hieu-Ung.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
    });
    $('wdImport').onchange=async()=>{
      const ticket=serial,file=$('wdImport').files[0];$('wdImport').value='';if(!file)return;
      try{
        if(file.size>950000)throw Error();
        const input=JSON.parse(await file.text());
        if(input.kind!=='jh-effects-v5'||!input.daily||!Array.isArray(input.events)||!Array.isArray(input.lights)||input.events.length>150)throw Error();
        if(ticket!==serial||!confirm('Thay hiệu ứng và lịch trong bản chỉnh sửa bằng tệp này? Nền và nội dung bio sẽ được giữ nguyên.'))return;
        const {daily,events,lights,accent}=S.normalize(input);
        Object.assign(draft,{daily,events,lights,accent});idx=-1;photoToken++;changed();fill();
      }catch{status('Chọn tệp JSON hiệu ứng J-HUSH V5 hợp lệ.',true);}
    };
    window.addEventListener('beforeunload',ev=>{if(dirty&&!demo){ev.preventDefault();ev.returnValue='';}});
    let sizeTask=0;
    function scheduleSize(){
      if(!tab||sizeTask)return;
      sizeTask=requestAnimationFrame(()=>{sizeTask=0;resize();});
    }
    window.addEventListener('resize',scheduleSize,{passive:true});
    if(window.ResizeObserver)new ResizeObserver(scheduleSize).observe($('wdDevice').parentElement);
    pressed('wdPhone',true);pressed('wdDesktop',false);
    return {show,reset,dirty:()=>dirty,select(i){idx=i;fill();},commit};
  }
  window.JHWelcomeEditor={create,previewBio};
})();

