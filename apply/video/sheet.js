/* ══════════ 영상 제작 신청서 → 고객용 PDF 그대로 뽑기 (2026-12-18 이은총 님) ══════════
   「디자인은 하나도 바꾸지 말 것」 — 그래서 PDF 를 새로 그리지 않습니다.
   받은 PDF 원본(apply/video/sheet.pdf = 「인투마케팅 영상 제작 신청서 (고객용)」)을 그대로 열고,
   제출한 값만 정해진 자리에 «글자 · 체크 표시»로 얹어 내려받게 합니다.
   🔴 sheet.pdf 를 바꾸면 아래 자리(P) 숫자도 다시 재야 합니다(단위 pt · 위에서부터 잰 값).
   🔴 「인투마케팅 작성란 · 견적」은 비워 둡니다(직원이 씀).
   🔴 글꼴을 subset:true 로 넣으면 한글이 빠집니다(12/18 시험) — 통째로 넣습니다.
   글꼴 = Pretendard(원본 PDF 와 같은 글꼴) · pdf-lib · fontkit 은 누를 때만 CDN 에서 받습니다. DB 에 쓰지 않습니다. */
(function(){
"use strict";
var LIB='https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js',
    FK='https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js',
    FONT='https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/public/static/alternative/Pretendard-Medium.ttf',
    SRC='/apply/video/sheet.pdf';
var H=841.92;   /* 쪽 높이(pt) — 아래 숫자는 위에서부터 잰 값이라 뒤집어 씁니다 */

/* 체크 칸 — 왼쪽 위 x, y (한 변 8.25pt) */
var BOX={
  '작업 종류':{'숏폼':[129.4,308.6],'롱폼':[166.9,308.6],'기획만':[204.4,308.6],'편집만':[249.4,308.6],'촬영만':[295.1,308.6],'기타':[340.1,308.6]},
  '수량':{'정기':[129.4,334.1],'단기':[224.6,334.1]},
  '영상 길이':{'1분 이내':[129.4,360.4],'1~3분':[181.1,360.4],'3~10분':[230.6,360.4],'10분 이상':[285.4,360.4]},
  '영상 목적':{'홍보·광고':[129.4,385.9],'채널 운영':[189.4,385.9],'사내·교육':[244.9,385.9],'기타':[305.6,385.9]},
  '보내 주실 자료':{'영상·사진':[129.4,442.9],'대본':[189.4,442.9],'로고':[226.9,442.9],'참고 영상':[264.4,442.9]},
  '추가 요청':{'촬영 필요':[129.4,526.9],'자막':[184.9,526.9],'내레이션':[222.4,526.9],'배경음악':[275.6,526.9]}
};
/* 밑줄 칸 — [왼쪽 x, 오른쪽 x, 밑줄 y, 가운데 맞춤?] */
var LINE={
  name:[129.0,291.8,216.8], boss:[382.5,546.0,216.8], phone:[129.0,291.8,240.0], email:[382.5,546.0,240.0],
  project:[129.0,546.0,263.2],
  week:[174.0,196.5,343.5,1], cnt:[258.8,281.2,343.5,1],
  dueY:[382.5,417.0,345.0,1], dueM:[429.0,452.2,345.0,1], dueD:[464.2,487.5,345.0,1],
  link:[191.2,546.0,473.2], web:[177.0,329.2,496.5], blog:[393.8,546.0,496.5], yt:[177.0,329.2,513.0], ig:[393.8,546.0,513.0],
  appY:[129.0,162.8,627.0,1], appM:[175.5,198.0,627.0,1], appD:[210.8,233.2,627.0,1], sign:[382.5,468.0,627.0,1]
};
var KIND_ETC=[372.0,555.0,317.2];          /* 「기타」 글자 오른쪽 — 기타 작업 내용 */
var REQ={x:128.2,y:578.9,w:418.6,h:27.2};   /* 요청사항 점선 상자 */

function load(src){return new Promise(function(ok,no){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=function(){no(new Error('불러오지 못했습니다: '+src));};document.head.appendChild(s);});}
async function bytes(u){var r=await fetch(u);if(!r.ok)throw new Error('파일을 받지 못했습니다 ('+r.status+')');return r.arrayBuffer();}

/* 화면에서 값 읽기 — 숨긴 칸(「기타」를 끈 경우 등)은 읽지 않습니다 */
function snap(form){
  var v=function(sel){var e=form.querySelector(sel);return e&&!e.closest('[hidden]')?(e.value||'').trim():'';};
  var multi=function(q){var box=form.querySelector('[data-q="'+q+'"]');if(!box)return [];
    return [].slice.call(box.querySelectorAll('input:checked')).map(function(i){return i.value;});};
  var qm=(form.querySelector('input[name="qm"]:checked')||{}).value||'';
  return {
    name:v('#f_name'), boss:v('#f_boss'), phone:v('#f_phone'), email:v('#f_email'), project:v('[data-q="프로젝트 제목"]'),
    kind:multi('작업 종류'), kindEtc:v('#kindEtcIn'),
    qm:qm, week:qm==='정기'?v('#qWeek'):'', cnt:qm==='단기'?v('#qCnt'):'',
    due:v('#f_due'), len:multi('영상 길이'), purpose:multi('영상 목적'),
    mats:multi('보내 주실 자료'), link:v('[data-q="자료 링크"]'),
    web:v('[data-q="업체 홈페이지"]'), blog:v('[data-q="업체 블로그"]'), yt:v('[data-q="업체 유튜브"]'), ig:v('[data-q="업체 인스타그램"]'),
    extra:multi('추가 요청'), msg:v('textarea[data-col="message"]'), at:new Date()
  };
}

async function build(d){
  if(!window.PDFLib)await load(LIB);
  if(!window.fontkit)await load(FK);
  var L=window.PDFLib, got=await Promise.all([bytes(SRC),bytes(FONT)]);
  var doc=await L.PDFDocument.load(got[0]);
  doc.registerFontkit(window.fontkit);
  var font=await doc.embedFont(got[1],{subset:false});
  var pg=doc.getPages()[0];
  var INK=L.rgb(0.10,0.13,0.20), NAVY=L.rgb(0.1373,0.2196,0.4745);
  /* 🔴 이 글꼴은 「-」 폭이 넓게 잡혀 띄어 보입니다 → 「-」만 짧은 선으로 직접 그립니다(연락처 · 이메일 · 주소) */
  var HY=0.36;
  function tw(t,s){t=String(t);var n=(t.match(/-/g)||[]).length;return font.widthOfTextAtSize(t.replace(/-/g,''),s)+n*HY*s;}
  function txt(t,x,y,s){String(t).split('-').forEach(function(seg,i){
      if(i){pg.drawLine({start:{x:x+0.05*s,y:y+0.30*s},end:{x:x+(HY-0.05)*s,y:y+0.30*s},thickness:0.075*s,color:INK});x+=HY*s;}
      if(seg){pg.drawText(seg,{x:x,y:y,size:s,font:font,color:INK});x+=font.widthOfTextAtSize(seg,s);}});}

  function fit(t,w,size,min){t=String(t||'');var s=size;while(s>min&&tw(t,s)>w)s-=0.25;
    if(tw(t,s)>w){while(t.length&&tw(t+'…',s)>w)t=t.slice(0,-1);t+='…';}return {t:t,s:s};}
  function put(key,t,size){var c=LINE[key];if(!c||!t)return;var w=c[1]-c[0]-4,f=fit(t,w,size||9,6.5);
    var x=c[3]?c[0]+(c[1]-c[0]-tw(f.t,f.s))/2:c[0]+2;
    txt(f.t,x,H-c[2]+2.4,f.s);}
  function tick(group,val){var b=(BOX[group]||{})[val];if(!b)return;var x=b[0],y=H-b[1]-8.25;
    pg.drawLine({start:{x:x+1.7,y:y+4.3},end:{x:x+3.5,y:y+2.2},thickness:1.4,color:NAVY});
    pg.drawLine({start:{x:x+3.5,y:y+2.2},end:{x:x+7.0,y:y+6.6},thickness:1.4,color:NAVY});}

  /* 01 기본 정보 */
  put('name',d.name); put('boss',d.boss); put('phone',d.phone); put('email',d.email); put('project',d.project);
  /* 02 어떤 영상인가요? */
  d.kind.forEach(function(k){tick('작업 종류',k);});
  if(d.kindEtc&&d.kind.indexOf('기타')>=0){var f=fit('('+d.kindEtc+')',KIND_ETC[1]-KIND_ETC[0],8.5,6.5);
    txt(f.t,KIND_ETC[0],H-KIND_ETC[2],f.s);}
  if(d.qm)tick('수량',d.qm); put('week',d.week); put('cnt',d.cnt);
  var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d.due||'');
  if(m){put('dueY',m[1]);put('dueM',String(+m[2]));put('dueD',String(+m[3]));}
  d.len.forEach(function(k){tick('영상 길이',k);}); d.purpose.forEach(function(k){tick('영상 목적',k);});
  /* 03 자료와 추가 요청 */
  d.mats.forEach(function(k){tick('보내 주실 자료',k);}); put('link',d.link,8.5);
  put('web',d.web,8.5); put('blog',d.blog,8.5); put('yt',d.yt,8.5); put('ig',d.ig,8.5);
  d.extra.forEach(function(k){tick('추가 요청',k);});
  /* 04 요청사항 — 적은 경우에만 상자 안 안내 문구를 흰색으로 덮고 그 자리에 씁니다(점선은 그대로) */
  if(d.msg){
    pg.drawRectangle({x:REQ.x+1.5,y:H-REQ.y-REQ.h+1.5,width:REQ.w-3,height:REQ.h-3,color:L.rgb(1,1,1)});
    var W=REQ.w-14, lines=[], size=8.5;
    for(;size>=6.5;size-=0.5){lines=wrap(d.msg,W,size);if(lines.length*size*1.25<=REQ.h-5)break;}
    var max=Math.max(1,Math.floor((REQ.h-5)/(size*1.25)));
    if(lines.length>max){lines=lines.slice(0,max);var last=lines[max-1];
      while(last.length&&tw(last+'…',size)>W)last=last.slice(0,-1);lines[max-1]=last+'…';}
    var top=H-REQ.y-(REQ.h-lines.length*size*1.25)/2-size;
    lines.forEach(function(t,i){txt(t,REQ.x+7,top-i*size*1.25+1,size);});
  }
  function wrap(t,w,s){var out=[];String(t).split(/\r?\n/).forEach(function(p){var cur='';
    for(var i=0;i<p.length;i++){var c=cur+p[i];if(tw(c,s)>w&&cur){out.push(cur);cur=p[i];}else cur=c;}out.push(cur);});
    return out.filter(function(x,i,a){return x!==''||i<a.length-1;});}
  /* 신청일 · 신청자 확인 — 접수한 날(한국 시각) · 담당자 이름(없으면 업체명) */
  var k=new Date(d.at.getTime()+9*3600e3);
  put('appY',String(k.getUTCFullYear())); put('appM',String(k.getUTCMonth()+1)); put('appD',String(k.getUTCDate()));
  put('sign',d.boss||d.name,8.5);
  return doc.save();
}

function fileName(d){var k=new Date(d.at.getTime()+9*3600e3),p=function(n){return ('0'+n).slice(-2);};
  return '영상제작신청서_'+String(d.name||'신청').replace(/[\\/:*?"<>|\s]+/g,'_').slice(0,30)+'_'+k.getUTCFullYear()+p(k.getUTCMonth()+1)+p(k.getUTCDate())+'.pdf';}
function save(buf,name){var b=new Blob([buf],{type:'application/pdf'}),u=URL.createObjectURL(b),a=document.createElement('a');
  a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u);},60000);}

var LAST=null;
window.IMVideoSheet={snap:snap,build:build,fileName:fileName,
  /* 접수 화면의 「신청서 PDF 받기」 */
  download:async function(btn){
    if(!LAST)return;
    var t=btn&&btn.textContent; if(btn){btn.disabled=true;btn.textContent='만드는 중…';}
    try{ save(await build(LAST),fileName(LAST)); if(btn)btn.textContent='📄 신청서 PDF 다시 받기'; }
    catch(e){ if(btn)btn.textContent=t; alert('PDF를 만들지 못했습니다. 잠시 후 다시 눌러 주십시오.\n('+(e&&e.message||e)+')'); }
    finally{ if(btn)btn.disabled=false; }
  }
};

/* 제출 순간의 값을 잡아 두었다가, 접수 화면이 뜨면 바로 PDF 를 받게 합니다 */
var form=document.getElementById('form'), done=document.getElementById('done');
if(form&&done){
  form.addEventListener('submit',function(){ LAST=snap(form); },true);
  var fired=false;
  new MutationObserver(function(){
    if(fired||done.style.display==='none'||!LAST)return; fired=true;
    window.IMVideoSheet.download(document.getElementById('sheetBtn'));
  }).observe(done,{attributes:true,attributeFilter:['style']});
}
})();
