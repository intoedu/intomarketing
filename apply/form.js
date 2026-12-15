/* ──────────────────────────────────────────────────────────────
   신청서 공통 동작 — apply/design · video · blog · sns 가 같이 씁니다.

   각 신청서는 «내용만» 적으면 됩니다. 표시가 붙은 칸을 알아서 모읍니다.
     data-col="academy_name"   requests 표의 그 칸으로 바로 들어감
     data-q="물음 이름"          details(jsonb) 안에 그 이름으로 들어감
     data-multi                  여러 개 고르는 묶음 (체크박스)
     data-one                    하나만 고르는 묶음 (라디오)
     data-qty="이름"             수량 칸. 0이면 안 담음
     data-req="사람에게 보일 이름"  비어 있으면 못 내게 막음

   🔴 금액·입금·담당자·단계는 넣지 않습니다.
      바깥에서 못 넣게 DB 규칙이 막고 있고, 관리자가 채웁니다.
   ────────────────────────────────────────────────────────────── */
(function(){
"use strict";
var SB_URL="https://qkvebwxewttqtcryfycy.supabase.co";
var SB_KEY="sb_publishable_Me_R6M540Fg60nmEVqByTg_p-zD8pxa";
var sb=window.IMSB||((window.supabase&&window.supabase.createClient)?(window.IMSB=window.supabase.createClient(SB_URL,SB_KEY)):null);  /* 쪽에 한 벌만 — 머리띠(authbar.js)와 같은 것을 씁니다 */
function $(id){return document.getElementById(id);}

/* 로그인·내 정보 (account.js). 🔴 2026-10-07 부터 신청은 로그인한 분만 할 수 있습니다. */
if(window.IMAccount){ IMAccount.init(sb); IMAccount.prefill(); }
/* 정기 콘텐츠 구역 (content-sub.js). 자리(<div id="content-sub">)가 있는 신청서에만 그려집니다. */
if(window.IMContentSub) IMContentSub.init(sb);

/* ── 이름표를 칸에 묶기 ──
   🔴 왜 필요한가 : 「홍보 지역」 「차별점」 같은 글씨가 눈에는 보여도 <label for> 로
      묶여 있지 않으면, 음성으로 읽는 분에게는 그냥 「편집」이라고만 들립니다.
      신청서 39칸 가운데 11칸이 그 상태였습니다.
   여기서 한 번에 묶으므로 각 신청서 HTML 은 손대지 않아도 됩니다.
   값은 data-col / data-q 로 읽으므로 id 를 붙여도 모으는 방식은 그대로입니다. */
(function linkLabels(){
  var n=0;
  document.querySelectorAll('.fld').forEach(function(f){
    var lb=f.querySelector(':scope > label');
    if(!lb || lb.getAttribute('for') || lb.classList.contains('chip')) return;
    var el=f.querySelector('input:not([type=hidden]),select,textarea');
    if(!el || el.closest('label')) return;              /* 이미 label 안에 든 것은 건너뜀 */
    if(!el.id) el.id='fld-'+(++n)+'-'+Math.random().toString(36).slice(2,7);
    lb.setAttribute('for', el.id);
  });

  /* 수량 칸 — 이름이 「−」 「+」 뿐이라 무엇을 늘리는지 들리지 않습니다.
     옆에 적힌 항목 이름을 그대로 가져다 붙입니다. */
  document.querySelectorAll('.opt').forEach(function(o){
    var nameEl=o.querySelector('.t b'); if(!nameEl)return;
    var name=nameEl.textContent.trim();
    var inp=o.querySelector('.qty input');
    if(inp && !inp.getAttribute('aria-label')) inp.setAttribute('aria-label', name+' 수량');
    o.querySelectorAll('.qty button').forEach(function(b){
      if(b.getAttribute('aria-label'))return;
      b.setAttribute('aria-label', name+(b.dataset.d==='+'?' 하나 늘리기':' 하나 줄이기'));
    });
  });
  /* 칸이 카드 하나를 통째로 쓰는 경우 — 이름표가 따로 없고 카드 제목이 곧 이름입니다.
     예: 「기타 요청사항」 카드의 큰 입력칸. 제목을 그대로 이름으로 붙입니다. */
  document.querySelectorAll('.card').forEach(function(c){
    var h=c.querySelector('h2'); if(!h)return;
    c.querySelectorAll('input:not([type=hidden]),select,textarea').forEach(function(el){
      if(el.labels && el.labels.length) return;
      if(el.getAttribute('aria-label') || el.closest('label')) return;
      el.setAttribute('aria-label', h.textContent.trim());
    });
  });

})();

/* ── 고르면 표시 ──
   .pick = 카드로 고르는 것 · .ph = 비교표 머리칸으로 고르는 것 (둘 다 라디오입니다) */
function paintPicks(box){
  box.querySelectorAll('.pick, .ph').forEach(function(p){
    var i=p.querySelector('input'); if(i)p.classList.toggle('on',i.checked);
  });
}
document.querySelectorAll('.picks, .cmpw[data-one]').forEach(function(box){
  box.addEventListener('change',function(){paintPicks(box);});
  paintPicks(box);                       /* 뒤로 가기로 돌아왔을 때도 표시 */
});
document.querySelectorAll('.chips').forEach(function(box){
  box.addEventListener('change',function(e){
    var i=e.target; if(!i||i.tagName!=='INPUT')return;
    if(i.type==='radio'){
      box.querySelectorAll('.chip').forEach(function(c){
        var x=c.querySelector('input'); c.classList.toggle('on',!!(x&&x.checked));
      });
    }else{
      var c=i.closest('.chip'); if(c)c.classList.toggle('on',i.checked);
    }
  });
});

/* ── 수량 단추 ── */
document.querySelectorAll('.qty').forEach(function(q){
  var inp=q.querySelector('input');
  q.querySelectorAll('button').forEach(function(b){
    b.type='button';
    b.addEventListener('click',function(){
      var v=Number(inp.value||0)+(b.dataset.d==='+'?1:-1);
      var lo=Number(inp.min||0), hi=Number(inp.max||99);
      if(v<lo)v=lo; if(v>hi)v=hi;
      inp.value=v;
    });
  });
});

/* ── 「← 팀 화면」 링크 (2026-10-12) ──
   방금 그 화면에서 넘어왔으면 «새로 가지 않고» 한 칸 물러납니다.
   🔴 새로 가면 기록이 [팀 화면 → 신청서 → 팀 화면] 으로 쌓여, 거기서 「이전」을 누르면
      신청서로 되돌아옵니다. 그 뒤로는 화면이 뒤죽박죽이 됩니다.
   다른 곳(검색 · 즐겨찾기)에서 바로 들어온 경우에는 원래대로 링크를 따라갑니다. */
document.querySelectorAll('a[data-back]').forEach(function(a){
  a.addEventListener('click',function(e){
    try{
      var r=document.referrer?new URL(document.referrer):null;
      var fromMain=r && r.origin===location.origin && (r.pathname==='/'||r.pathname==='/index.html');
      if(fromMain && history.length>1){ e.preventDefault(); history.back(); }
    }catch(x){}
  });
});

/* ── 값 읽기 ── */
function readOne(box){
  var el=box.querySelector('input:checked');
  return el?el.value:'';
}
function readMulti(box){
  return [].slice.call(box.querySelectorAll('input:checked')).map(function(i){return i.value;});
}

/* ── 모으기 ── */
function collect(form){
  var cols={}, details={}, missing=null;
  /* 🔴 빠진 칸은 «화면에서 가장 위에 있는 것»부터 알려 줍니다 (2026-10-12).
        전에는 표로 바로 가는 칸(상호 · 연락처)을 먼저 봐서, 맨 위 질문을 비워도 「상호」부터 물었습니다.
        신청서가 길어지면 화면이 위아래로 튀어 헷갈립니다. */
  function miss(el,name){
    if(!missing || (el.compareDocumentPosition(missing.el) & Node.DOCUMENT_POSITION_FOLLOWING))
      missing={el:el, name:name};
  }

  /* 🔴 [hidden] 안에 든 칸은 «없는 칸»으로 봅니다 — 필수 검사도, 저장도 하지 않습니다 (2026-12-15).
        블로그 신청서에서 「제작물」을 고르면 업종 · 주소 등을 숨기는데, 숨긴 칸을 필수로 물으면 접수가 막힙니다.
        다른 신청서는 [hidden] 을 쓰지 않아 영향이 없습니다. */
  function off(el){ return !!el.closest('[hidden]'); }

  /* 표의 칸으로 바로 가는 것 */
  form.querySelectorAll('[data-col]').forEach(function(el){
    if(off(el)) return;
    var v=(el.value||'').trim();
    cols[el.dataset.col]=v||null;
    if(!v && el.dataset.req) miss(el, el.dataset.req);
  });

  /* details 로 가는 것 */
  form.querySelectorAll('[data-q]').forEach(function(el){
    if(off(el)) return;
    var q=el.dataset.q, v='';
    if(el.hasAttribute('data-multi'))      v=readMulti(el).join(', ');
    else if(el.hasAttribute('data-one'))   v=readOne(el);
    else                                   v=(el.value||'').trim();
    if(!v && el.dataset.req) miss(el, el.dataset.req);
    if(v) details[q]=v;
  });

  /* 수량 칸 — 0이면 안 담습니다 */
  form.querySelectorAll('[data-qty]').forEach(function(el){
    if(off(el)) return;
    var inp=el.querySelector('input[type=number]');
    var n=Number(inp&&inp.value||0);
    if(n>0) details[el.dataset.qty]=n+'개';
  });

  return {cols:cols, details:details, missing:missing};
}

/* ── 내기 ── */
var form=$('form');
if(form) form.addEventListener('submit',async function(e){
  e.preventDefault();
  var err=$('err'), btn=$('btn');
  err.textContent='';

  var got=collect(form);
  if(got.missing){
    err.textContent='「'+got.missing.name+'」을(를) 입력하거나 선택해 주십시오.';
    try{
      got.missing.el.scrollIntoView({block:'center',behavior:'smooth'});
      if(got.missing.el.focus) got.missing.el.focus({preventScroll:true});
    }catch(x){}
    return;
  }
  /* 정기 콘텐츠를 켜 두고 덜 채운 경우 */
  if(window.IMContentSub){
    var csMiss=IMContentSub.missing();
    if(csMiss){
      err.textContent='「'+csMiss.name+'」을(를) 선택하거나 입력해 주십시오.';
      try{ csMiss.el.scrollIntoView({block:'center',behavior:'smooth'}); }catch(x){}
      return;
    }
  }
  if(!$('f_consent').checked){err.textContent='개인정보 수집 · 이용 동의 후 접수됩니다.';return;}
  if(!sb){err.textContent='연결에 실패했습니다. 잠시 후 다시 시도해 주십시오.';return;}

  /* 🔴 로그인 확인 — 없으면 창이 뜨고, 로그인하면 «적은 내용 그대로» 이어집니다.
        이 자리를 폼 맨 위로 옮기지 마세요. 다 쓰고 나서 묻는 편이 덜 번거롭습니다. */
  var me=null;
  if(window.IMAccount){
    me=await IMAccount.need();
    if(!me){ err.textContent='로그인 후 접수됩니다. 입력 내용은 유지됩니다.'; return; }
  }

  btn.disabled=true; btn.textContent='보내는 중...';
  var row={
    area:   form.dataset.area || '제작',
    center: 'mkt',
    kind:   form.dataset.kind,
    consent:true,
    details:got.details
  };
  Object.keys(got.cols).forEach(function(k){ row[k]=got.cols[k]; });
  if(me) row.user_id=me.id;        /* DB 규칙이 «본인 것»만 받습니다 */

  /* 정기 콘텐츠 — 로그인한 «뒤»에 다시 확인합니다.
     🔴 로그인 전에는 이미 신청했는지 알 수 없어, 창을 닫고 들어온 지금이 처음 아는 시점입니다.
        여기서 다시 안 보면 같은 손님에게 정기 콘텐츠가 두 건 생깁니다. */
  if(window.IMContentSub){
    var cs=IMContentSub.values();                 /* ① 화면이 멀쩡할 때 «먼저» 읽습니다 */
    if(cs){
      var already=await IMContentSub.check();     /* ② 그다음 이미 있는지 봅니다 (화면은 안 건드림) */
      if(already) cs=null;                        /*    있으면 두 번 넣지 않습니다 */
    }
    if(cs){ row.content_sub=true; row.content_monthly=cs.content_monthly; row.content_info=cs.content_info; }
  }
  /* SNS 신청서 — 「정기 콘텐츠」를 고르면 정기 콘텐츠 건으로 표시합니다 (2026-10-13).
     🔴 전에는 영상 · 디자인 신청서에서 넣은 것만 표시가 붙었습니다. 그래서 SNS 신청서로 먼저 신청한 분이
        나중에 영상 신청서를 열면 「정기 콘텐츠도 함께 신청합니다」를 또 물었습니다(두 번 신청).
     이미 신청되어 있으면 또 표시하지 않습니다 — 영상 · 디자인 쪽과 같은 규칙입니다. */
  if(form.dataset.kind==='SNS' && /정기 콘텐츠/.test(row.details['신청 유형']||'') && !row.content_sub){
    var hasCs=window.IMContentSub ? await IMContentSub.check() : false;
    if(!hasCs){
      var d=row.details, sum=0;
      ['정기 — 인스타 월 건수','정기 — 블로그 월 건수','정기 — 쇼츠·릴스 월 편수','정기 — 유튜브 롱폼 월 편수'].forEach(function(k){
        var n=parseInt(d[k],10); if(!isNaN(n)&&n>0) sum+=n;
      });
      var ch=[];
      if(d['정기 — 인스타 월 건수'])       ch.push('인스타그램');
      if(d['정기 — 블로그 월 건수'])       ch.push('네이버 블로그 (공식 블로그)');
      if(d['정기 — 쇼츠·릴스 월 편수'])    ch.push('유튜브 쇼츠 · 인스타 릴스');
      if(d['정기 — 유튜브 롱폼 월 편수'])  ch.push('유튜브 롱폼');
      row.content_sub=true;
      row.content_monthly=sum||null;
      row.content_info={'채널':ch,'콘텐츠 종류':[],'촬영 필요':d['촬영 필요']||'','월 콘텐츠 수':''};
    }
  }
  /* 어느 영업실장을 통해 들어왔는지 (ref.js). 없으면 아무것도 안 붙습니다 */
  if(window.IMRef){
    Object.assign(row, IMRef.values());                       /* 담당 영업실장 */
    Object.assign(row.details, IMRef.extraDetails());         /* 등록증 종류·번호 */
  }

  var res=await sb.from('requests').insert(row);
  if(res.error){
    btn.disabled=false; btn.textContent=btn.dataset.label||'신청서 제출 ↗';
    err.textContent='제출에 실패했습니다: '+res.error.message
      +' — 010-7318-1790 으로 문의해 주십시오.';
    return;
  }
  /* 다음 신청서에서 자동으로 채워지도록 기본 정보를 남깁니다 */
  if(window.IMAccount) IMAccount.remember(row, got.details);

  form.style.display='none';
  $('done').style.display='';
  window.scrollTo({top:0,behavior:'smooth'});
});
})();
