// Giờ Việt Nam UTC+7. Chủ đề không chứa dữ liệu nền.
(() => {
  'use strict';
  const offset=7*3600000;
  const wall=(n=Date.now())=>new Date(n+offset).toISOString().slice(0,16);
  const year=Number(wall().slice(0,4));
  const text=(s,n=40)=>typeof s==='string'?Array.from(s.trim()).slice(0,n).join(''):'';
  const color=(s,d)=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s)?s:d;
  const num=(n,min,max,d)=>Number.isFinite(n)?Math.min(max,Math.max(min,Math.round(n))):d;
  const one=(s,a)=>a.includes(s)?s:a[0];
  const effects={
    stickers:['Sticker rơi','Bung từ trên cao'],
    spark:['Lấp lánh','Các ngôi sao nhỏ'],
    fireworks:['Pháo hoa','Nở thành chùm sáng'],
    ribbons:['Pháo giấy','Dải màu xoay nhẹ'],
    snow:['Tuyết bay','Hạt trắng trôi chậm'],
    meteor:['Sao băng','Vệt sáng chéo'],
    petals:['Cánh hoa','Rơi theo làn gió'],
    rise:['Hiện lần lượt','Các thẻ liên kết'],
    shine:['Ánh kim','Lướt qua các thẻ'],
    halo:['Hào quang avatar','Viền sáng nhịp chậm'],
    edge:['Viền ánh sáng','Sáng quanh thẻ bio'],
    lift:['Nâng thẻ','Khi chạm hoặc rê chuột'],
    ripple:['Chạm sáng','Vòng sáng khi chạm']
  };
  function media(s,video=false){
    if(typeof s!=='string')return '';
    if(s.length<950000 && /^data:image\/(?:png|webp|jpeg|avif|gif);base64,[a-z0-9+/=]+$/i.test(s))return s;
    if(!s || s.length>4096)return '';
    try{
      const u=new URL(s.trim());
      if(u.protocol!=='https:'||u.username||u.password)return '';
      if(/^(www\.)?github\.com$/i.test(u.hostname)){
        const m=u.pathname.match(/^\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+)$/);
        if(!m)return '';
        u.hostname='raw.githubusercontent.com';u.pathname='/'+m[1]+'/'+m[2]+'/'+m[3];u.search='';
      }
      if(!video && /\.(mp4|webm)$/i.test(u.pathname))return '';
      return u.href;
    }catch{return '';}
  }
  function stickerSource(value){
    if(typeof value!=='string')return '';
    if(value.startsWith('symbol:')) {
      const glyph=text(value.slice(7),12);
      return glyph?'symbol:'+glyph:'';
    }
    return media(value);
  }
  function stickerList(event){
    // V5.0 lưu một ảnh duy nhất trong sticker. Chỉ lưu mảng khi ghi cấu hình mới.
    const input=Array.isArray(event.stickers)?event.stickers:[event.sticker];
    return [...new Set(input.map(stickerSource).filter(Boolean))];
  }
  const presets=[
    ['Giáng sinh','12-20T00:00','12-27T00:00','❄','b4ecff fff8c9 80baff','stickers spark snow rise','frost'],
    ['Năm mới','12-31T18:00','01-03T00:00','✦','ffdb89 fff5d9 96d8ff','fireworks spark ribbons shine','corners'],
    ['Valentine','02-13T18:00','02-15T00:00','♥','ff86ae ffc6d9 fff0d0','stickers petals spark rise','line'],
    ['Quốc khánh','09-01T18:00','09-03T00:00','★','ff5353 ffdb54 fff1ba','stickers fireworks rise','corners'],
    ['Sinh nhật','01-01T00:00','01-02T00:00','🎁','ad9dff 96f7e6 ffd17e','stickers ribbons shine ripple','line'],
    ['Tùy chọn','01-01T00:00','01-02T00:00','✦','74dfff e3f3ff 9aafff','spark rise','none']
  ];
  function preset(i=0){
    const [name,from,to,icon,palette,keys,frame]=presets[i]||presets[0];
    return {mix:false,name,from:year+'-'+from,to:(year+Number(to<from))+'-'+to,icon,
      edgeColor:'',haloColor:'',frameColor:'',colors:palette.split(' ').map(x=>'#'+x),fx:keys.split(' '),frame,
      enabled:false,mode:'annual',duration:5,density:52,size:34,radius:20,width:100,opacity:86,corners:[1,2,3,4],origin:1,inset:0,orient:'mirror',stickers:[],border:''};
  }
  function dateOK(s){
    if(typeof s!=='string'|| !/^[12]\d{3}-\d\d-\d\dT\d\d:\d\d$/.test(s))return false;
    const ms=Date.parse(s+':00Z');
    return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,16)===s;
  }
  function normalizeEvent(s,i){
    if(!s||typeof s!=='object')s={};
    const d=preset(i);
    return {
      enabled:s.enabled===true,mix:s.mix===true,name:text(s.name)||d.name,mode:one(s.mode,['annual','once','always']),
      from:dateOK(s.from)?s.from:'',to:dateOK(s.to)?s.to:'',
      stickers:stickerList(s),icon:text(s.icon,8)||d.icon,border:media(s.border),
      frame:one(s.frame,['none','line','corners','frost','image','tile']),
      edgeColor:color(s.edgeColor,''),haloColor:color(s.haloColor,''),frameColor:color(s.frameColor,''),
      colors:d.colors.map((c,k)=>color(s.colors?.[k],c)),fx:Object.keys(effects).filter(k=>Array.isArray(s.fx)&&s.fx.includes(k)),
      duration:num(s.duration,2,15,5),density:num(s.density,10,100,52),size:num(s.size,16,200,34),
      radius:num(s.radius,0,56,20),width:num(s.width,16,420,100),corners:Array.isArray(s.corners)?[1,2,3,4].filter(c=>s.corners.includes(c)):[1,2,3,4],origin:num(s.origin,1,4,1),inset:num(s.inset,0,60,0),orient:one(s.orient,['mirror','rotate','fixed']),opacity:num(s.opacity,10,100,86)
    };
  }
  function normalize(raw={}){
    const s=raw||{};
    return {
      enabled:s.enabled!==false,name:text(s.name),intro:text(s.intro,150),
      label:text(s.label,42)||'Chạm để tiếp tục',logo:media(s.logo),logoMode:one(s.logoMode,['none','avatar','upload']),
      titleScale:num(s.titleScale,65,145,100),logoZoom:num(s.logoZoom,100,250,100),
      logoX:num(s.logoX,0,100,50),logoY:num(s.logoY,0,100,50),
      layout:one(s.layout,['center','inline','low','symbol']),scale:num(s.scale,55,165,100),
      accent:color(s.accent,'#83e5ff'),dim:num(s.dim,0,100,35),focus:num(s.focus,0,100,50),
      url:media(s.url,true),
      lights:['spark','glow','orbit','pulse','reveal'].filter(k=>Array.isArray(s.lights)?s.lights.includes(k):s.effect===k),
      daily:normalizeEvent(s.daily||{...preset(5),name:'Thường ngày',enabled:true,mode:'always',fx:[]},5),
      events:Array.isArray(s.events)?s.events.map(normalizeEvent):presets.slice(0,4).map((_,i)=>preset(i))
    };
  }
  function valid(e){
    if(e.mode==='always')return true;
    if(!dateOK(e.from)||!dateOK(e.to))return false;
    return e.mode==='annual'?e.from.slice(5)!==e.to.slice(5):e.from<e.to;
  }
  function active(e,now=wall()){
    if(!e.enabled||!valid(e))return false;
    if(e.mode==='always')return true;
    if(e.mode==='once')return now>=e.from && now<e.to;
    const a=e.from.slice(5),b=e.to.slice(5),t=now.slice(5);
    // Không dời ngày 29/02 sang tháng 3 khi năm không nhuận.
    const y=+now.slice(0,4)-(a>b && t<b?1:0);
    if(!dateOK(y+'-'+a)||!dateOK((y+Number(a>b))+'-'+b))return false;
    return a<b ? t>=a && t<b : t>=a || t<b;
  }
  function pick(config,now=wall()){return config.events.find(e=>active(e,now))||null;}
  function combine(daily,holiday){
    const base=daily?.enabled?daily:null;
    if(!holiday)return base&&(base.fx.length||base.frame!=='none')?base:null;
    if(!base||!holiday.mix)return holiday;
    const common={...holiday,fx:[...new Set([...base.fx,...holiday.fx])]};
    if(holiday.frame==='none')for(const key of ['frame','border','width','inset','opacity','radius','orient','origin','corners','frameColor'])common[key]=base[key];
    if(!holiday.fx.includes('stickers'))for(const key of ['icon','stickers','size'])common[key]=base[key];
    if(!holiday.fx.includes('edge')&&!holiday.fx.includes('lift'))common.edgeColor=base.edgeColor||'';
    if(!holiday.fx.includes('halo'))common.haloColor=base.haloColor||'';
    return common;
  }
  window.JHSchedule=Object.freeze({stickerList,stickerSource,combine,wall,valid,active,pick,normalize,normalizeEvent,preset,presets,effects,media,dateOK});
})();
