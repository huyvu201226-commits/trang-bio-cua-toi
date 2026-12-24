/* Bộ sticker của từng sự kiện. Không gửi ảnh cho dịch vụ tách nền. */
(() => {
  'use strict';
  const S=window.JHSchedule, W=window.JHWelcome;
  const $=id=>document.getElementById(id);
  const isSymbol=src=>src.startsWith('symbol:');
  const viewImage=(src,cors=false)=>new Promise((resolve,reject)=>{
    const img=new Image();
    img.referrerPolicy='no-referrer';
    if(cors&&src.startsWith('https:'))img.crossOrigin='anonymous';
    const end=err=>{
      clearTimeout(timer);img.onload=img.onerror=null;
      if(err)reject(Error(cors?'Nguồn ảnh không cho phép sửa trực tiếp. Hãy tải ảnh từ máy hoặc dán ảnh.':'Ảnh không mở được. Hãy chọn tệp hoặc dùng link HTTPS trực tiếp.'));
      else resolve(img);
    };
    const timer=setTimeout(()=>end(true),12000);
    img.onload=()=>end(!img.naturalWidth);img.onerror=()=>end(true);img.src=src;
  });
  const hex=c=>'#'+Array.from(c).slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('');
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
  function edgeColor({width:w,height:h,data:px}){
    const groups=new Map();
    let best=0,result=[255,255,255];
    function sample(i){
      const p=i*4;
      if(px[p+3]<235)return;
      const group=(px[p]>>4)*256+(px[p+1]>>4)*16+(px[p+2]>>4);
      const n=1+(groups.get(group)||0);
      groups.set(group,n);
      if(n>best){best=n;result=px.slice(p,p+3);}
    }
    for(let x=0;x<w;x++){sample(x);sample((h-1)*w+x);}
    for(let y=1;y<h-1;y++){sample(y*w);sample(y*w+w-1);}
    return hex(result);
  }
  // Chỉ sửa kênh alpha của màu được chọn. Mặc định đi từ mép để bảo vệ chi tiết bên trong.
  function mask(original,out,color,tol,edgeOnly){
    const {data:src,width:w,height:h}=original, pixels=w*h;
    out.set(src);
    const visit=new Uint8Array(pixels),queue=new Int32Array(pixels);
    let cursor=0,n=0,changed=0,left=0;
    const add=i=>{if(!visit[i]){visit[i]=1;queue[n++]=i;}};
    if(edgeOnly){
      for(let x=0;x<w;x++){add(x);add((h-1)*w+x);}
      for(let y=0;y<h;y++){add(y*w);add(y*w+w-1);}
    }else for(let j=0;j<pixels;j++)add(j);
    const feather=Math.min(18,tol*.38);
    while(cursor<n){
      const i=queue[cursor++],p=i*4;
      if(src[p+3]){
        const delta=Math.max(Math.abs(src[p]-color[0]),Math.abs(src[p+1]-color[1]),Math.abs(src[p+2]-color[2]));
        if(delta>tol+feather)continue;
        const keep=delta<=tol?0:(delta-tol)/feather;
        out[p+3]=Math.round(src[p+3]*keep);
        if(out[p+3]!==src[p+3])changed++;
        if(keep>0)continue;
      }
      if(!edgeOnly)continue;
      if(i%w>0)add(i-1);
      if(i%w<w-1)add(i+1);
      if(i>=w)add(i-w);
      if(i<pixels-w)add(i+w);
    }
    for(let p=3;p<out.length;p+=4)if(out[p]>12)left++;
    return {changed,left};
  }
  function smallDialog(name,html){
    const wrap=W.modal(name),box=wrap.dialog;
    box.classList.add('st-modal');
    box.innerHTML=`<section class="st-box"><h2>${name}</h2>${html}<p class="st-notice" role="status"></p>
      <div class="st-foot"><button type="button" class="st-cancel">Hủy</button><button type="button" class="st-go">Áp dụng</button></div></section>`;
    const dismiss=()=>{if(box.isConnected)wrap.close();};
    box.querySelector('.st-cancel').onclick=dismiss;
    box.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
    return {box,dismiss,ok:box.querySelector('.st-go'),note:box.querySelector('.st-notice')};
  }
  function newEvent(create){
    const {box,ok,note,dismiss}=smallDialog('Tạo sự kiện của bạn',`
      <label>Tên sự kiện<input id="stEventName" maxlength="40" placeholder="Ví dụ: Sinh nhật J-HUSH" autocomplete="off"></label>
      <label>Thời gian<select id="stRepeat"><option value="once">Một lần</option><option value="annual">Lặp hằng năm · dương lịch</option><option value="always">Luôn bật</option></select></label>
      <div id="stDates"><label>Bắt đầu<input id="stFrom" type="datetime-local"></label><label>Kết thúc<input id="stTo" type="datetime-local"></label>
      <p>Giờ Việt Nam · UTC+7</p></div>
      <label class="st-check"><input type="checkbox" id="stEnabled" checked> Bật sự kiện sau khi lưu</label>
      <p>Bạn tự chọn sticker, ánh sáng và viền ở bước tiếp theo.</p>`);
    ok.textContent='Tạo sự kiện';
    $('stFrom').value=S.wall();$('stTo').value=S.wall(Date.now()+86400000);
    $('stRepeat').onchange=()=>{$('stDates').hidden=$('stRepeat').value==='always';};
    $('stEventName').focus();
    ok.onclick=()=>{
      const name=$('stEventName').value.trim();
      if(!name){note.textContent='Nhập tên sự kiện.';$('stEventName').focus();return;}
      const ev={...S.preset(5),name,from:$('stFrom').value,to:$('stTo').value,mode:$('stRepeat').value,
        enabled:$('stEnabled').checked,fx:[],frame:'none',stickers:[],size:64};
      if(!S.valid(ev)){
        note.textContent=ev.mode==='annual'?'Nhập đủ hai mốc ngày, giờ khác nhau.':'Giờ kết thúc phải sau giờ bắt đầu.';return;
      }
      dismiss();create(ev);
    };
  }
  function cutout(img,save){
    const {box,dismiss,ok,note}=smallDialog('Xóa nền đơn sắc',`
      <p>Chạm màu nền trong ảnh để chọn màu cần xóa. Ô caro biểu thị phần trong suốt.</p>
      <div class="st-compare"><div><span>Ảnh gốc</span><canvas class="st-grid" id="stOriginal"></canvas></div>
      <div><span>Xem trước</span><canvas class="st-grid" id="stResult"></canvas></div></div>
      <div class="st-options"><label>Màu nền<input type="color" id="stColor"></label>
        <label>Độ dung sai <output id="stVal"></output><input type="range" min="0" max="130" value="22" id="stTol"></label></div>
      <label class="st-check"><input type="checkbox" id="stEdge" checked> Chỉ xóa vùng nối với mép ảnh</label>`);
    const before=$('stOriginal'),after=$('stResult'),color=$('stColor'),tol=$('stTol'),edges=$('stEdge');
    const scale=Math.min(1,480/Math.max(img.naturalWidth,img.naturalHeight));
    const w=before.width=after.width=Math.max(1,Math.round(img.naturalWidth*scale));
    const h=before.height=after.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=before.getContext('2d'),dest=after.getContext('2d');
    let original,out;
    try{
      ctx.drawImage(img,0,0,w,h);
      original=ctx.getImageData(0,0,w,h);out=dest.createImageData(w,h);
    }catch{
      dismiss();throw Error('Không thể đọc màu trên ảnh này. Hãy tải tệp PNG hoặc WebP từ máy.');
    }
    color.value=edgeColor(original);let raf=0;
    function render(){
      raf=0;
      const {changed,left}=mask(original,out.data,rgb(color.value),+tol.value,edges.checked);
      dest.putImageData(out,0,0);$('stVal').value=tol.value;
      ok.disabled=!changed||!left;
      note.textContent=!left?'Toàn bộ ảnh sẽ biến mất. Hãy giảm dung sai hoặc đổi màu.':
        !changed?'Chưa có điểm ảnh phù hợp. Hãy chọn lại màu nền.':'';
    }
    function schedule(){ok.disabled=true;if(!raf)raf=requestAnimationFrame(()=>{if(box.isConnected)render();});}
    for(const node of [before,after])node.onclick=e=>{
      const r=node.getBoundingClientRect();
      const x=Math.max(0,Math.min(w-1,Math.floor((e.clientX-r.left)*w/r.width)));
      const y=Math.max(0,Math.min(h-1,Math.floor((e.clientY-r.top)*h/r.height)));
      const i=(y*w+x)*4;
      if(!original.data[i+3]){note.textContent='Phần này đã trong suốt.';return;}
      color.value=hex(original.data.slice(i,i+3));schedule();
    };
    [color,tol].forEach(node=>node.addEventListener('input',schedule));
    edges.onchange=()=>{cancelAnimationFrame(raf);render();};
    render();
    ok.onclick=async()=>{
      if(ok.disabled)return;
      ok.disabled=true;
      const fields=[color,tol,edges];
      const lock=v=>{fields.forEach(el=>el.disabled=v);before.inert=after.inert=v;};
      lock(true);
      try{
        const blob=await new Promise(resolve=>after.toBlob(resolve,'image/png'));
        if(!blob)throw Error('Không xuất được ảnh.');
        const source=await prepareLinkImage(blob,130000,480,false);
        if(box.isConnected){save(source);dismiss();}
      }catch(err){if(box.isConnected){note.textContent=err.message;lock(false);ok.disabled=false;}}
    };
  }
  const markup=`
    <div class="st-heading"><h2>Bộ sticker</h2><span id="stCount"></span></div>
    <p id="stCap" hidden>Để chuyển động mượt, mỗi lượt sẽ chọn ngẫu nhiên 32 mẫu trong bộ.</p>
    <div id="stFiles" class="st-drop">
      <div class="st-commands">
        <label class="wd-pick">Thêm ảnh<input type="file" id="file-sticker" accept="image/png,image/webp,image/jpeg,image/gif,image/avif" multiple hidden></label>
        <button id="stPaste" type="button"><svg width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" aria-hidden="true"><path d="M8 5H4v16h16V5h-4M8 3h8v5H8zM8 13h8m-8 4h6"/></svg>Dán ảnh</button>
      </div>
      <button type="button" id="stSheet">Tách nhiều sticker từ một ảnh</button>
      <p>Chọn nhiều ảnh, kéo thả hoặc dùng Ctrl + V. Ảnh đã tách nền giữ nguyên phần trong suốt.</p>
      <input id="stFallback" type="text" autocomplete="off" hidden aria-label="Dán ảnh thủ công" placeholder="Nhấn Ctrl + V hoặc chạm giữ và chọn Dán">
    </div>
    <div class="st-gallery" id="stGallery"></div>
    <div class="st-commands st-tools" id="stTools" hidden>
      <button id="stCut" type="button">Xóa nền đơn sắc</button>
      <button id="stRestore" type="button" hidden>Khôi phục ảnh</button>
      <button id="stRemove" type="button" class="wd-delete">Bỏ sticker</button>
    </div>
    <p id="stInfo" role="status" aria-live="polite"></p>
    <div class="st-row">
      <input id="stSource" type="text" aria-label="Link ảnh hoặc biểu tượng" placeholder="Link HTTPS hoặc emoji" maxlength="4096" autocomplete="off">
      <button type="button" id="stInsert">＋ Thêm</button>
    </div>
    <div class="st-symbols" id="stSymbols"></div>
    <label class="wd-range">Kích thước tối đa<output data-unit=" px"></output><input type="range" id="wd-size" data-key="size" min="16" max="200"></label>
    <div class="st-ratios" id="stRatios"></div>
    <p id="stSizeHint"></p>
    <button id="stRun" type="button">Thử sticker rơi</button>
    <details><summary>Biểu tượng dự phòng</summary>
      <label>Khi bộ trống hoặc ảnh không tải được<input id="wdIcon" type="text" data-key="icon" maxlength="8"></label>
    </details>`;

  function create({current,valid,visible,budget,changed,redraw,pending,replay}){
    let owner=null,selected=-1,snapshot=[],info='';
    const history=new WeakMap();
    const undo=e=>{if(!history.has(e))history.set(e,new Map());return history.get(e);};
    const active=(e)=>valid(e)&&current()===e;
    const message=(t,bad=false)=>{
      info=t;$('stInfo').textContent=t;$('stInfo').classList.toggle('wd-error',bad);
    };
    function ratios(){
      const n=current().size;
      const values=[.3,.5,.75,1].map(f=>Math.round(f*n));
      $('stRatios').replaceChildren(...values.map((v,i)=>{
        const el=document.createElement('span'),dot=document.createElement('i');
        dot.style.width=(7+i*4)+'px';el.append(dot,v+' px');return el;
      }));
      $('stSizeHint').textContent='Cỡ rơi ngẫu nhiên từ '+values[0]+' đến '+n+' px theo cạnh dài.';
    }
    function highlight(){
      const e=current(),src=e.stickers[selected];
      [...$('stGallery').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
      $('stTools').hidden=!src;$('stCut').hidden=!src||isSymbol(src);
      $('stRestore').hidden=!src||!undo(e).has(src);
      $('stRemove').setAttribute('aria-label','Bỏ sticker '+(selected+1));
    }
    function render(force=false){
      const e=current();
      const list=e.stickers;
      if(owner!==e){
        owner=e;selected=0;force=true;$('stSource').value='';$('stFallback').hidden=true;message('');
      }
      if(!force&&snapshot.length===list.length&&snapshot.every((x,i)=>x===list[i]))return;
      selected=Math.min(list.length-1,Math.max(0,selected));snapshot=list.slice();
      $('stCount').textContent=list.length+' mẫu';
      $('stCap').hidden=list.length<=32;
      $('stGallery').replaceChildren(...list.map((src,i)=>{
        const b=document.createElement('button');b.type='button';b.className='st-grid';
        b.setAttribute('aria-label','Chọn sticker '+(i+1));b.title='Sticker '+(i+1);
        if(isSymbol(src))b.textContent=src.slice(7);
        else{
          const img=document.createElement('img');img.alt='';img.referrerPolicy='no-referrer';img.decoding='async';
          img.onerror=()=>{b.textContent='Lỗi ảnh';b.classList.add('st-broken');};
          img.src=src;b.append(img);
        }
        b.onclick=()=>{selected=i;highlight();message('Đang chọn sticker '+(i+1)+'.');};
        return b;
      }));
      highlight();ratios();
      if(!list.length&&!info)message('Bộ trống. Trang dùng biểu tượng dự phòng.');
    }
    function refresh(e){
      if(!valid(e))return;
      changed();
      if(active(e)&&visible()){render(true);redraw();}
    }
    function add(e,src){
      if(!valid(e)||!src||e.stickers.includes(src))return false;
      if(src.length+8>budget())throw Error('Bộ nhớ trang gần đầy. Hãy dùng link ảnh HTTPS.');
      e.stickers.push(src);
      if(active(e))selected=e.stickers.length-1;
      return true;
    }
    let queue=Promise.resolve();
    function files(input,e=current()){
      const items=Array.from(input).filter(f=>f&&/^image\/(jpeg|png|webp|gif|avif|bmp|pjpeg)$/i.test(f.type));
      if(!items.length){message('Chọn PNG, WebP, JPG, AVIF hoặc GIF.',true);return;}
      pending(1);
      queue=queue.then(async()=>{
        let added=0,dupes=0,errors=[];
        for(let i=0;i<items.length;i++){
          if(!valid(e))break;
          if(active(e))message('Đang xử lý ảnh '+(i+1)+'/'+items.length+'…');
          try{
            const file=items[i];
            const allowance=Math.min(110000,budget()-16);
            const url=await prepareLinkImage(file,allowance,420,file.type==='image/gif');
            if(!valid(e))break;
            if(add(e,url))added++;else dupes++;
          }catch(err){errors.push(err.message);}
        }
        if(added)refresh(e);
        if(active(e)){
          const msg=['Đã thêm '+added+' ảnh.',dupes?'Bỏ qua '+dupes+' ảnh trùng.':'',errors.length?errors.length+' ảnh chưa thêm. '+errors[0]:''];
          message(msg.filter(Boolean).join(' '),!!errors.length);
          if(added)$('stFallback').hidden=true;
        }
      }).catch(err=>{if(active(e))message(err.message,true);}).finally(()=>pending(-1));
    }
    async function insert(raw,e=current()){
      const value=raw.trim();
      if(!value){message('Nhập link ảnh HTTPS hoặc một biểu tượng.',true);return;}
      const src=S.media(value)||(!value.includes(':')&&!value.includes('/')&&Array.from(value).length<=12?'symbol:'+value:'');
      if(!src){message('Dùng link ảnh HTTPS hoặc biểu tượng ngắn.',true);return;}
      pending(1);
      try{
        if(!isSymbol(src))await viewImage(src);
        if(!valid(e))return;
        const ok=add(e,src);
        if(ok)refresh(e);
        if(active(e)){
          if($('stSource').value.trim()===value)$('stSource').value='';
          message(ok?'Đã thêm sticker.':'Sticker này đã có trong bộ.');
        }
      }catch(err){if(active(e))message(err.message,true);}
      finally{pending(-1);}
    }
    function manual(){
      const box=$('stFallback');
      box.hidden=false;box.value='';box.focus();
      message('Dán vào ô trên bằng Ctrl + V, ⌘ + V hoặc chạm giữ rồi chọn Dán.');
    }
    async function paste(){
      const e=current();
      if(!navigator.clipboard?.read){manual();return;}
      pending(1);
      try{
        const list=await navigator.clipboard.read();
        if(!active(e)||!visible())return;
        const images=[];
        for(const item of list){
          const type=['image/png','image/webp','image/jpeg','image/avif','image/gif'].find(t=>item.types.includes(t));
          if(type)images.push(await item.getType(type));
        }
        if(images.length)files(images,e);
        else if(list[0]?.types.includes('text/plain')){
          const str=(await (await list[0].getType('text/plain')).text()).trim();
          if(S.media(str))await insert(str,e);
          else message('Chưa có ảnh trong bộ nhớ tạm. Hãy sao chép ảnh rồi dán lại.',true);
        }else manual();
      }catch{if(active(e)&&visible())manual();}
      finally{pending(-1);}
    }
    function extract(dt){
      const blobs=Array.from(dt?.items||[]).filter(i=>i.kind==='file'&&i.type.startsWith('image/')).map(i=>i.getAsFile()).filter(Boolean);
      return blobs.length?blobs:Array.from(dt?.files||[]).filter(i=>i.type.startsWith('image/'));
    }
    document.addEventListener('paste',event=>{
      if(!visible()||document.querySelector('dialog[open]'))return;
      const dt=event.clipboardData;if(!dt)return;
      const images=extract(dt);
      if(images.length){event.preventDefault();files(images);return;}
      if(event.target===$('stFallback')){
        event.preventDefault();
        const text=dt.getData('text/plain');
        if(S.media(text))insert(text);
        else message('Không tìm thấy ảnh. Hãy sao chép ảnh hoặc chọn Thêm ảnh.',true);
      }
    });
    $('stSheet').onclick=()=>{
      const e=current(),src=e.stickers[selected];
      if(!window.JHSheet){message('Hãy cập nhật tệp sticker-sheet.js từ thư mục Web.',true);return;}
      JHSheet.open({
        smallDialog,viewImage,extract,hex,rgb,budget,source:src&&!isSymbol(src)?src:null,
        commit(items,total){
          if(!active(e)||!visible())throw Error('Bạn đã đổi sự kiện. Hãy mở lại công cụ tách ảnh.');
          const unique=items.filter(src=>!e.stickers.includes(src));
          if(unique.reduce((sum,src)=>sum+src.length+8,0)>budget())throw Error('Trang gần đầy. Hãy chọn ít hình hơn.');
          if(unique.length){
            e.stickers.push(...unique);
            selected=e.stickers.length-1;refresh(e);
          }
          message('Đã thêm '+unique.length+' sticker.'+(total>unique.length?' Bỏ qua '+(total-unique.length)+' hình trùng.':'')+' Bấm Lưu thay đổi để áp dụng.');
        }
      });
    };
    $('stPaste').onclick=paste;
    $('file-sticker').onchange=ev=>{const list=Array.from(ev.target.files);ev.target.value='';if(list.length)files(list);};
    const drop=$('stFiles');
    drop.ondragover=ev=>{ev.preventDefault();drop.classList.add('over');};
    drop.ondragleave=()=>drop.classList.remove('over');
    drop.ondrop=ev=>{
      ev.preventDefault();drop.classList.remove('over');
      const images=extract(ev.dataTransfer);
      if(images.length)files(images);else insert(ev.dataTransfer.getData('text/plain'));
    };
    $('stInsert').onclick=()=>insert($('stSource').value);
    $('stSource').onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();insert(ev.currentTarget.value);}};
    for(const glyph of ['✦','❄','💙','🌸','🎁','⭐','🎈','🧧']){
      const button=document.createElement('button');button.type='button';button.textContent=glyph;
      button.setAttribute('aria-label','Thêm '+glyph);button.onclick=()=>insert(glyph);
      $('stSymbols').append(button);
    }
    $('stRemove').onclick=()=>{
      const e=current();if(selected<0)return;
      const [src]=e.stickers.splice(selected,1);undo(e).delete(src);
      message('');refresh(e);
    };
    $('stCut').onclick=async()=>{
      const e=current(),src=e.stickers[selected],index=selected;
      if(!src||isSymbol(src))return;
      $('stCut').disabled=true;
      try{
        const image=await viewImage(src,true);
        if(!active(e)||!visible()||e.stickers[index]!==src||index!==selected)return;
        cutout(image,edited=>{
          if(!active(e)||e.stickers[index]!==src)return;
          if(edited.length-src.length>budget())throw Error('Không đủ chỗ trống để lưu ảnh đã xóa nền.');
          if(e.stickers.includes(edited))throw Error('Ảnh này đã có trong bộ sticker.');
          const past=undo(e),old=past.get(src)||src;
          past.delete(src);past.set(edited,old);e.stickers[index]=edited;refresh(e);
          message('Đã xóa nền cho ảnh đã chọn. Bạn có thể khôi phục trong phiên này.');
        });
      }catch(err){if(active(e))message(err.message,true);}
      finally{$('stCut').disabled=false;}
    };
    $('stRestore').onclick=()=>{
      const e=current(),src=e.stickers[selected],old=undo(e).get(src);
      if(!old)return;
      if(old.length-src.length>budget()){message('Không đủ chỗ để khôi phục ảnh.',true);return;}
      undo(e).delete(src);
      if(e.stickers.includes(old))e.stickers.splice(selected,1);
      else e.stickers[selected]=old;
      refresh(e);message('Đã khôi phục ảnh gốc.');
    };
    $('stRun').onclick=replay;
    return {render,ratios};
  }
  window.JHStickerEditor=Object.freeze({markup,create,newEvent,mask,edgeColor});
})();

