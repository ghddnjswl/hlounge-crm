// 에이치라운지 고객관리 — Supabase 버전
{
const SB_URL='https://vjaqsytzdlhhgqabhkhw.supabase.co';
const SB_KEY='sb_publishable_AjNsE9FgkrAS6bpgC9wrfw__WFOwIp-';
const VAPID='BDVPXEOAxP44dKUTHsgtX22nOYjmCxQUBNiITYwYGGIz8hijDDraiBHpd_Apf3WkqdMVVIXCxzcW_ctSgiUENHU';
const sb=supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true}});

const HI=['코르디아 용산','더파크사이드 서울','상지카일룸 밤섬 석경','더파크사이드 스위트','에테르노 용산','르엘 어퍼하우스','에테르노 압구정','포제스 한강','보스크 남산','라브르27','세레노 삼성','아페르 파크','더 갤러리832','브라이튼 N40','앙사나 레지던스 여의도','아르시엘 방배','르블랑 한남','소요한남','어퍼하우스 청담'];
const LO=['목동 윤슬 자이','의정부역 펠리스타워 양우내안애','옥정중앙역 디에트르','더샵 퍼스트월드 서울','향남역 그로브 스위첸','힐스테이트 송파더그리드','제일풍경채 포에듀','상동역 롯데캐슬 시그니처','아크메르 동탄','더샵 분당하이스트','회천 대광로제비앙 모아엘가','덕계역 지웰 엘리움','구리 센트레빌 인더포레 단지내상가','왕십리역 어반홈스','파크로쉬 서울원','중화역 라온프라이빗 센트로','평택 고덕 우미린 더 프리미어','부천역 에피트 어바닉','이천 휴먼빌 클래스원','산곡역 자이힐스테이트&하늘채','한강 푸르지오 리버프론트','더샵 여주역더퍼스트','경기광주역 롯데캐슬 시그니처 2단지','고촌센트럴자이','호반써밋 에디션 위례','화성 향남 롯데캐슬 시그니처','해링턴 플레이스 노원 센트럴','의정부역 센트럴 아이파크 2단지'];
const HEAT={A:'아주좋음',B:'좋음',C:'보통',D:'관심없음'};
const SITES=[...HI.map(n=>({n,g:'하이엔드'})),...LO.map(n=>({n,g:'일반'}))];
const STAGES=['관심고객','방문예약'];
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const cho=t=>[...t].map(ch=>{const c=ch.charCodeAt(0)-0xAC00;return c>=0&&c<11172?CHO[Math.floor(c/588)]:ch}).join('');
const IDX=['ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ','A','기타'],DBL={'ㄲ':'ㄱ','ㄸ':'ㄷ','ㅃ':'ㅂ','ㅆ':'ㅅ','ㅉ':'ㅈ'};
const ini=k=>{if(k==='(현장 미입력)')return'기타';const ch=String(k).trim()[0]||'';const c=cho(ch);if(/[ㄱ-ㅎ]/.test(c))return DBL[c]||c;return/[a-z0-9]/i.test(ch)?'A':'기타'};
// 대표·직원 모두 모든 고객 정보 수정 가능 (2026-12-12)
const canEdit=c=>!!uid;
const isBoss=n=>!!(n&&n.author_id&&staff[n.author_id]&&staff[n.author_id].role==='owner');
// 현장명: 띄어쓰기·단어 순서 상관없이 (예: 용산코르디아 → 코르디아 용산), 초성도
function siteMatch(name,q){const n=String(name||'').toLowerCase().replace(/\s+/g,''),qs=String(q||'').toLowerCase().replace(/\s+/g,'');if(!qs)return true;
  const ch=/^[ㄱ-ㅎ]+$/.test(qs),N=ch?cho(n):n;if(N.includes(qs))return true;
  // 앞에서부터 현장명 안에 있는 가장 긴 조각으로 잘라 봄 (순서 상관없이 최대 3조각)
  let r=qs,k=0;while(r&&k<3){let L=r.length;while(L>0&&!N.includes(r.slice(0,L)))L--;if(L<2&&!(L===1&&r.length===1))return false;r=r.slice(L);k++}
  return r===''}
const norm=t=>String(t||'').toLowerCase().replace(/\s+/g,'');
const gradeOf=n=>(SITES.find(x=>x.n===n)||{}).g||'';

let heat='',grade='',ctype='관심고객',hl=-1,matches=[];
let hfilter='전체',gfilter='전체',filter='전체',siteF='',sortO='new',sitePick=null,siteScope='all',siteH='전체';
let curView='today',pendingCall=null,resC=null,resR='',missMode='2h',doneDays=3,resHeat='',smsC=null,scopeAll=false,dfilter='전체',vfilter='전체',allNotes=[],pickId=null,siteIdx='',notesBy={},noteTxt={},uid=null,meP=null,owner=false,all=[],list=[],staff={},pending=[],teamPick=null;
let editing=null,assignMode=false,assignTo=null,signup=false,lastSaved=null;

const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ymd(new Date());
const addDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return ymd(d)};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DOW='일월화수목금토';
const fmtDate=s=>{if(!s)return'';const [y,m,d]=s.split('-').map(Number);return m+'/'+d+'('+DOW[new Date(y,m-1,d).getDay()]+')'};
function show(id){const d=$(id);try{d.showModal()}catch(e){d.setAttribute('open','')}}
function close(id){const d=$(id);try{d.close()}catch(e){d.removeAttribute('open')}}
const nameOf=id=>(staff[id]?.name)||'팀원';

// DB 행 → 화면용
let colVisited=false;
// 자동으로 남는 기록(배정 요청·신규 콜 확인·홈페이지 신청 내용)은 코멘트로 안 보이게
const isSysText=t=>/^\s*(✅\s*(신규 콜|대표님 요청)|\[홈페이지|→\s)/.test(String(t||''));
// 상담 내용 없이 '방문완료'만 적힌 기록은 카드 미리보기에서 뺌 (카드에 🏠 방문완료 표시가 이미 있음)
const isBareVisit=n=>n.kind==='visit'&&/^\s*(🏠\s*)?방문\s*완료(\s*\([^·]*\))?\s*$/.test(n.body||'');
const isSysNote=n=>!!n&&(n.kind==='request'||isSysText(n.body));
const PIN_USERS=['이능화'];let pins=new Set(),pinsAt={},pinLocal=false;
const ASSIGN_USERS=['이능화'];
const canAsg=()=>owner||!!(meP&&ASSIGN_USERS.includes((meP.name||'').trim()));
const pinOn=()=>!!(meP&&PIN_USERS.includes((meP.name||'').trim()));
function fromRow(r){if('visited_at' in r)colVisited=true;return{visitedAt:r.visited_at||'',createdAt:r.created_at||'',id:r.id,ownerId:r.owner_id,name:r.name,phone:r.phone,grade:r.grade,site:r.site,birth:r.birth,addr:r.addr,stage:r.stage,
  nextAt:r.stage==='방문예약'&&r.visit_date?r.visit_date:'',nextTime:r.stage==='방문예약'?r.visit_time:'',heat:r.heat,memo:r.last_memo,todo:r.todo,todoAt:r.todo_at||'',updatedAt:r.updated_at,naverStatus:r.naver_status||'',naverHref:r.naver_href||'',callDate:r.call_date||'',callTime:r.call_time||'',todoSeenAt:r.todo_seen_at||'',todoDoneAt:r.todo_done_at||'',todoLast:r.todo_last||'',callMiss:r.call_miss||0,deal:r.deal||'',dealAt:r.deal_at||'',fee:r.fee_amount==null?null:+r.fee_amount,sideStatus:r.side_status||'',sideAt:r.side_at||'',sideRate:r.side_rate??null,interest:r.interest||'',bookToken:r.book_token||''}}

function whenText(c){
  if(!c.nextAt)return'';
  const t=today(),tm=c.nextTime?' '+c.nextTime:'';
  if(c.nextAt<t){const days=Math.round((new Date(t+'T00:00')-new Date(c.nextAt+'T00:00'))/864e5);return days+'일 지남 · '+fmtDate(c.nextAt)}
  if(c.nextAt===t)return'오늘'+tm;
  if(c.nextAt===addDays(1))return'내일'+tm;
  return fmtDate(c.nextAt)+tm;
}
const isCallDue=c=>c.callDate&&c.callDate<=today();
const isDue=c=>(c.nextAt&&c.nextAt<=today())||isCallDue(c);
const isLate=c=>(c.nextAt&&c.nextAt<today())||(c.callDate&&c.callDate<today());
const sortKey=c=>{const a=(c.nextAt||'9999')+(c.nextTime||'99:99'),b=(c.callDate||'9999')+(c.callTime||'99:99');return a<b?a:b};
function callText(c){if(!c.callDate)return'';const t=today(),tm=c.callTime?' '+c.callTime:'';if(c.callDate<t)return'📞 콜 '+Math.round((new Date(t+'T00:00')-new Date(c.callDate+'T00:00'))/864e5)+'일 밀림';if(c.callDate===t)return'📞 콜 오늘'+tm;if(c.callDate===addDays(1))return'📞 콜 내일'+tm;return'📞 콜 '+fmtDate(c.callDate)+tm}
const byKey=(a,b)=>sortKey(a)<sortKey(b)?-1:1;

// ---------- 로그인 ----------
function authMode(up){signup=up;$('nameRow').hidden=!up;$('aGo').textContent=up?'회원가입':'로그인';$('aToggle').textContent=up?'이미 가입했어요? 로그인':'처음이세요? 회원가입';
  $('authSub').textContent=up?'이름·이메일·비밀번호로 가입하면, 대표님 승인 후 쓸 수 있어요.':'팀원 전용이에요. 로그인해 주세요.';$('aPw').autocomplete=up?'new-password':'current-password';$('aErr').textContent=''}
$('aToggle').addEventListener('click',()=>authMode(!signup));
$('authForm').addEventListener('submit',async e=>{
  e.preventDefault();const email=$('aEmail').value.trim(),pw=$('aPw').value,name=$('aName').value.trim();
  if(signup&&!name){$('aErr').textContent='이름을 적어 주세요.';return}
  if(!email||pw.length<6){$('aErr').textContent='이메일과 6자 이상 비밀번호를 적어 주세요.';return}
  $('aGo').disabled=true;$('aErr').textContent='';
  try{
    if(signup){const {data,error}=await sb.auth.signUp({email,password:pw,options:{data:{name}}});if(error)throw error;
      if(!data.session){$('aErr').textContent='가입 확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해 주세요.';authMode(false);return}}
    else{const {error}=await sb.auth.signInWithPassword({email,password:pw});if(error)throw error}
  }catch(err){const m=String(err?.message||'');$('aErr').textContent=/Invalid login/i.test(m)?'이메일이나 비밀번호가 맞지 않아요.':/already registered/i.test(m)?'이미 가입된 이메일이에요. 로그인해 주세요.':/Email not confirmed/i.test(m)?'가입 확인 메일의 링크를 먼저 눌러 주세요.':'잠시 후 다시 해 주세요. ('+m+')'}
  finally{$('aGo').disabled=false}
});
async function logout(){
  // 이 폰의 알림 등록을 지우고 로그아웃 (다른 사람이 로그인해도 내 알림이 이 폰으로 안 오게)
  try{const reg=await navigator.serviceWorker?.ready;const s=reg&&await reg.pushManager.getSubscription();if(s){const ep=s.endpoint;await sb.from('push_subs').delete().eq('endpoint',ep);try{await s.unsubscribe()}catch(_){}}}catch(_){}
  try{localStorage.removeItem('crmLockId');localStorage.removeItem('crmHidAt')}catch(_){}
  await sb.auth.signOut();location.reload()}
// ================= 생체인식 잠금 (Face ID·지문) =================
const LK={get id(){try{return localStorage.getItem('crmLockId')||''}catch(_){return''}},set id(v){try{v?localStorage.setItem('crmLockId',v):localStorage.removeItem('crmLockId')}catch(_){}}};
const b64e=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const b64d=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return Uint8Array.from(atob(s),ch=>ch.charCodeAt(0))};
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
async function lockSupported(){try{return !!(window.PublicKeyCredential&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())}catch(_){return false}}
function lockBtnUI(){const b=$('lockBtn');if(!b)return;b.setAttribute('aria-pressed',!!LK.id);b.textContent=LK.id?'🔒 잠금 켜짐':'🔒 잠금'}
(async()=>{if(await lockSupported()){$('lockBtn').hidden=false;lockBtnUI()}})();
$('lockBtn').addEventListener('click',async()=>{
  if(LK.id){if(confirm('Face ID·지문 잠금을 끌까요?')){LK.id='';lockBtnUI();toast('잠금을 껐어요')}return}
  try{const cr=await navigator.credentials.create({publicKey:{challenge:rnd(32),rp:{name:'H LOUNGE 고객관리'},
      user:{id:rnd(16),name:(meP&&meP.name)||'고객관리',displayName:(meP&&meP.name)||'고객관리'},
      pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
      authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000}});
    if(!cr)throw new Error('취소');LK.id=b64e(cr.rawId);lockBtnUI();toast('잠금을 켰어요. 다음부터 Face ID·지문으로 열어요')}
  catch(e){toast('잠금을 켜지 못했어요'+(e&&e.name==='NotAllowedError'?' (취소됨)':''))}});
function showLock(){if(!LK.id)return;$('lockScr').hidden=false;$('lkErr').textContent=''}
async function unlock(){$('lkErr').textContent='';
  try{const a=await navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{type:'public-key',id:b64d(LK.id)}],userVerification:'required',timeout:60000}});
    if(a){$('lockScr').hidden=true;try{localStorage.removeItem('crmHidAt')}catch(_){}}}
  catch(e){$('lkErr').textContent='열지 못했어요. 다시 눌러 주세요'}}
$('lkGo').addEventListener('click',unlock);
$('lkOut').addEventListener('click',logout);
// 화면을 켜 둔 채 15분 동안 아무것도 안 누르면 잠금 (분실 대비 · 로그인은 유지돼서 알림은 계속 와요)
let lastAct=Date.now();for(const ev of ['pointerdown','keydown','touchstart','scroll'])document.addEventListener(ev,()=>{lastAct=Date.now()},{passive:true,capture:true});
setInterval(()=>{if(LK.id&&$('lockScr').hidden&&!document.hidden&&Date.now()-lastAct>15*60e3)showLock()},30e3);
// 앱을 1분 넘게 벗어났다 돌아오면 다시 잠금
document.addEventListener('visibilitychange',()=>{try{if(document.hidden)localStorage.setItem('crmHidAt',String(Date.now()));else{const t=+localStorage.getItem('crmHidAt')||0;if(LK.id&&t&&Date.now()-t>60e3)showLock()}}catch(_){}});
$('logout').addEventListener('click',logout);$('waitOut').addEventListener('click',logout);

let started=false,chan=null,waitTimer=null;
async function enter(session){
  if(!session){$('authView').hidden=false;$('authForm').hidden=false;$('waitCard').hidden=true;$('appView').hidden=true;$('foot').hidden=true;return}
  uid=session.user.id;
  const {data:p}=await sb.from('profiles').select('*').eq('id',uid).maybeSingle();
  meP=p;
  if(!p||!p.approved){$('authView').hidden=false;$('authForm').hidden=true;$('waitCard').hidden=false;$('appView').hidden=true;
    clearTimeout(waitTimer);waitTimer=setTimeout(()=>enter(session),15000);return}
  clearTimeout(waitTimer);
  owner=p.role==='owner';
  $('authView').hidden=true;$('appView').hidden=false;$('foot').hidden=false;
  $('meName').textContent=(p.name||'')+(owner?' · 대표':'');
  $('addBtn').hidden=false;$('assignTop').hidden=!canAsg();$('tabs').hidden=false;$('bnav').hidden=false;$('fab').hidden=false;$('bell').hidden=false;if(pinOn()){$('bnav').querySelector('[data-v=pin]').hidden=false;$('bnav').classList.add('five');loadPins()}scopeAll=true;$('scopeSeg').hidden=false;renderScope();$('mineH').textContent=scopeTitle();document.body.classList.add('app');setView(curView);pushState().catch(()=>{});ensurePush();
  if(!started){started=true;await loadAll();
    deepAdd();restorePos();
    subscribeRT()}
}
function subscribeRT(){chan=sb.channel('crm-'+Date.now()).on('postgres_changes',{event:'*',schema:'public',table:'customers'},()=>soon())
  .on('postgres_changes',{event:'*',schema:'public',table:'profiles'},()=>soon()).on('postgres_changes',{event:'*',schema:'public',table:'notes'},()=>soon()).subscribe(st=>{if(st==='SUBSCRIBED')$('sync').textContent='저장됨 · 실시간 동기화';else if(st==='CHANNEL_ERROR'||st==='TIMED_OUT'||st==='CLOSED')$('sync').textContent='다시 연결 중…'})}
let soonT=null;const soon=()=>{clearTimeout(soonT);soonT=setTimeout(loadAll,300)};
async function loadAll(){
  const [c,p,n]=await Promise.all([sb.from('customers').select('*').order('created_at'),sb.from('profiles').select('*'),sb.from('notes').select('customer_id,kind,body,created_at,author_id').order('created_at',{ascending:false}).limit(2000)]);
  try{Promise.resolve(sb.from('site_info').select('*')).then(r=>{if(r&&r.data){siteInfo={};siteRows={};for(const x of r.data){siteInfo[x.site]=x.mh_addr;siteRows[x.site]=x}if(curView==='side')renderSide();render()}}).catch(()=>{})}catch(e){}
  allNotes=n.data||[];
  notesBy={};noteTxt={};for(const x of (n.data||[])){const a=(notesBy[x.customer_id]=notesBy[x.customer_id]||[]);if(a.length<2&&!isSysNote(x)&&!isBareVisit(x))a.push(x);noteTxt[x.customer_id]=(noteTxt[x.customer_id]||'')+' '+x.body}
  if(c.error||p.error){$('sync').textContent='불러오지 못했어요. 새로고침해 주세요.';return}
  staff={};pending=[];for(const r of p.data){if(r.approved)staff[r.id]=r;else pending.push(r)}
  all=c.data.map(fromRow);list=all.filter(x=>x.ownerId===uid);
  if(meP&&staff[uid])meP=staff[uid];if(started&&$('scopeSeg'))renderScope();
  render();
}
sb.auth.onAuthStateChange((ev,session)=>{if(ev==='SIGNED_IN'||ev==='INITIAL_SESSION'||ev==='SIGNED_OUT')setTimeout(()=>enter(session),0)});

// ---------- 화면 ----------
$('today').textContent=(()=>{const d=new Date();return (d.getMonth()+1)+'월 '+d.getDate()+'일 '+DOW[d.getDay()]+'요일'})();
$('vchips').innerHTML=['전체','미정','예약','방문완료'].map(s=>'<button type="button" aria-pressed="'+(s==='전체')+'" data-v="'+s+'">'+s+'</button>').join('');
$('vchips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;vfilter=b.dataset.v;for(const x of $('vchips').children)x.setAttribute('aria-pressed',x===b);render()});
$('dchips').innerHTML=['전체','고민중','동호지정','가계약','계약완료'].map(s=>'<button type="button" aria-pressed="'+(s==='전체')+'" data-d="'+s+'">'+s+'</button>').join('');
$('dchips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;dfilter=b.dataset.d;for(const x of $('dchips').children)x.setAttribute('aria-pressed',x===b);render()});
$('hchips').innerHTML=['전체','A','B','C','D'].map(s=>'<button type="button" aria-pressed="'+(s==='전체')+'" data-h="'+s+'">'+s+'</button>').join('');
$('gchips').innerHTML=['전체','일반','하이엔드'].map(s=>'<button type="button" aria-pressed="'+(s==='전체')+'" data-g="'+s+'">'+s+'</button>').join('');
$('chips').innerHTML=['전체',...STAGES].map(s=>'<button type="button" aria-pressed="'+(s==='전체')+'" data-s="'+s+'">'+s+'</button>').join('');

const hm=iso=>{if(!iso)return'';const d=new Date(iso),ds=ymd(d);return (ds===today()?'':(d.getMonth()+1)+'/'+d.getDate()+' ')+pad(d.getHours())+':'+pad(d.getMinutes())};
function reqStatus(c){
  if(c.todo&&!/배정해 주세요/.test(c.todo))return c.todoSeenAt?'<span class="rs seen">👀 확인 '+hm(c.todoSeenAt)+'</span>':'<span class="rs wait">⏳ 아직 안 봄</span>';
  if(!c.todo&&c.todoDoneAt&&Date.now()-new Date(c.todoDoneAt).getTime()<3*864e5)return'<span class="rs done">✅ 처리</span>';
  return'';
}
function inqType(c){const u=unitOf(c);return inqType0(c).replace(/<\/span>$/,u?' · '+esc(u)+' 관심</span>':'</span>')}
function inqLabel(c){return (inqType0(c).match(/>([^<]+)</)||['',c.stage])[1].replace(/\s\d.*$/,'')}
function inqType0(c){const m=/^\[([^\]]+)\]/.exec(c.todo||'');const t=(m?m[1]+' ':'')+[c.memo,noteTxt[c.id]||'',c.todoLast||''].join(' ');
  if(m&&m[1]==='인콜'||!m&&/인콜/.test(t))return '<span class="it it4">인콜</span>';
  if(m&&m[1]==='관심등록')return '<span class="it it1">관심 등록</span>';
  if(/선착순/.test(t))return '<span class="it it2">선착순 등록</span>';
  if(c.stage==='방문예약'||/방문\s*예약/.test(t))return '<span class="it it3">방문예약'+(c.nextAt?' '+esc(fmtDate(c.nextAt))+(c.nextTime?' '+esc(c.nextTime):''):'')+'</span>';
  return '<span class="it it1">관심 등록</span>'}
function card(c,dueView,ro,showOwner){
  const w=whenText(c),cls='c'+(isLate(c)?' late':'')+(dueView&&!isLate(c)&&c.nextAt===today()?' now':'');
  const canEd=canEdit(c);
  const isNewCall=dueView&&!ro&&c.todo&&c.ownerId===uid&&!/배정해 주세요/.test(c.todo);
  const tel=c.phone?'<a class="tel" href="tel:'+esc(c.phone.replace(/[^0-9+]/g,''))+'"'+(canEd?' data-cid="'+esc(c.id)+'"':'')+'>'+esc(c.phone)+'</a>':'';
  const needAssign=canAsg()&&!ro&&/배정해 주세요/.test(c.todo||'');
  const canVisit=!ro&&c.stage==='방문예약'&&!!c.nextAt;
  const reqBtn=!ro&&c.todo&&c.ownerId===uid&&!/배정해 주세요/.test(c.todo)?'<button type="button" class="vbtn" data-a="reqdone">✅ 확인</button>':'';
  const visitBtn=reqBtn+(canVisit?'<button type="button" class="vbtn'+(vrOpen.has(c.id)?' open':'')+'" data-a="vres">방문 여부 <span class="vrA">'+(vrOpen.has(c.id)?'▴':'▾')+'</span></button>':'');
  const acts=isNewCall?'<button type="button" class="reqGo" data-a="reqopen">확인하기</button>':visitBtn+(needAssign?'<button type="button" class="done" data-a="assign" style="background:#e5243b;border-color:#e5243b;color:#fff">👉 담당자 배정</button><button type="button" class="ab" data-a="view">보기</button>':ro?'<button type="button" class="ab" data-a="view">보기</button><button type="button" class="ab" data-a="cmt">💬 코멘트 달기</button>':(dueView?'<button type="button" class="done" data-a="call">상담기록 추가</button>':'')+'<button type="button" class="ab" data-a="view">보기</button>')+(canEd&&!ro&&c.phone?'<button type="button" class="smsBtn ab" data-a="sms">문자발송</button>':'');
  const lateVisit=c.nextAt&&c.nextAt<today(),lateCall=c.callDate&&c.callDate<today();
  const whenB=w?(lateVisit?'<span class="lateB">⚠ 왔는지 확인 · '+esc(fmtDate(c.nextAt))+'</span>':'<span class="when">🏠 예약 '+esc(w)+'</span>'):'';
  const callB=c.callDate?(lateCall?'<span class="lateB">'+(c.callMiss?'⚠ 부재 확인 · ':'⚠ 콜 확인 · ')+esc(fmtDate(c.callDate))+'</span>':'<span class="callB">'+esc(callText(c))+'</span>'):'';
  const sub=[c.addr].filter(Boolean).map(esc).join(' · ');
  if(isNewCall)return '<article class="c newc" data-id="'+esc(c.id)+'">'+
    '<div class="row"><span class="nm" data-a="quick">'+esc(c.name)+'</span>'+(c.site?'<span class="siteN">'+esc(c.site)+'</span>':'')+'</div>'+
    '<div class="row">'+tel+(c.birth?'<span class="muted" style="font-size:14px">'+esc(c.birth)+'</span>':'')+inqType(c)+'</div>'+
    '<div class="todoB newCall">📞 신규 (미확인 콜) · '+esc(String(c.todo).replace(/^\[[^\]]+\]\s*/,''))+'</div>'+
    '<div class="acts">'+acts+'</div></article>';
  const pinB=pinOn()&&!isNewCall?'<button type="button" class="pinChk" data-pin="'+esc(c.id)+'" aria-pressed="'+pins.has(c.id)+'" aria-label="할일로 보내기">✓</button>':'';
  return '<article class="'+cls+(pinB?' hasPin':'')+'" data-id="'+esc(c.id)+'">'+pinB+
    '<div class="row"><span class="nm" data-a="quick">'+esc(c.name)+'</span>'+(showOwner?'<span class="tag own">'+esc(nameOf(c.ownerId))+'</span>':'')+(c.site?'<span class="siteN">'+esc(c.site)+'</span>':'')+(c.visitedAt?'<span class="tag vis">🏠 방문완료</span>':'')+(c.deal?'<span class="tag deal">📝 '+esc(c.deal)+'</span>':'')+(isSide(c.site)?(!c.sideStatus&&canEdit(c)?'<button type="button" class="tag side sdGo" data-a="sidego">📤 사이드 넘기기</button>':'<span class="tag side">🤝 사이드'+(c.sideStatus?' · '+esc(c.sideStatus):'')+'</span>'):'')+(HEAT[c.heat]?'<span class="tag h'+c.heat+'">'+c.heat+' '+HEAT[c.heat]+'</span>':'')+'</div>'+
    ((whenB||callB)?'<div class="row">'+whenB+callB+'</div>':'')+
    '<div class="row">'+tel+(sub?'<span class="muted" style="font-size:14px">'+sub+'</span>':'')+(c.naverStatus==='ok'?'<span class="nv">✓ 네이버</span>':c.naverStatus==='fail'?'<span class="nv" style="color:#c0254a">네이버 실패</span>':'')+'</div>'+
    (c.todo?'<div class="todoB'+(/배정해 주세요/.test(c.todo)?'':' newCall')+'">'+(/배정해 주세요/.test(c.todo)?'📥 홈페이지 신청 · 담당자를 배정해 주세요':'📞 신규 (미확인 콜) · '+esc(String(c.todo).replace(/^\[[^\]]+\]\s*/,''))+(c.ownerId!==uid?' '+reqStatus(c):''))+'</div>':(c.ownerId!==uid&&reqStatus(c)?'<div class="todoB" style="background:#e3f6ec;color:#05502f">'+esc(c.todoLast||'요청')+' '+reqStatus(c)+'</div>':''))+
    (isNewCall?'<div class="inqT">'+inqType(c)+'</div>':(notesBy[c.id]||[]).length?'<div class="nts">'+notesBy[c.id].map(x=>noteHtml(x,false,c)).join('')+'</div>':(c.memo&&!isSysText(c.memo)?'<div class="memo">'+esc(c.memo)+'</div>':''))+(!isNewCall?'<div class="lastc"><span>'+(c.updatedAt?'최근 기록 '+esc(hm(c.updatedAt)):'')+'</span><button type="button" class="cAdd" data-a="cadd">+ 코멘트 추가</button></div>':'')+'<div class="acts">'+acts+'</div>'+vrPanel(c)+'</article>';
}
let renderHeld=false;
function render(){if(document.querySelector('.cNew')){renderHeld=true;return}renderHeld=false;
  const todoL=list.filter(c=>c.todo).sort((a,b)=>(a.todoAt||'')<(b.todoAt||'')?-1:1);
  $('todoWrap').hidden=!todoL.length;$('todoWrap').querySelector('h2').textContent=owner?'📥 배정할 고객 · 요청':'📞 신규 (미확인 콜)';$('todoList').innerHTML=todoL.map(c=>card(c,true)).join('');
  $('sTodo').hidden=!todoL.length;$('sTodo').textContent='요청 '+todoL.length+'건';
  renderToday();renderBell();renderCal();if(curView==='pin')renderPins();
  {const n=[gfilter!=='전체',filter!=='전체',sortO!=='new',hfilter!=='전체',dfilter!=='전체',vfilter!=='전체',!!inSel].filter(Boolean).length;$('fltN').hidden=!n;$('fltN').textContent=n+'개 적용'}renderInCal();
  const due=list.filter(c=>isDue(c)&&!c.todo).sort(byKey);
  $('due').innerHTML=due.length?due.map(c=>card(c,true)).join(''):'<div class="empty">오늘 방문 예약이나 콜할 고객이 없어요.</div>';
  const q=$('q').value.trim();
  const src=scopeList();
  const shown=src.filter(c=>inOk(c)&&(filter==='전체'||c.stage===filter)&&(gfilter==='전체'||c.grade===gfilter)&&(hfilter==='전체'||c.heat===hfilter)&&(dfilter==='전체'||c.deal===dfilter)&&(vfilter==='전체'||visSt(c)===vfilter)&&(!siteF||(c.site||'(현장 미입력)')===siteF)&&(pickId?c.id===pickId:(!siteIdx||ini(c.site||'(현장 미입력)')===siteIdx)&&(!q||srch(c,q)))).sort(sortO==='new'?(a,b)=>(b.createdAt||'')>(a.createdAt||'')?1:-1:sortO==='recent'?(a,b)=>(b.updatedAt||'')>(a.updatedAt||'')?1:-1:sortO==='name'?(a,b)=>a.name.localeCompare(b.name,'ko'):byKey);
  $('all').innerHTML=shown.length?shown.map(c=>scopeAll?card(c,false,!(canEdit(c)),true):card(c,false)).join(''):'<div class="empty">'+(src.length?'조건에 맞는 고객이 없어요.':'아직 고객이 없어요. 위의 "+ 고객 추가"로 시작하세요.')+'</div>';
  $('sToday').textContent='오늘 방문 '+list.filter(c=>c.nextAt===today()).length+'명';
  $('sCall').textContent='오늘 콜 '+list.filter(isCallDue).length+'명';
  $('sLate').textContent='지난 예약 '+list.filter(isLate).length+'명';
  $('sAll').textContent='전체 '+list.length+'명';
  const sc={};for(const c of (scopeList())){if(gfilter!=='전체'&&c.grade!==gfilter)continue;const k=c.site||'(현장 미입력)';sc[k]=(sc[k]||0)+1}
  const all0=Object.keys(sc).sort((a,b)=>a==='(현장 미입력)'?1:b==='(현장 미입력)'?-1:a.localeCompare(b,'ko'));
  const idxs=new Set(all0.map(ini));
  if(siteIdx&&!idxs.has(siteIdx))siteIdx='';
  $('siteIdx').innerHTML=IDX.slice(0,14).concat([...idxs].filter(k=>k==='A'||k==='기타')).map(k=>'<button type="button" data-k="'+esc(k)+'" aria-pressed="'+(k===siteIdx)+'"'+(idxs.has(k)?'':' disabled')+'>'+esc(k)+'</button>').join('');
  const opts=all0.filter(k=>!siteIdx||ini(k)===siteIdx||k===siteF);
  $('siteChips').innerHTML='<button type="button" data-s="" aria-pressed="'+(!siteF)+'">전체<small>'+list.length+'</small></button>'+opts.map(k=>'<button type="button" data-s="'+esc(k)+'" aria-pressed="'+(k===siteF)+'">'+esc(k)+'<small>'+sc[k]+'</small></button>').join('');
  if(siteF&&!sc[siteF]){siteF=''}
  renderTeam();renderSites();
}
function renderSites(){
  const pool=siteScope==='me'?list:all,g={};
  for(const c of pool){const k=c.site||'(현장 미입력)';(g[k]=g[k]||[]).push(c)}
  const rows=Object.keys(g).map(k=>{const cs=g[k];return{k,gr:cs.find(c=>c.grade)?.grade||'',n:cs.length,v:cs.filter(c=>c.stage==='방문예약').length,t:cs.filter(c=>c.nextAt===today()).length,l:cs.filter(isLate).length,a:cs.filter(c=>c.heat==='A').length,q:cs.filter(c=>/배정해 주세요/.test(c.todo||'')).length}}).sort((a,b)=>b.n-a.n||a.k.localeCompare(b.k));
  $('siteRows').innerHTML=rows.length?rows.map(r=>'<tr class="pick" data-site="'+esc(r.k)+'" tabindex="0"><td class="who">'+esc(r.k)+(r.gr?' <span class="tag '+(r.gr==='하이엔드'?'hi':'lo')+'">'+esc(r.gr)+'</span>':'')+'</td><td class="n" data-l="고객">'+r.n+'</td><td class="n" data-l="방문예약">'+r.v+'</td><td class="n" data-l="오늘 방문">'+r.t+'</td><td data-l="지난 예약" class="n'+(r.l?' bad':'')+'">'+r.l+'</td><td class="n" data-l="A 고객">'+r.a+'</td><td data-l="배정 대기" class="n'+(r.q?' bad':'')+'">'+r.q+'</td></tr>').join(''):'<tr><td colspan="7" class="muted">아직 고객이 없어요.</td></tr>';
  if(sitePick&&g[sitePick]){
    $('siteSec').hidden=false;$('siteWho').textContent=sitePick+' 고객';
    $('siteHchips').innerHTML=['전체','A','B','C','D'].map(h=>'<button type="button" data-h="'+h+'" aria-pressed="'+(h===siteH)+'">'+(h==='전체'?'모든 감도':h+' '+HEAT[h])+'</button>').join('');
    const cs=g[sitePick].filter(c=>siteH==='전체'||c.heat===siteH).sort(byKey);
    $('siteCards').innerHTML=cs.length?cs.map(c=>card(c,false,!(canEdit(c)),true)).join(''):'<div class="empty">조건에 맞는 고객이 없어요.</div>';
  }else $('siteSec').hidden=true;
}
function renderReqs(){
  const el=$('reqList');if(!el)return;
  const rs=all.filter(c=>c.ownerId!==uid&&((c.todo&&!/배정해 주세요/.test(c.todo))||(c.todoDoneAt&&Date.now()-new Date(c.todoDoneAt).getTime()<3*864e5)))
    .sort((a,b)=>(a.todo?0:1)-(b.todo?0:1)||((b.todoAt||b.todoDoneAt||'')>(a.todoAt||a.todoDoneAt||'')?1:-1));
  $('reqSec').hidden=!owner||!rs.length;
  el.innerHTML=rs.map(c=>'<div class="reqRow" data-id="'+esc(c.id)+'"><div><b>'+esc(c.name)+'</b> <span class="muted">→ '+esc(nameOf(c.ownerId))+'</span><div class="muted">'+esc(c.todo||c.todoLast||'요청')+(c.todoAt?' · '+hm(c.todoAt)+' 요청':'')+'</div></div>'+reqStatus(c)+'</div>').join('');
}
function renderTeam(){renderReqs();renderFee();
  $('pendSec').hidden=!owner||!pending.length;
  $('pendList').innerHTML=pending.map(p=>'<div class="c"><div><b>'+esc(p.name||'이름 없음')+'</b><div class="muted">'+esc(String(p.created_at||'').slice(0,10))+' 가입</div></div><button class="pri" type="button" data-ok="'+esc(p.id)+'">승인</button></div>').join('');
  const weekAgo=new Date(Date.now()-7*864e5).toISOString();
  const rows=Object.keys(staff).map(id=>{const cs=all.filter(c=>c.ownerId===id);return{id,name:staff[id].name||'이름 없음',n:cs.length,t:cs.filter(c=>c.nextAt===today()).length,l:cs.filter(isLate).length,w:cs.filter(c=>(c.updatedAt||'')>=weekAgo).length,k:cs.filter(c=>c.stage==='방문예약').length,a:cs.filter(c=>c.heat==='A').length,q:cs.filter(c=>c.todo).length,u:cs.filter(c=>c.todo&&!c.todoSeenAt&&!/배정해 주세요/.test(c.todo)).length}}).sort((a,b)=>b.l-a.l||a.name.localeCompare(b.name));
  $('teamRows').innerHTML=rows.length?rows.map(r=>'<tr class="pick" data-sid="'+esc(r.id)+'" tabindex="0"><td class="who">'+esc(r.name)+(staff[r.id].role==='owner'?' · 대표':'')+'</td><td class="n" data-l="고객">'+r.n+'</td><td class="n" data-l="오늘 방문">'+r.t+'</td><td data-l="지난 예약" class="n'+(r.l?' bad':'')+'">'+r.l+'</td><td class="n" data-l="최근 7일 활동">'+r.w+'</td><td class="n" data-l="방문예약">'+r.k+'</td><td class="n" data-l="A 고객">'+r.a+'</td><td data-l="요청 대기" class="n'+(r.q?' bad':'')+'">'+r.q+'</td><td data-l="안 본 요청" class="n'+(r.u?' bad':'')+'">'+r.u+'</td></tr>').join(''):'<tr><td colspan="9" class="muted">아직 팀원이 없어요.</td></tr>';
  if(teamPick&&staff[teamPick]){
    $('teamList').hidden=false;$('teamWho').textContent=nameOf(teamPick)+'의 고객';$('assignBtn').hidden=!owner||teamPick===uid;
    const cs=all.filter(c=>c.ownerId===teamPick).sort(byKey);
    $('teamCards').innerHTML=cs.length?cs.map(c=>card(c,false,!canEdit(c),true)).join(''):'<div class="empty">고객이 없어요.</div>';
  }else $('teamList').hidden=true;
}
$('pendList').addEventListener('click',async e=>{const b=e.target.closest('[data-ok]');if(!b)return;b.disabled=true;const {error}=await sb.from('profiles').update({approved:true}).eq('id',b.dataset.ok);if(error){b.disabled=false;alertMsg('승인하지 못했어요.')}else loadAll()});
function alertMsg(t){$('sync').textContent=t}
let toastT=null,dtT=null;function toast(t){const el=$('toast');el.textContent=t;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>el.hidden=true,6000);
  // 고객 보기 같은 창이 열려 있으면 그 창 아래쪽에도 띄움 (위쪽 알림이 창에 가려져서)
  const dlg=[...document.querySelectorAll('dialog[open]')].pop();if(!dlg)return;
  let d=document.getElementById('dToast');if(!d){d=document.createElement('div');d.id='dToast';d.setAttribute('role','status');d.style.cssText='position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:99;max-width:90vw;background:#111;color:#fff;border-radius:12px;padding:10px 14px;font-size:14px;font-weight:700;box-shadow:0 6px 20px rgba(0,0,0,.25);text-align:center'}
  if(d.parentNode!==dlg)dlg.appendChild(d);d.textContent=t;d.hidden=false;clearTimeout(dtT);dtT=setTimeout(()=>{d.hidden=true},6000)}
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function b64u(s){const p='='.repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...b].map(c=>c.charCodeAt(0)))}
// 알림 상시 유지: 한 번 허용한 폰은 앱 열 때마다 알아서 등록 확인·다시 등록 (끊겨도 자동 복구)
async function ensurePush(){try{
  if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))return;
  if(Notification.permission!=='granted'){if(Notification.permission==='default')showPushNag();return}
  const reg=await navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready);
  let sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(VAPID)});
  const j=sub.toJSON();await sb.from('push_subs').upsert({user_id:uid,endpoint:j.endpoint,sub:j},{onConflict:'endpoint'});
  const n=$('pushNag');if(n)n.remove();pushState()}catch(_){}}
function showPushNag(){if($('pushNag')||(isIOS()&&!standalone()))return;
  const d=document.createElement('div');d.id='pushNag';d.className='pushNag';d.innerHTML='🔔 새 고객 알림을 받으려면 <b>알림 켜기</b>를 눌러 주세요 <button type="button">알림 켜기</button>';
  d.querySelector('button').addEventListener('click',()=>{d.remove();$('pushBtn').click()});
  const a=$('appView');if(a)a.prepend(d)}
async function pushState(){
  if(!('serviceWorker' in navigator)||!('PushManager' in window)){$('pushBtn').hidden=!isIOS();return}
  const reg=await navigator.serviceWorker.ready;const s=await reg.pushManager.getSubscription();
  $('pushBtn').textContent=s&&Notification.permission==='granted'?'✓ 알림 켜짐':'알림 켜기';
}
$('pushBtn').addEventListener('click',async()=>{
  const out=[];const step=(ok,t)=>{out.push((ok?'✅ ':'❌ ')+t);$('copyTxt').value=out.join('\n')};
  $('cpH').textContent='알림 켜기 진행 상황';$('cpP').textContent='문제가 생기면 이 화면을 캡처해서 보내 주세요.';$('copyBtn').textContent='📋 내용 복사';$('copyBtn').style.cssText='';$('copyTxt').value='';$('copyOk').textContent='';show('alarm');
  try{
    const ios=isIOS(),sa=standalone();
    step(true,'기기: '+(ios?'아이폰':/Android/i.test(navigator.userAgent)?'안드로이드':'컴퓨터')+' / 홈화면 앱: '+(sa?'예':'아니요'));
    if(ios&&!sa){step(false,'아이폰은 사파리 → 공유 → "홈 화면에 추가" 후, 그 아이콘으로 열어야 해요');return}
    if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){step(false,'이 브라우저는 알림을 지원하지 않아요 (갤럭시는 크롬으로 열어 주세요)');return}
    step(true,'브라우저 지원');
    const perm=await Notification.requestPermission();
    if(perm!=='granted'){step(false,'알림 권한: '+perm+' → 휴대폰 설정에서 이 앱(또는 크롬)의 알림을 허용해 주세요');return}
    step(true,'알림 권한 허용');
    const reg=await Promise.race([navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready),new Promise((_,r)=>setTimeout(()=>r(new Error('서비스워커 응답 없음')),10000))]);
    step(true,'서비스워커 준비');
    const old=await reg.pushManager.getSubscription();
    if(old){const oe=old.endpoint;try{await old.unsubscribe()}catch(_){}await sb.from('push_subs').delete().eq('endpoint',oe);step(true,'예전 등록 정리')}
    const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(VAPID)});
    const j=sub.toJSON();step(true,'기기 등록 ('+(new URL(j.endpoint).host)+')');
    const {error}=await sb.from('push_subs').upsert({user_id:uid,endpoint:j.endpoint,sub:j},{onConflict:'endpoint'});
    if(error){step(false,'서버 저장 실패: '+error.message);return}
    step(true,'서버 저장');
    const r=await sb.functions.invoke('notify',{body:{kind:'test'}});
    if(r.error){let m=r.error.message;try{m+=' '+JSON.stringify(await r.error.context.json())}catch(_){}step(false,'시험 알림 실패: '+m);return}
    step(r.data?.sent>0,'시험 알림 발송: '+(r.data?.sent||0)+'/'+(r.data?.devices||0)+'대'+(r.data?.errors?' · '+JSON.stringify(r.data.errors):''));
    if(r.data?.sent>0)step(true,'곧 휴대폰에 "알림이 켜졌어요"가 떠요');
    pushState();
  }catch(e){step(false,'오류: '+(e?.message||e))}
});


// ---------- 고객 창 ----------
function tickNow(){const d=new Date();$('memoNow').textContent='🕒 '+(d.getMonth()+1)+'/'+d.getDate()+'('+DOW[d.getDay()]+') '+pad(d.getHours())+':'+pad(d.getMinutes())+' 기록'}
setInterval(()=>{if($('dlg').open)tickNow()},10000);
function noteAt(iso){const d=new Date(iso),ds=ymd(d);return (ds===today()?'오늘':(d.getMonth()+1)+'/'+d.getDate()+'('+DOW[d.getDay()]+')')+' '+pad(d.getHours())+':'+pad(d.getMinutes())}
const AC={'이능화':'#1f6feb','홍지훈':'#0a8f4e'},ACX=['#7a4cc2','#c26a00','#0f8a8a'];
function authorColor(id){const nm=(staff[id]?.name||'').trim();if(AC[nm])return AC[nm];const ids=Object.keys(staff).sort();return ACX[Math.max(0,ids.indexOf(id))%ACX.length]}
function noteHtml(x,full,cc){if(full&&x.id&&(x.author_id===uid||owner)){const h=noteHtml0(x,full,cc);return h.replace(/^<div class="([^"]*)"/,'<div data-nid="'+esc(x.id)+'" class="$1 hasDel"').replace(/<\/div>$/,'<button type="button" class="ndel" data-ndel="'+esc(x.id)+'" aria-label="삭제">×</button></div>')}return noteHtml0(x,full,cc)}
function noteHtml0(x,full,cc){const who=x.author_id&&staff[x.author_id]?staff[x.author_id].name:'';const cls=full?'log':'nt';
  if(x.kind==='request'){const body=String(x.body||'').replace(/^→\s*/,'');
    return '<div class="'+cls+' req"><b>'+esc(noteAt(x.created_at))+'</b><span class="rq">'+esc((who||'대표')+' →')+'</span> '+esc(body)+'</div>'}
  const boss=isBoss(x),oth=!boss&&cc&&x.author_id&&x.author_id!==cc.ownerId,col=oth?authorColor(x.author_id):'';
  return '<div class="'+cls+(boss?' boss':'')+(oth?' oth':'')+'"'+(col?' style="--ac:'+col+'"':'')+'><b>'+esc(noteAt(x.created_at)+(KIND[x.kind]?' · '+KIND[x.kind]:'')+(who?' · '+who:''))+'</b>'+esc(x.body)+'</div>'}
const KIND={call:'',request:'대표 요청',memo:'',visit:'방문 완료'};
async function loadNotes(c){
  $('logWrap').hidden=true;$('logs').innerHTML='';if(!c)return;
  const {data}=await sb.from('notes').select('*').eq('customer_id',c.id).order('created_at',{ascending:false}).limit(100);
  if(!data||!data.length)return;
  $('logWrap').hidden=false;
  $('logs').innerHTML=data.filter(n=>!isSysNote(n)).map(n=>noteHtml(n,true,c)).join('');
}
function open(c,mode,preTo){
  const ownerAdd=mode==='add';if(ownerAdd)mode='assign';
  if(mode==='view'&&c)return openView(c);
  const visited=mode==='visited';if(visited)mode='call';
  const ro=mode==='view',afterCall=mode==='call';
  // 대표: 새 고객 배정('assign') 또는 기존 고객 열기('edit')에서 담당자 지정·변경 가능
  assignMode=mode==='assign'||(canAsg()&&mode==='edit'&&!!c);
  assignTo=assignMode?(preTo||(c&&c.ownerId!==uid?c.ownerId:null)):null;
  if(assignMode){const ids=Object.keys(staff).filter(id=>owner?id!==uid:staff[id].role!=='owner');
    $('fWho').innerHTML=ids.length?ids.map(id=>'<button type="button" role="radio" data-sid="'+esc(id)+'" aria-checked="'+(id===assignTo)+'">'+esc(nameOf(id))+'</button>').join(''):'<button type="button" disabled>승인된 팀원이 없어요</button>'}
  editing=ro?null:(c||null);$('err').textContent='';
  $('dTitle').textContent=assignMode&&!c?'고객 배정':mode==='assign'&&c?c.name+' 님 담당자 배정':c?(afterCall?c.name+' 님 상담기록 추가':(ro?c.name+' 님 (보기 전용)':'고객 정보')):'고객 추가';
  $('todoGrp').hidden=!assignMode;{const m=/^\[([^\]]+)\]/.exec(c&&c.todo||'');for(const x of $('fInq').children)x.setAttribute('aria-pressed',!!m&&x.dataset.q===m[1])}$('fTodo').value=assignMode?(c&&c.todo&&!/배정해 주세요/.test(c.todo)?String(c.todo).replace(/^\[[^\]]+\]\s*/,''):'콜 부탁해요'):'';
  setGrade(c?.grade||'');closeList();$('fName').value=c?.name||'';$('fPhone').value=c?.phone||'';syncCall();$('fSite').value=c?.site||'';$('fUnit').value=unitOf(c)||'';$('fBirth').value=fmtBirth(c?.birth);setHeat(c?.heat||'');$('fAddr').value=c?.addr||'';
  setType(STAGES.includes(c?.stage)?c.stage:'관심고객');
  $('fDate').value=c?.nextAt||'';setTimeOpt(c?.nextTime||'');
  $('fCallDate').value=visited?'':(c?.callDate||'');fillTimes($('fCallTime'),visited?'':(c?.callTime||''),'시간 미정');
  $('fMemo').value='';tickNow();$('memoNow').hidden=ro;$('fMemo').closest('label').hidden=ro;
  $('memoLbl').textContent=assignMode&&!c?'참고 메모 (선택)':(c?(afterCall?'상담기록':'상담기록 추가 (선택)'):'상담기록');
  for(const el of $('form').querySelectorAll('input,select,textarea,.seg button,.quick2 button'))el.disabled=ro;
  $('delBtn').hidden=!c||ro||afterCall||!(owner||c.ownerId===uid);$('save').hidden=ro;
  $('form').dataset.call=afterCall?'1':'';$('form').dataset.visited=visited?'1':'';
  if(visited){setType('관심고객');$('fDate').value='';$('dTitle').textContent=c.name+' 님 방문 완료';$('memoLbl').textContent='방문 상담 내용';$('fMemo').placeholder='예: 84A 마음에 들어함, 대출 확인 후 연락 주기로';}
  else $('fMemo').placeholder='상담 내용을 적어 주세요. 저장하면 지금 시각으로 기록돼요.';
  // 메모 추가: 코멘트 칸만 (방문 완료 때는 다음 통화 일정도 같이)
  for(const g of $('form').querySelectorAll('.sb > .grp'))g.classList.toggle('mo-hide',afterCall&&!g.contains($('fMemo'))&&!(visited&&g.id==='callGrp'));
  $('memoGo').hidden=!(afterCall&&!visited);
  if(afterCall&&!visited)setTimeout(()=>$('fMemo').focus(),250);
  $('pasteGrp').hidden=!!c||mode==='view'||owner;
  if(ownerAdd){for(const x of $('fInq').children)x.setAttribute('aria-pressed',x.dataset.q==='인콜');$('dTitle').textContent='고객 추가 · 담당자 지정';$('fTodo').value=''}$('pasteBox').open=false;$('pasteTxt').value='';$('pasteMsg').textContent='';
  loadNotes(c);
  // 담당자가 대표 요청 고객을 처음 열면 '확인'으로 표시
  autoReq(c);
  show('dlg');const sbx=$('form').querySelector('.sb');if(sbx)sbx.scrollTop=0;if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
}
async function save(e){
  e.preventDefault();
  const name=$('fName').value.trim()||($('fPhone').value.trim()?'이름 미상':'');
  if(!name){$('err').textContent='성명이나 연락처 중 하나는 적어 주세요.';$('fPhone').focus();return}
  if(ctype==='방문예약'&&!$('fDate').value){$('err').textContent='방문 예약 날짜를 적어 주세요.';$('fDate').focus();return}
  const prev0=editing||{};
  // 기존 고객인데 담당자를 안 바꿨으면 일반 저장으로 처리
  const reassign=assignMode&&!!assignTo&&(!editing||assignTo!==prev0.ownerId||/배정해 주세요/.test(prev0.todo||''));
  if(assignMode&&!editing&&!assignTo){$('err').textContent='담당자를 골라 주세요.';return}
  if(editing&&assignMode&&!assignTo&&/배정해 주세요/.test(prev0.todo||'')&&$('fWho').querySelector('[data-sid]')){$('err').textContent='담당자를 골라 주세요.';return}
  if(reassign&&!$('fTodo').value.trim()){$('err').textContent='요청할 일을 적어 주세요.';$('fTodo').focus();return}
  const wasAssign=assignMode;assignMode=reassign;
  const afterCall=!!$('form').dataset.call,memo=$('fMemo').value.trim(),prev=editing||{};
  const inqSel=$('fInq').querySelector('[aria-pressed=true]')?.dataset.q||'';
  const todoTxt=assignMode?((inqSel?'['+inqSel+'] ':'')+($('fTodo').value.trim().replace(/^\[[^\]]+\]\s*/,'')||'콜 부탁해요')):'';
  const clearTodo=!wasAssign&&!!memo&&!!prev.todo&&!/배정해 주세요/.test(prev.todo)&&prev.ownerId===uid;
  const row={name,phone:fmtPhone($('fPhone').value),grade:gradeOf($('fSite').value.trim())||grade,site:$('fSite').value.trim(),birth:fmtBirth($('fBirth').value),addr:$('fAddr').value.trim(),heat,
    stage:ctype,visit_date:ctype==='방문예약'?$('fDate').value:null,visit_time:ctype==='방문예약'?($('fTime').value||''):'',
    last_memo:memo||prev.memo||'',updated_at:new Date().toISOString(),
    call_date:$('fCallDate').value||null,call_time:$('fCallDate').value?($('fCallTime').value||''):''};
  {const u=$('fUnit').value.trim();if(u!==(prev.interest||''))row.interest=u}
  if((afterCall&&$('form').dataset.visited)||(row.call_date||'')!==(prev.callDate||'')||row.call_time!==(prev.callTime||'')){row.call_notified_at=null;row.call_alerts=0}
  if($('form').dataset.visited&&colVisited&&!prev.visitedAt)row.visited_at=resvISO(prev);
  if(assignMode){row.todo=todoTxt;row.todo_at=new Date().toISOString();row.todo_last=todoTxt;row.todo_seen_at=null;row.todo_done_at=null}
  if(clearTodo){row.todo='';row.todo_at=null;row.todo_done_at=new Date().toISOString();if(!prev.todoSeenAt)row.todo_seen_at=new Date().toISOString()}
  $('save').disabled=true;
  try{
    let id=prev.id;
    // 관심 타입 칸(20 SQL)이 아직 없으면 그 값만 빼고 저장
    const noInt=e=>e&&/interest/.test(e.message||'')&&('interest' in row)&&(delete row.interest,toast('관심 타입은 20 SQL을 실행해야 저장돼요'),true);
    if(editing){if(assignMode)row.owner_id=assignTo;let {error}=await sb.from('customers').update(row).eq('id',id);if(noInt(error))({error}=await sb.from('customers').update(row).eq('id',id));if(error)throw error}
    else{row.owner_id=assignMode?assignTo:uid;row.created_by=uid;let {data,error}=await sb.from('customers').insert(row).select('id').single();if(noInt(error))({data,error}=await sb.from('customers').insert(row).select('id').single());if(error)throw error;id=data.id}
    const notes=[];
    if(assignMode)notes.push({customer_id:id,kind:'request',body:'→ '+nameOf(assignTo)+' · '+todoTxt});
    const wasVisit=!!$('form').dataset.visited;
    if(wasVisit)notes.push({customer_id:id,kind:'visit',created_at:resvISO(prev),body:'방문 완료'+(prev.nextAt?' ('+fmtDate(prev.nextAt)+(prev.nextTime?' '+prev.nextTime:'')+')':'')+(memo?' · '+memo:'')});
    else if(memo)notes.push({customer_id:id,kind:afterCall?'call':'memo',body:memo});
    if(notes.length){const {error}=await sb.from('notes').insert(notes);if(error)throw error}
    close('dlg');loadAll();
    const doc={...prev,...fromRow({...row,id,owner_id:row.owner_id||prev.ownerId,last_memo:row.last_memo,todo:row.todo??prev.todo,naver_href:prev.naverHref,naver_status:prev.naverStatus})};
    const visitChanged=(assignMode&&!!editing&&!!doc.nextAt)||(doc.nextAt||'')!==(prev.nextAt||'')||(doc.nextTime||'')!==(prev.nextTime||'')||(doc.nextAt&&(doc.name!==prev.name||doc.site!==prev.site||doc.phone!==prev.phone));
    if(assignMode){toast('배정했어요. 알림 보내는 중…');sb.functions.invoke('notify',{body:{kind:'assign',customer_id:id}}).then(({data,error})=>{
      if(!error&&data?.sent)toast('✓ '+nameOf(assignTo)+'님 휴대폰으로 알림을 보냈어요');
      else{toast(nameOf(assignTo)+'님이 아직 알림을 안 켜서 카톡으로 알려 주세요');openAssignCopy({...doc,todo:todoTxt},nameOf(assignTo))}})}
    if(visitChanged&&(doc.nextAt||prev.naverHref)){toast('네이버 캘린더에 저장하는 중…');
      sb.functions.invoke('naver-cal',{body:{action:'upsert',customer_id:id}}).then(({data,error})=>{
        if(!error&&data?.ok){toast(doc.nextAt?'✓ 네이버 "우리끼리 스케줄"에 등록했어요':'✓ 네이버 캘린더에서 지웠어요');loadAll()}
        else if(doc.nextAt&&!assignMode){toast('네이버 자동 등록이 안 됐어요. 복사해서 넣어 주세요');lastSaved=doc;openCopy(doc);loadAll()}})}
  }catch(err){$('err').textContent='저장하지 못했어요. 다시 눌러 주세요. ('+(err?.message||'')+')'}
  finally{$('save').disabled=false}
}

// ---------- 복사 ----------
function copyText(c){
  let when='';if(c.nextAt){const [y,m,d]=c.nextAt.split('-').map(Number);when=m+'/'+d+'('+DOW[new Date(y,m-1,d).getDay()]+')';
    if(c.nextTime){const h=+c.nextTime.slice(0,2);when+=' '+(h<12?'오전 ':'오후 ')+((h+11)%12+1)+':'+c.nextTime.slice(3)}}
  const l1=(c.stage==='방문예약'?'🏠 '+c.name+' 님 방문':'📞 '+c.name+' 님 연락')+(c.site?' · '+c.site:'');
  const who=c.ownerId?nameOf(c.ownerId):(meP?.name||'');
  const l3=[c.phone,c.grade,c.heat&&HEAT[c.heat]?c.heat+' '+HEAT[c.heat]:'',who?'담당 '+who:''].filter(Boolean).join(' · ');
  return [l1,when,l3].filter(Boolean).join('\n');
}
function openCopy(c){$('cpH').textContent='방문예약 저장했어요';$('cpP').textContent='아래 내용을 복사해서 네이버 캘린더 새 일정에 붙여넣고, 날짜·시간만 고른 뒤 공유 캘린더에 저장하세요.';$('copyBtn').textContent='📋 네이버 캘린더용 복사';$('copyBtn').style.cssText='';$('copyTxt').value=copyText(c);$('copyOk').textContent='';show('alarm')}
function openAssignCopy(c,who){$('cpH').textContent=who+'님에게 배정했어요';$('cpP').textContent='아래 문구를 복사해서 카톡으로 보내 주세요.';$('copyBtn').textContent='💬 카톡으로 보낼 문구 복사';$('copyBtn').style.cssText='background:#fee500;color:#191919;border-color:#fee500';
  $('copyTxt').value=['[고객 배정] '+who+'님',c.name+(c.phone?' '+c.phone:'')+(c.site?' · '+c.site:''),'요청: '+c.todo,'고객관리에서 확인해 주세요 🙏'].join('\n');$('copyOk').textContent='';show('alarm')}
$('copyBtn').addEventListener('click',async()=>{
  const t=$('copyTxt').value;
  try{await navigator.clipboard.writeText(t);$('copyOk').textContent='✓ 복사했어요. 붙여넣기 하세요.'}
  catch(e){$('copyTxt').focus();$('copyTxt').select();try{document.execCommand('copy');$('copyOk').textContent='✓ 복사했어요. 붙여넣기 하세요.'}catch(_){$('copyOk').textContent='위 글자를 길게 눌러 직접 복사해 주세요.'}}
});
$('alarmNo').addEventListener('click',()=>close('alarm'));

// ---------- 입력 도우미 ----------
function fmtBirth(v){const d=String(v||'').replace(/\D/g,'');return d.length===8?d.slice(2):d.slice(0,6)}
$('fBirth').addEventListener('input',()=>{const v=$('fBirth').value.replace(/\D/g,'').slice(0,6);if(v!==$('fBirth').value)$('fBirth').value=v});
function setHeat(h){heat=h;for(const b of $('fHeat').children)b.setAttribute('aria-checked',b.dataset.h===h)}
$('fHeat').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;setHeat(heat===b.dataset.h?'':b.dataset.h)});
function fmtPhone(v){const d=String(v||'').replace(/\D/g,'').slice(0,11);
  if(d.startsWith('02')){if(d.length<=2)return d;if(d.length<=5)return d.slice(0,2)+'-'+d.slice(2);if(d.length<=9)return d.slice(0,2)+'-'+d.slice(2,d.length-4)+'-'+d.slice(-4);return d.slice(0,2)+'-'+d.slice(2,6)+'-'+d.slice(6,10)}
  if(/^1[5-9]/.test(d)&&d.length<=8)return d.length<=4?d:d.slice(0,4)+'-'+d.slice(4);
  if(d.length<=3)return d;if(d.length<=7)return d.slice(0,3)+'-'+d.slice(3);
  if(d.length<=10&&!d.startsWith('01'))return d.slice(0,3)+'-'+d.slice(3,6)+'-'+d.slice(6);
  if(d.length===10&&d.startsWith('01')&&!d.startsWith('010'))return d.slice(0,3)+'-'+d.slice(3,6)+'-'+d.slice(6);
  return d.slice(0,3)+'-'+d.slice(3,7)+'-'+d.slice(7)}
function syncCall(){const d=$('fPhone').value.replace(/\D/g,'');$('callBtn').hidden=d.length<9;$('callBtn').href='tel:'+d}
$('fPhone').addEventListener('input',()=>{const f=fmtPhone($('fPhone').value);if(f!==$('fPhone').value)$('fPhone').value=f;syncCall()});
const TIMES=[];for(let m=8*60;m<=21*60;m+=30)TIMES.push(pad(Math.floor(m/60))+':'+pad(m%60));
function fillTimes(sel,v,none){const ts=v&&!TIMES.includes(v)?[...TIMES,v].sort():TIMES;
  sel.innerHTML='<option value="">'+(none||'시간 미정')+'</option>'+ts.map(t=>{const h=+t.slice(0,2);return '<option value="'+t+'">'+(h<12?'오전 ':'오후 ')+((h+11)%12+1)+':'+t.slice(3)+'</option>'}).join('');sel.value=v||''}
$('callQuick').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=addDays(+b.dataset.d);if($('fCallDate').value===d){$('fCallDate').value='';$('fCallTime').value=''}else $('fCallDate').value=d});
function setTimeOpt(v){const ts=v&&!TIMES.includes(v)?[...TIMES,v].sort():TIMES;
  $('fTime').innerHTML='<option value="">시간 미정</option>'+ts.map(t=>{const h=+t.slice(0,2);return '<option value="'+t+'">'+(h<12?'오전 ':'오후 ')+((h+11)%12+1)+':'+t.slice(3)+'</option>'}).join('');$('fTime').value=v||''}
setTimeOpt('');
function setType(t){ctype=t;for(const b of $('fType').children)b.setAttribute('aria-checked',b.dataset.t===t);$('visitRow').hidden=t!=='방문예약'}
$('fType').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;setType(b.dataset.t);if(ctype==='방문예약'&&!$('fDate').value)$('fDate').focus()});
function setGrade(g){grade=g;for(const b of $('fGrade').children)b.setAttribute('aria-checked',b.dataset.g===g)}
$('fGrade').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;setGrade(grade===b.dataset.g?'':b.dataset.g);if($('siteList').hidden===false)fillList()});
function closeList(){$('siteList').hidden=true;$('fSite').setAttribute('aria-expanded','false');hl=-1}
function fillList(){
  const q=norm($('fSite').value),qc=cho(q);
  const pool=SITES;
  matches=(q?pool.filter(x=>siteMatch(x.n,q)):pool).slice(0,40);
  $('siteList').innerHTML=matches.length?matches.map((x,i)=>'<li role="option" id="so'+i+'" data-i="'+i+'" aria-selected="'+(i===hl)+'"><span>'+esc(x.n)+'</span><span class="g '+(x.g==='하이엔드'?'hi':'lo')+'">'+x.g+'</span></li>').join(''):'<li class="muted" style="cursor:default">목록에 없어요. 그대로 저장하면 새 현장으로 기록돼요.</li>';
  $('siteList').hidden=false;$('fSite').setAttribute('aria-expanded','true');
}
function pickSite(i){const x=matches[i];if(!x)return;$('fSite').value=x.n;setGrade(x.g);closeList()}
$('fSite').addEventListener('focus',()=>{hl=-1;fillList()});
$('fSite').addEventListener('input',()=>{hl=-1;fillList();const g=gradeOf($('fSite').value.trim());if(g)setGrade(g)});
$('fSite').addEventListener('keydown',e=>{
  if($('siteList').hidden)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();hl=Math.max(0,Math.min(matches.length-1,hl+(e.key==='ArrowDown'?1:-1)));fillList();$('so'+hl)?.scrollIntoView({block:'nearest'})}
  else if(e.key==='Enter'&&hl>=0){e.preventDefault();pickSite(hl)}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeList()}
});
$('siteList').addEventListener('mousedown',e=>e.preventDefault());
$('siteList').addEventListener('click',e=>{const li=e.target.closest('li[data-i]');if(li)pickSite(+li.dataset.i)});
$('fSite').addEventListener('blur',()=>setTimeout(closeList,120));

// ---------- 버튼 연결 ----------
$('hchips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;hfilter=b.dataset.h;for(const x of $('hchips').children)x.setAttribute('aria-pressed',x===b);render()});
$('gchips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;gfilter=b.dataset.g;for(const x of $('gchips').children)x.setAttribute('aria-pressed',x===b);render()});
$('chips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;filter=b.dataset.s;for(const x of $('chips').children)x.setAttribute('aria-pressed',x===b);render()});
$('form').addEventListener('submit',save);
$('assignBtn').addEventListener('click',()=>{if(teamPick)open(null,'assign',teamPick)});
$('assignTop').addEventListener('click',()=>open(null,'assign'));
$('fWho').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||!b.dataset.sid)return;assignTo=b.dataset.sid;for(const x of $('fWho').children)x.setAttribute('aria-checked',x===b)});
$('fInq').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const on=b.getAttribute('aria-pressed')!=='true';for(const x of $('fInq').children)x.setAttribute('aria-pressed',on&&x===b)});
$('todoQuick').addEventListener('click',e=>{const b=e.target.closest('button');if(b)$('fTodo').value=b.textContent});
const cardClick=src=>e=>{const b=e.target.closest('[data-a]');if(!b)return;const c=src().find(x=>x.id===b.closest('[data-id]').dataset.id);if(!c)return;if(b.dataset.a==='copy')openCopy(c);else if(b.dataset.a==='sms')openSms(c);else if(b.dataset.a==='reqdone')reqDone(c);else if(b.dataset.a==='reqopen'){openView(c)}else if(b.dataset.a==='cmt')openCmt(c);else if(b.dataset.a==='sidego')sideSend(c);else open(c,b.dataset.a)};
$('todoList').addEventListener('click',e=>{e.stopPropagation();cardClick(()=>list)(e)});
$('meView').addEventListener('click',e=>{if(e.target.closest('#todoList,#tl,#tlDone'))return;cardClick(()=>all)(e)});
// 고객 탭 범위: 담당자별(이능화 / 홍지훈 …) 또는 전체
let scopeWho='';
const scopeList=()=>scopeWho?all.filter(c=>c.ownerId===scopeWho):all;
const scopeTitle=()=>scopeWho?nameOf(scopeWho)+' 고객':'팀 전체 고객';
function renderScope(){const ids=Object.keys(staff).filter(id=>staff[id].role!=='owner').sort((a,b)=>nameOf(a).localeCompare(nameOf(b),'ko'));
  if(scopeWho&&!staff[scopeWho])scopeWho='';
  $('scopeSeg').innerHTML=ids.map(id=>'<button type="button" data-who="'+esc(id)+'" aria-pressed="'+(scopeWho===id)+'">'+esc(nameOf(id))+'</button>').join('')+'<button type="button" data-who="" aria-pressed="'+(!scopeWho)+'">전체</button>'}
$('scopeSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;scopeWho=b.dataset.who||'';for(const x of $('scopeSeg').children)x.setAttribute('aria-pressed',x===b);siteF='';pickId=null;syncSpBtn();if(curView==='mine')$('hTitle').textContent=scopeTitle();$('mineH').textContent=scopeTitle();render()});
$('teamCards').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const c=all.find(x=>x.id===b.closest('[data-id]').dataset.id);if(c)open(c,owner?'edit':'view')});
$('addBtn').addEventListener('click',()=>open(null,canAsg()?'add':undefined));
$('cancel').addEventListener('click',()=>close('dlg'));
$('cancel2').addEventListener('click',()=>close('dlg'));
// ---- 검색: 이름·번호·현장·거주지·메모 (초성도 가능) + 자동완성
const isCho=t=>/^[ㄱ-ㅎ]+$/.test(t);
function hay(c){return [c.name,c.phone,(c.phone||'').replace(/\D/g,''),c.site,c.addr,c.memo,c.todo,noteTxt[c.id]||''].join(' ')}
function srch(c,q){const qs=norm(q);if(!qs)return true;const h=norm(hay(c));
  if(h.includes(qs))return true;
  if(c.site&&siteMatch(c.site,q))return true;
  if(/^\d{3,}$/.test(qs))return(c.phone||'').replace(/\D/g,'').includes(qs);
  if(isCho(qs))return cho(norm([c.name,c.site,c.addr].join(''))).includes(qs);return false}
function hitWhere(c,q){const qs=norm(q);
  if(norm(c.name).includes(qs)||(isCho(qs)&&cho(norm(c.name)).includes(qs)))return'';
  if((c.phone||'').replace(/\D/g,'').includes(qs.replace(/\D/g,''))&&/\d/.test(qs))return c.phone;
  if(c.site&&siteMatch(c.site,q))return'';
  if(norm(c.addr).includes(qs))return c.addr;
  const t=[c.memo,noteTxt[c.id]||''].join(' ');const i=norm(t).length?t.toLowerCase().indexOf(q.trim().toLowerCase()):-1;
  if(i>=0)return'메모: …'+t.slice(Math.max(0,i-8),i+q.length+14).trim()+'…';return''}
let sHits=[],sHl=-1;
function fillSuggest(){const q=$('q').value.trim(),box=$('qList');
  if(!q){box.hidden=true;return}
  sHits=(scopeList()).filter(c=>srch(c,q)).slice(0,8);
  box.innerHTML=sHits.length?sHits.map((c,i)=>{const w=hitWhere(c,q);return'<li role="option" data-i="'+i+'" aria-selected="'+(i===sHl)+'"><b>'+esc(c.name)+'</b>'+(c.site?'<span class="ss">'+esc(c.site)+'</span>':'')+(c.heat?'<span class="tag h'+c.heat+'">'+c.heat+'</span>':'')+(w?'<div class="sw">'+esc(w)+'</div>':'')+'</li>'}).join(''):'<li class="none">찾는 고객이 없어요</li>';
  box.hidden=false}
$('q').addEventListener('input',()=>{sHl=-1;pickId=null;render();fillSuggest()});
$('q').addEventListener('focus',()=>{fillSuggest();if(innerWidth<900)setTimeout(()=>$('q').scrollIntoView({block:'start',behavior:'smooth'}),250)});
$('q').addEventListener('blur',()=>setTimeout(()=>$('qList').hidden=true,180));
$('q').addEventListener('keydown',e=>{if($('qList').hidden)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sHl=Math.max(0,Math.min(sHits.length-1,sHl+(e.key==='ArrowDown'?1:-1)));fillSuggest()}
  else if(e.key==='Enter'){e.preventDefault();const c=sHits[sHl>=0?sHl:0];if(c)pickCust(c)}
  else if(e.key==='Escape')$('qList').hidden=true});
$('qList').addEventListener('mousedown',e=>{const li=e.target.closest('li[data-i]');if(!li)return;e.preventDefault();const c=sHits[+li.dataset.i];if(c)pickCust(c)});
function pickCust(c){pickId=c.id;$('qList').hidden=true;$('q').value=c.name;$('q').blur();render();setTimeout(()=>{const el=document.querySelector('#all [data-id="'+c.id+'"]');if(el)el.scrollIntoView({block:'start',behavior:'smooth'})},50)}
const pick=e=>{const r=e.target.closest('tr[data-sid]');if(!r)return;if(e.type==='keydown'&&e.key!=='Enter')return;teamPick=r.dataset.sid;renderTeam();$('teamList').scrollIntoView({behavior:'smooth'})};
$('teamRows').addEventListener('click',pick);$('teamRows').addEventListener('keydown',pick);
function setView(v){const sameV=started&&v===curView;curView=v;
  for(const x of $('tabs').children)x.setAttribute('aria-pressed',x.dataset.v===v);
  for(const x of $('bnav').children)x.setAttribute('aria-pressed',x.dataset.v===v);
  const me=v==='today'||v==='mine';document.body.classList.toggle('v-mine',v==='mine'||v==='side'||v==='pin');
  $('meView').hidden=!me;$('secToday').hidden=v!=='today';$('secMine').hidden=v!=='mine';
  $('teamView').hidden=v!=='team';$('siteView').hidden=v!=='site';$('sideView').hidden=v!=='side';$('pinView').hidden=v!=='pin';if(v==='pin')renderPins();if(v==='side')renderSide();$('myStats').hidden=!me;$('addBtn').hidden=false;
  $('hTitle').textContent=v==='team'?'팀 고객관리 현황':v==='side'?'사이드 관리':v==='pin'?'할일':v==='site'?'현장별 고객관리':v==='mine'?scopeTitle():'고객관리';
  renderTeam();renderSites();if(!sameV)window.scrollTo(0,0)}
// 다른 앱(카톡 등) 갔다 와도 보던 자리 그대로: 스크롤 위치 기억 → 앱이 새로 켜져도 복원
let scrT=null;addEventListener('scroll',()=>{clearTimeout(scrT);scrT=setTimeout(()=>{try{sessionStorage.setItem('crmPos',JSON.stringify({v:curView,y:scrollY,t:Date.now()}))}catch(_){}},200)},{passive:true});
let posDone=false;function restorePos(){if(posDone)return;posDone=true;try{const p=JSON.parse(sessionStorage.getItem('crmPos')||'null');if(!p||Date.now()-p.t>60*60e3)return;
  if(p.v&&p.v!==curView)setView(p.v);let n=0;const go=()=>{scrollTo(0,p.y);if(Math.abs(scrollY-p.y)>40&&n++<10)setTimeout(go,150)};setTimeout(go,60)}catch(_){}}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setView(b.dataset.v)});
$('bnav').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setView(b.dataset.v)});
$('fab').addEventListener('click',()=>open(null,canAsg()?'add':undefined));
$('siteIdx').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;siteIdx=siteIdx===b.dataset.k?'':b.dataset.k;render()});
$('siteChips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;siteF=b.dataset.s;render()});
$('sortChips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;sortO=b.dataset.o;for(const x of $('sortChips').children)x.setAttribute('aria-pressed',x===b);render()});
const pickSiteRow=e=>{const r=e.target.closest('tr[data-site]');if(!r)return;if(e.type==='keydown'&&e.key!=='Enter')return;sitePick=r.dataset.site;siteH='전체';renderSites();$('siteSec').scrollIntoView({behavior:'smooth'})};
$('siteRows').addEventListener('click',pickSiteRow);$('siteRows').addEventListener('keydown',pickSiteRow);
$('siteScope').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;siteScope=b.dataset.sc;for(const x of $('siteScope').children)x.setAttribute('aria-pressed',x===b);renderSites()});
$('siteHchips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;siteH=b.dataset.h;renderSites()});
$('siteCards').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const c=all.find(x=>x.id===b.closest('[data-id]').dataset.id);if(!c)return;if(b.dataset.a==='sms'){openSms(c);return}if(b.dataset.a==='copy')openCopy(c);else open(c,(canEdit(c))?b.dataset.a:'view')});
$('delBtn').addEventListener('click',()=>{$('cfmTxt').textContent=(editing?.name||'')+' 님의 정보와 통화 기록이 모두 지워지고 되돌릴 수 없어요.';show('cfm')});
$('cfmNo').addEventListener('click',()=>close('cfm'));
$('cfmYes').addEventListener('click',async()=>{const c=editing;close('cfm');close('dlg');close('vw');if(!c)return;
  // 화면에서는 바로 지우고, 네이버 캘린더 정리·실제 삭제는 뒤에서 (캘린더 정리에 몇 초 걸려서)
  all=all.filter(x=>x.id!==c.id);list=list.filter(x=>x.id!==c.id);try{render()}catch(_){}toast('🗑 '+(c.name||'')+' 님을 삭제했어요');
  try{await sb.functions.invoke('naver-cal',{body:{action:'delete',customer_id:c.id}})}catch(_){}
  const {error}=await sb.from('customers').delete().eq('id',c.id);if(error)toast('삭제하지 못했어요 — 다시 해 주세요');loadAll()});


// ================= 오늘 할 일 (시간순) =================
function tlNotes(c){const L=allNotes.filter(n=>n.customer_id===c.id&&!isSysNote(n)).slice(0,2);if(!L.length)return c.memo&&!isSysText(c.memo)?'<p class="tn">'+esc(c.memo)+'</p>':'';
  return L.map(n=>'<p class="tn"><small>'+esc(noteAt(n.created_at))+(staff[n.author_id]?' · '+esc(staff[n.author_id].name):'')+'</small>'+esc(n.body)+'</p>').join('')}
// 오늘 스케줄 간략보기: 이름 누르면 그 자리에서 펼쳐짐
const peekOpen=new Set();
function peekHtml(c){if(!peekOpen.has(c.id))return'';const ph=(c.phone||'').replace(/[^0-9+]/g,'');
  const L=allNotes.filter(n=>n.customer_id===c.id&&!isSysNote(n));
  return '<div class="pk"><div class="pkH">'+(ph?'<a class="pkTel" href="tel:'+esc(ph)+'" data-cid="'+esc(c.id)+'">'+esc(c.phone)+'</a>':'<span class="muted">연락처 없음</span>')+(c.site?'<span class="siteN">'+esc(c.site)+'</span>':'')+'</div>'+
    '<div class="pkN">'+(L.length?L.map(n=>'<p><small>'+esc(noteAt(n.created_at))+(staff[n.author_id]?' · '+esc(staff[n.author_id].name):'')+'</small>'+esc(n.body)+'</p>').join(''):(c.memo&&!isSysText(c.memo)?'<p>'+esc(c.memo)+'</p>':'<p class="muted">코멘트가 없어요</p>'))+'</div>'+
    '<div class="pkB"><button type="button" data-a="call">✍️ 코멘트</button><button type="button" data-a="view">자세히 ›</button></div></div>'}
function renderToday(){
  const t=today(),items=[];
  for(const c of list){if(c.callDate&&c.callDate<=t)items.push({c,k:'call',d:c.callDate,tm:c.callTime})}
  // 오늘 방문 + 날짜 지났는데 아직 결과(방문완료·노쇼·취소)를 안 누른 방문예약
  for(const c of all){if(c.stage==='방문예약'&&c.nextAt&&c.nextAt<=t&&!c.visitedAt)items.push({c,k:'visit',d:c.nextAt,tm:c.nextTime})}
  // 들어온 시각 기준 가까운 순: 앞으로 할 일(가까운 시간부터) → 이미 지난 오늘 일(최근부터) → 시간 미정 → 지난 날짜 확인
  const nd=new Date(),now=String(nd.getHours()).padStart(2,'0')+':'+String(nd.getMinutes()).padStart(2,'0');
  const mins=h=>{const m=/^(\d{1,2}):(\d{2})/.exec(h||'');return m?+m[1]*60+ +m[2]:null},nm=mins(now);
  const key=x=>{if(x.d<t)return[3,x.d];const m=mins(x.tm);if(m==null)return[2,0];return m>=nm-30?[0,m]:[1,-m]};
  items.sort((a,b)=>{const A=key(a),B=key(b);return A[0]-B[0]||(A[1]<B[1]?-1:A[1]>B[1]?1:0)});
  $('tlCount').textContent=items.length?items.length+'건':'';
  $('tl').innerHTML=items.length?items.map(x=>{const c=x.c,over=x.d<t;
    const tm=over?'<small>'+esc(fmtDate(x.d))+'</small>'+(x.k==='visit'?'왔는지 확인':c.callMiss?'부재 확인':'콜 확인'):(x.tm?esc(x.tm):'시간 미정')+'<small class="kd '+x.k+'">'+(x.k==='visit'?'방문 예약':'콜 하기')+'</small>';
    const ph=c.phone.replace(/[^0-9+]/g,'');
    const lastN=(notesBy[c.id]||[])[0];
    return '<div class="ti'+(over?' over':'')+(peekOpen.has(c.id)?' pko':'')+'" data-id="'+esc(c.id)+'"><div class="tm">'+tm+'</div>'+
      '<div class="who" data-a="quick"><b>'+(x.k==='call'?'📞 ':'🏠 ')+esc(c.name)+'</b>'+(c.heat?' <span class="tag h'+c.heat+'" style="font-size:11px">'+c.heat+'</span>':'')+(c.ownerId!==uid?' <span class="tag own" style="font-size:11px">'+esc(nameOf(c.ownerId))+'</span>':'')+(isSide(c.site)?' <span class="tag sideY">사이드</span>':'')+
      '<div>'+esc([c.site,(c.callMiss?'부재 '+c.callMiss+'회':'')].filter(Boolean).join(' · '))+'</div>'+tlNotes(c)+'</div>'+peekHtml(c)+'</div>'}).join('')
    :'<div class="empty">오늘 스케줄이 없어요 👍<br><span style="font-size:14px">고객 창에서 "추후 통화 스케줄"이나 방문예약을 잡으면 여기에 떠요.</span></div>';
  // 다가오는 방문예약 (내일 ~ 모레)
  const d2=addDays(2),up=all.filter(c=>c.stage==='방문예약'&&c.nextAt&&c.nextAt>t&&c.nextAt<=d2).sort((a,b)=>(a.nextAt+(a.nextTime||'99'))<(b.nextAt+(b.nextTime||'99'))?-1:1);
  $('upWrap').hidden=!up.length;
  $('tlUp').innerHTML=up.map(c=>{const dn=Math.round((new Date(c.nextAt+'T00:00')-new Date(t+'T00:00'))/864e5),ph=(c.phone||'').replace(/[^0-9+]/g,'');
    return '<div class="ti'+(peekOpen.has(c.id)?' pko':'')+'" data-id="'+esc(c.id)+'"><div class="tm"><span class="dd">D-'+dn+'</span><small>'+esc(fmtDate(c.nextAt))+'</small>'+(c.nextTime?esc(c.nextTime):'시간 미정')+'</div>'+
      '<div class="who" data-a="quick"><b>🏠 '+esc(c.name)+'</b>'+(c.heat?' <span class="tag h'+c.heat+'" style="font-size:11px">'+c.heat+'</span>':'')+(c.ownerId!==uid?' <span class="tag own" style="font-size:11px">'+esc(nameOf(c.ownerId))+'</span>':'')+(isSide(c.site)?' <span class="tag sideY">사이드</span>':'')+'<div>'+esc(c.site||'')+'</div>'+tlNotes(c)+'</div>'+peekHtml(c)+'</div>'}).join('');
  // 끝낸 일: 오늘 내가 남긴 통화·부재·방문 기록
  const done=[];
  for(const c of list){const n=(notesBy[c.id]||[]).find(x=>x.author_id===uid&&['call','miss','visit','drop','vplan'].includes(x.kind)&&ymd(new Date(x.created_at))===t);
    if(n&&!items.some(i=>i.c===c))done.push({c,n})}
  done.sort((a,b)=>a.n.created_at<b.n.created_at?1:-1);
  $('doneWrap').hidden=!done.length;$('doneN').textContent=done.length+'건';
  $('tlDone').innerHTML=done.map(({c,n})=>'<div class="dr" data-id="'+esc(c.id)+'" data-a="edit"><span class="t">'+esc(hm(n.created_at).replace(/^오늘\s*/,''))+'</span><span class="n"><b>'+esc(c.name)+'</b>'+esc(c.site||'')+'</span><span class="r">'+esc(RESL[n.kind]||'기록')+'</span></div>').join('');
}
const RESL={call:'✅ 통화완료',miss:'📵 부재중',visit:'🏠 방문 완료',drop:'🙅 관심없음',vplan:'🏠 방문예약'};
$('secToday').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||e.target.closest('#todoList'))return;const row=b.closest('[data-id]');if(!row)return;const c=all.find(x=>x.id===row.dataset.id);if(!c)return;
  if(b.dataset.a==='peek'){peekOpen.has(c.id)?peekOpen.delete(c.id):peekOpen.add(c.id);renderToday();return}
  if(b.dataset.a==='sms')openSms(c);else open(c,b.dataset.a)});

// ================= 통화 후 결과 창 =================
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="tel:"][data-cid]');if(!a)return;
  const c=all.find(x=>x.id===a.dataset.cid);if(!c)return;pendingCall={id:c.id,at:Date.now(),left:false};
  setTimeout(()=>{if(pendingCall&&!pendingCall.left&&!document.hidden)openResult()},2500)},true);
document.addEventListener('visibilitychange',()=>{if(!pendingCall)return;if(document.hidden)pendingCall.left=true;else if(pendingCall.left)setTimeout(openResult,400)});
function nextSlot(){const d=new Date(Date.now()+2*3600e3);let h=d.getHours(),m=d.getMinutes();
  if(m>30){h++;m=0}else if(m>0)m=30;
  if(ymd(d)!==today()||h>=21)return{date:addDays(1),time:'10:00'};
  if(h<9)return{date:today(),time:'10:00'};
  return{date:today(),time:pad(h)+':'+pad(m)}}
function openResult(cid){
  const c=all.find(x=>x.id===(cid||pendingCall?.id));pendingCall=null;if(!c)return;
  if($('dlg').open||$('res').open)return;
  resC=c;resR='';missMode='2h';doneDays=3;resHeat=c.heat||'';
  $('resT').textContent='📞 '+c.name+' 님 통화 어땠어요?';
  for(const b of $('resBtns').children)b.setAttribute('aria-pressed','false');
  for(const id of ['rMiss','rDone','rVisit'])$(id).hidden=true;
  $('rMemo').value='';$('rErr').textContent='';$('rDate').value=c.nextAt||'';fillTimes($('rTime'),c.nextTime||'');
  for(const b of $('rDoneQ').children)b.setAttribute('aria-pressed',b.dataset.d==='3');
  for(const b of $('rMissQ').children)b.setAttribute('aria-pressed',b.dataset.m==='2h');
  for(const b of $('rHeat').children)b.setAttribute('aria-pressed',b.dataset.h===resHeat);
  $('rMissTxt').textContent='부재중 '+((c.callMiss||0)+1)+'회째예요';
  show('res');
}
$('resBtns').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;resR=b.dataset.r;
  for(const x of $('resBtns').children)x.setAttribute('aria-pressed',x===b);
  $('rMiss').hidden=resR!=='miss';$('rDone').hidden=resR!=='done';$('rVisit').hidden=resR!=='visit';$('rErr').textContent=''});
const pressOne=(box,attr,cb)=>$(box).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;for(const x of $(box).children)x.setAttribute('aria-pressed',x===b);cb(b.dataset[attr])});
pressOne('rMissQ','m',v=>missMode=v);pressOne('rDoneQ','d',v=>doneDays=+v);pressOne('rHeat','h',v=>resHeat=v);
$('resX').addEventListener('click',()=>close('res'));$('resLater').addEventListener('click',()=>close('res'));
$('resForm').addEventListener('submit',async e=>{e.preventDefault();const c=resC;if(!c)return;
  if(!resR){$('rErr').textContent='통화 결과를 하나 골라 주세요.';return}
  if(resR==='visit'&&!$('rDate').value){$('rErr').textContent='방문 날짜를 골라 주세요.';return}
  const memo=$('rMemo').value.trim(),now=new Date().toISOString();
  const row={updated_at:now,call_alerts:0,call_notified_at:null};let kind='call',body='';
  if(resR==='miss'){const n=(c.callMiss||0)+1;row.call_miss=n;kind='miss';body='부재중 '+n+'회'+(memo?' · '+memo:'');
    if(missMode==='no'){row.call_date=null;row.call_time=''}else{const sl=missMode==='tm'?{date:addDays(1),time:'10:00'}:nextSlot();row.call_date=sl.date;row.call_time=sl.time}
    row.last_memo=body}
  else{row.call_miss=0;if(c.todo&&!/배정해 주세요/.test(c.todo)){row.todo='';row.todo_at=null;row.todo_done_at=now;if(!c.todoSeenAt)row.todo_seen_at=now}}
  if(resR==='done'){body=memo||'통화 완료';row.last_memo=body;if(resHeat)row.heat=resHeat;
    if(doneDays<0){row.call_date=null;row.call_time=''}else{row.call_date=addDays(doneDays);row.call_time=''}}
  if(resR==='visit'){kind='vplan';row.stage='방문예약';row.visit_date=$('rDate').value;row.visit_time=$('rTime').value||'';row.call_date=null;row.call_time='';
    body='방문예약 '+fmtDate(row.visit_date)+(row.visit_time?' '+row.visit_time:'')+(memo?' · '+memo:'');row.last_memo=body}
  if(resR==='drop'){kind='drop';row.heat='D';row.call_date=null;row.call_time='';row.stage='관심고객';row.visit_date=null;row.visit_time='';body='관심없음'+(memo?' · '+memo:'');row.last_memo=body}
  $('resSave').disabled=true;
  try{const {error}=await sb.from('customers').update(row).eq('id',c.id);if(error)throw error;
    await sb.from('notes').insert({customer_id:c.id,kind,body});
    close('res');toast(RESL[kind]+' 저장했어요'+(row.call_date?' · 다음 콜 '+fmtDate(row.call_date)+(row.call_time?' '+row.call_time:''):''));
    if(resR==='visit'||resR==='drop')sb.functions.invoke('naver-cal',{body:{action:'upsert',customer_id:c.id}}).then(()=>loadAll());
    loadAll();
  }catch(err){$('rErr').textContent=/call_miss/.test(err?.message||'')?'설정 SQL(07)을 먼저 실행해 주세요.':'저장하지 못했어요. ('+(err?.message||'')+')'}
  finally{$('resSave').disabled=false}
});

// ================= 문자 보내기 =================
const SMS=[
  ['예약 안내',c=>{const st=c.site||'저희 현장';return (/이름 미상/.test(c.name||'')?'고객':c.name)+'님 안녕하세요,\n'+st+' 담당자 '+myName()+'입니다.\n\n'+st+josa(st,'은','는')+' 원활한 관람을 위해\n사전예약제로 모델하우스를 운영 중입니다.\n원하시는 날짜와 시간을 말씀해 주시면\n예약 도와드리겠습니다. 감사합니다.'+((BOOK_BASE&&c.site)||c.bookToken?'\n\n▼ 아래 링크에서 바로 예약하실 수 있어요\n'+bookUrl(c):'')}],
  ['예약 확인',c=>{const st=c.site||'(현장명)',ad=($('smsAddr').value||'').trim()||'(모델하우스 주소)',ph=($('smsMyPh').value||'').trim()||'010-0000-0000';
    return '['+st+'] 방문예약 확정 안내\n\n'+c.name+' 고객님, 안녕하세요.\n'+st+'에 방문예약해 주셔서 진심으로 감사드립니다.\n\n▶ 예약일시: '+(c.nextAt?krDate(c.nextAt)+(c.nextTime?' '+krTime(c.nextTime):''):'(날짜·시간)')+'\n▶ 장소: '+ad+'\n▶ 문의: '+myName()+' '+ph+'\n\n일정 변경이 필요하시거나 당일 방문이 어려우신 경우 편하게 연락 주시면,\n원하시는 시간으로 변경 또는 취소 도와드리겠습니다.\n\n감사합니다.'}],
  ['부재중',c=>c.name+'님 안녕하세요, '+(c.site||'분양')+' 담당 '+myName()+'입니다.\n문의 주셔서 연락드렸는데 통화가 어려우셔서 문자 남깁니다. 편하실 때 연락 부탁드립니다.'],
  ['조건 안내',c=>c.name+'님 안녕하세요, '+(c.site||'분양')+' 담당 '+myName()+'입니다.\n현재 분양 조건이 좋은 세대가 남아 있어 안내드려요. 통화 가능하신 시간 알려 주시면 자세히 설명드리겠습니다.'],
];
const krDate=s=>{const [y,m,d]=s.split('-').map(Number);return m+'월 '+d+'일('+'일월화수목금토'[new Date(y,m-1,d).getDay()]+')'};
const krTime=t=>{const [h,m]=t.split(':').map(Number);return(h<12?'오전 ':'오후 ')+((h%12)||12)+'시'+(m?' '+m+'분':'')};
let siteInfo={},siteRows={},sdF='',sdSite='',sdG='일반',sdEdit='';
// 현장명 띄어쓰기·순서가 조금 달라도(소요한남 / 소요 한남) 같은 현장으로 봄
const siteRow=s=>{if(!s)return null;if(siteRows[s])return siteRows[s];const k=norm(s);for(const n in siteRows)if(norm(n)===k)return siteRows[n];for(const n in siteRows)if(norm(n).length>=4&&k.length>=4&&(siteMatch(n,s)||siteMatch(s,n)))return siteRows[n];return null};
const isSide=s=>{const r=siteRow(s);return !!(r&&r.kind==='side')};
const BOOK_BASE='https://vip갤러리예약.com/';// 도메인 연결 후 'https://vip갤러리예약.com/' → 현장 링크 (예: https://vip갤러리예약.com/파크로쉬서울원)
const bookUrl=c=>BOOK_BASE&&c.site?BOOK_BASE+c.site.replace(/\s+/g,''):location.origin+location.pathname.replace(/[^/]*$/,'')+'book.html?t='+c.bookToken;
const josa=(w,a,b)=>{const ch=String(w||'').trim().slice(-1),code=ch.charCodeAt(0);if(code>=0xAC00&&code<=0xD7A3)return (code-0xAC00)%28?a:b;return /[0-9]$/.test(ch)?('013678'.includes(ch)?a:b):b};
const myName=()=>(meP?.name||'').trim()||'담당자';
function smsLink(phone,body){const ios=/iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent);return 'sms:'+phone.replace(/[^0-9+]/g,'')+(ios?'&':'?')+'body='+encodeURIComponent(body)}
function openSms(c){smsC=c;$('smsT').textContent='💬 '+c.name+' 님께 문자';
  $('smsAddr').value=siteInfo[c.site||'']||'';$('smsMyPh').value=meP?.phone||'';$('smsExtra').hidden=true;$('smsSiteL').textContent=c.site?'('+c.site+')':'';
  $('smsQ').innerHTML=SMS.map((t,i)=>'<button type="button" data-i="'+i+'" aria-pressed="'+(i===0)+'">'+t[0]+'</button>').join('');
  $('smsTxt').value=SMS[0][1](c);syncSms();show('sms')}
function syncSms(){if(smsC)$('smsGo').href=smsLink(smsC.phone,$('smsTxt').value)}
$('smsQ').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!smsC)return;for(const x of $('smsQ').children)x.setAttribute('aria-pressed',x===b);$('smsExtra').hidden=SMS[+b.dataset.i][0]!=='예약 확인';$('smsTxt').value=SMS[+b.dataset.i][1](smsC);syncSms()});
for(const id of ['smsAddr','smsMyPh'])$(id).addEventListener('input',()=>{if(id==='smsMyPh'){const v=fmtPhone($('smsMyPh').value);if(v!==$('smsMyPh').value)$('smsMyPh').value=v}const i=+($('smsQ').querySelector('[aria-pressed=true]')?.dataset.i||0);if(smsC&&SMS[i][0]==='예약 확인'){$('smsTxt').value=SMS[i][1](smsC);syncSms()}});
$('smsTxt').addEventListener('input',syncSms);
$('smsX').addEventListener('click',()=>close('sms'));
$('smsGo').addEventListener('click',()=>{const c=smsC;
  if(c&&!$('smsExtra').hidden){const ad=$('smsAddr').value.trim(),ph=$('smsMyPh').value.trim();
    if(c.site&&ad&&ad!==(siteInfo[c.site]||'')){siteInfo[c.site]=ad;sb.from('site_info').upsert({site:c.site,mh_addr:ad,updated_at:new Date().toISOString()}).then(()=>{})}
    if(ph&&meP&&ph!==(meP.phone||'')){meP.phone=ph;sb.from('profiles').update({phone:ph}).eq('id',uid).then(()=>{})}}
  if(c){const kind=$('smsQ').querySelector('[aria-pressed=true]')?.textContent||'문자';sb.from('notes').insert({customer_id:c.id,kind:'memo',body:'💬 문자 보냄 ('+kind+')'}).then(()=>loadAll())}setTimeout(()=>close('sms'),300)});

// ================= 붙여넣기로 채우기 =================
function parsePaste(t){
  const out={};let rest=String(t||'').replace(/\r/g,' ');
  const pm=/01\d[\s.\-]?\d{3,4}[\s.\-]?\d{4}/.exec(rest);if(pm){out.phone=fmtPhone(pm[0]);rest=rest.replace(pm[0],' ')}
  const wm=/(\d{1,2})\s*월\s*(\d{1,2})\s*일(?:\s*(오전|오후)?\s*(\d{1,2})\s*시(?:\s*(\d{1,2})\s*분|\s*반)?)?/.exec(rest);
  if(wm){const now=new Date();let y=now.getFullYear();if(+wm[1]<now.getMonth()+1-2)y++;out.date=y+'-'+pad(+wm[1])+'-'+pad(+wm[2]);
    if(wm[4]){let h=+wm[4];if(wm[3]==='오후'&&h<12)h+=12;if(!wm[3]&&h>=1&&h<=7)h+=12;out.time=pad(h)+':'+(/반/.test(wm[0])?'30':pad(wm[5]?+wm[5]:0))}rest=rest.replace(wm[0],' ')}
  const bm=/(?:^|[^\d])((?:19|20)?\d{6})(?!\d)/.exec(rest);if(bm){out.birth=bm[1].slice(-6);rest=rest.replace(bm[1],' ')}
  const nt=norm(rest);let best=null;
  for(const x of SITES){const toks=x.n.split(/\s+/).filter(w=>w.length>=2);const full=norm(x.n);
    let sc=nt.includes(full)?100:0;for(const w of toks){if(w.length>=3&&nt.includes(norm(w)))sc+=w.length}
    if(sc>=3&&(!best||sc>best.sc))best={sc,x}}
  if(best){out.site=best.x.n;out.grade=best.x.g;for(const w of best.x.n.split(/\s+/))rest=rest.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'),' ')}
  const toks=rest.trim().split(/\s+/);
  let am=/[가-힣]{1,5}(?:시|구|군)(?:\s[가-힣]{1,5}(?:구|군))?(?:\s[가-힣0-9]{1,6}(?:동|읍|면|가))?(?![가-힣])/.exec(rest);
  if(!am){const w=toks.slice(1).find(x=>/^[가-힣]{2,6}(?:동|읍|면)$/.test(x));if(w)am=[w]}
  if(am){out.addr=am[0].trim();rest=rest.replace(am[0],' ')}
  const lm=/이름\s*[:：]?\s*([가-힣]{2,4})/.exec(t||'');
  const STOP=/^(방문|예약|관심|문의|고객|평형|타입|상담|전화|통화|신청|희망|이름|연락처|거주|지역|하이엔드|일반|모델하우스|견본주택|오전|오후|내일|오늘)$/;
  const kw=rest.replace(/이름\s*[:：]?/g,' ').match(/[가-힣]+/g)||[];
  const nm=lm?lm[1]:kw.find((w,i)=>w.length>=2&&w.length<=4&&!STOP.test(w)&&(i===0||!/(시|구|동|군|읍|면)$/.test(w)));
  if(nm){out.name=nm;rest=rest.replace(nm,' ')}
  out.memo=rest.replace(/(이름|연락처|전화번호|거주지?|생년월일)\s*[:：]/g,' ').replace(/[\/,|·]+/g,' ').replace(/\s+/g,' ').trim();
  return out;
}
$('pasteGo').addEventListener('click',()=>{const r=parsePaste($('pasteTxt').value),got=[];
  if(r.name){$('fName').value=r.name;got.push('이름')}
  if(r.phone){$('fPhone').value=r.phone;syncCall();got.push('연락처')}
  if(r.birth){$('fBirth').value=r.birth;got.push('생년월일')}
  if(r.addr){$('fAddr').value=r.addr;got.push('거주지')}
  if(r.site){$('fSite').value=r.site;setGrade(r.grade);got.push('현장')}
  {const m=/(?:^|[\s,\/])(\d{2,3}\s?[A-Za-z]{1,2}|\d{2,3}\s?(?:타입|㎡)|펜트하우스)(?=$|[\s,\/])/.exec($('pasteTxt').value);if(m&&!$('fUnit').value){$('fUnit').value=m[1].replace(/\s/g,'');got.push('관심 타입')}}
  if(r.date){setType('방문예약');$('fDate').value=r.date;if(r.time)setTimeOpt(r.time);got.push('방문일')}
  if(r.memo){$('fMemo').value=r.memo;got.push('메모')}
  $('pasteMsg').textContent=got.length?'✓ '+got.join(' · ')+' 채웠어요. 확인하고 저장하세요.':'알아볼 수 있는 내용이 없어요. 이름·번호를 같이 붙여넣어 주세요.';
  if(got.length)$('pasteBox').open=false});

// 배정받은 콜: 담당자가 고객 정보를 열기만 해도 자동 확인 처리
const reqBusy=new Set();
const isMyReq=c=>!!(c&&c.todo&&c.ownerId===uid&&!/배정해 주세요/.test(c.todo));
function autoReq(c){if(isMyReq(c)&&!reqBusy.has(c.id))reqDone(c)}
async function reqDone(c){if(reqBusy.has(c.id))return;reqBusy.add(c.id);setTimeout(()=>reqBusy.delete(c.id),10e3);const t=new Date().toISOString();
  const {error}=await sb.from('customers').update({todo:'',todo_at:null,todo_done_at:t,todo_seen_at:c.todoSeenAt||t,updated_at:t}).eq('id',c.id);
  if(error){toast('처리하지 못했어요');return}
  await sb.from('notes').insert({customer_id:c.id,kind:'memo',body:'✅ 신규 콜 확인 ('+(c.todo||'')+')'});toast('확인했어요');loadAll()}
// ================= 고객 보기 (읽기 전용) =================
let vC=null;
// 간편보기: 기본정보 + 코멘트만 (고객 이름 누르면)
let qC=null;
// 방문 여부 선택창 (B안): 방문 완료 / 일정 변경 / 안 오심 / 방문 취소
let vrC=null;
function openVR(c){vrC=c;$('vrT').textContent=c.name+' 님 방문 여부';
  const w=c.nextAt?fmtDate(c.nextAt)+(c.nextTime?' '+c.nextTime:''):'';
  $('vrBody').innerHTML=(w?'<p class="vrW">🏠 예약 '+esc(w)+(c.site?' · '+esc(c.site):'')+'</p>':'')+
    '<button type="button" class="vrO" data-r="done">✅ 방문 완료<small>상담 내용 적기 ›</small></button>'+
    '<button type="button" class="vrO" data-r="move">🔁 일정 변경<small>새 날짜·시간 ›</small></button>'+
    '<button type="button" class="vrO" data-r="noshow">📞 안 오심 (노쇼)<small>다시 콜 잡기 ›</small></button>'+
    '<button type="button" class="vrO cx" data-r="cancel">✕ 방문 취소<small>미정으로</small></button>';
  show('vr')}
// 방문 취소·미정 때 네이버 캘린더 정리 결과를 알려 줌
async function calClear(c){try{const {data,error}=await sb.functions.invoke('naver-cal',{body:{action:'upsert',customer_id:c.id}});
  if(error)toast('📅 네이버 캘린더 정리 실패 — 잠시 뒤 다시 해 주세요');else if(data&&data.removed>0)toast('📅 네이버 캘린더 일정도 지웠어요')}catch(_){}}
async function vrClear(c,body){const t=new Date().toISOString();
  const {error}=await sb.from('customers').update({stage:'관심고객',visit_date:null,visit_time:'',updated_at:t}).eq('id',c.id);
  if(error){toast('저장하지 못했어요');return false}
  await sb.from('notes').insert({customer_id:c.id,kind:'memo',body});
  calClear(c);
  c.stage='관심고객';c.nextAt='';c.nextTime='';return true}
$('vrX').addEventListener('click',()=>close('vr'));
$('vrBody').addEventListener('click',async e=>{const b=e.target.closest('[data-r]');if(!b||!vrC)return;const c=vrC,r=b.dataset.r;
  const w=c.nextAt?fmtDate(c.nextAt)+(c.nextTime?' '+c.nextTime:''):'';
  if(r==='done'){close('vr');open(c,'visited')}
  else if(r==='move'){close('vr');openCS(c,'visit')}
  else if(r==='noshow'){b.disabled=true;if(await vrClear(c,'📞 방문 안 오심 (노쇼)'+(w?' · '+w+' 예약':''))){close('vr');toast('안 오심으로 남겼어요. 다시 콜 날짜를 잡아 주세요');loadAll();openCS(c,'call')}b.disabled=false}
  else if(r==='cancel'){if(!confirm(c.name+' 님 방문 예약을 취소할까요?'))return;b.disabled=true;if(await vrClear(c,'✕ 방문 취소'+(w?' ('+w+' 예약)':''))){close('vr');toast('방문 예약을 취소했어요');loadAll()}b.disabled=false}});
// 고객 카드에서 바로 코멘트 추가 (펼침)
async function saveComment(c,t){const own=canEdit(c);
  const {error}=await sb.from('notes').insert({customer_id:c.id,kind:own?'call':'memo',body:t});if(error)throw error;
  if(own){const up={last_memo:t,updated_at:new Date().toISOString()};
    if(c.todo&&!/배정해 주세요/.test(c.todo)&&c.ownerId===uid){up.todo='';up.todo_at=null;up.todo_done_at=new Date().toISOString();if(!c.todoSeenAt)up.todo_seen_at=up.todo_done_at}
    await sb.from('customers').update(up).eq('id',c.id);c.memo=t;c.updatedAt=up.updated_at;if('todo' in up)c.todo=''}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a="cadd"],[data-cn]');if(!b)return;const art=b.closest('article[data-id]');const c=art&&all.find(x=>x.id===art.dataset.id);if(!c)return;e.preventDefault();e.stopPropagation();
  const box=art.querySelector('.cNew');
  if(b.dataset.a==='cadd'){if(box){box.remove();if(renderHeld)render();return}
    b.closest('.lastc').insertAdjacentHTML('afterend','<div class="cNew"><div class="cNewH"><b>코멘트 추가</b><span><button type="button" data-cn="x">취소</button><button type="button" class="s" data-cn="s">저장</button></span></div><textarea rows="3" placeholder="상담 내용을 적어 주세요"></textarea></div>');
    const nb=art.querySelector('.cNew');nb.scrollIntoView({block:'nearest',behavior:'smooth'});setTimeout(()=>nb.querySelector('textarea').focus(),60);return}
  if(b.dataset.cn==='x'){box&&box.remove();if(renderHeld)render();return}
  if(b.dataset.cn==='s'){const ta=box.querySelector('textarea'),t=ta.value.trim();if(!t){ta.focus();return}if(b.disabled)return;b.disabled=true;
    try{await saveComment(c,t);box.remove();toast('✓ 코멘트를 남겼어요');loadAll()}catch(_){toast('저장하지 못했어요. 다시 해 주세요.');b.disabled=false}}},true);
const vrOpen=new Set();
function vrPanel(c){if(!vrOpen.has(c.id))return'';return '<div class="vrP">'+
  '<button type="button" data-vr="done">✅ 방문 완료</button><button type="button" data-vr="move">🔁 일정 변경</button>'+
  '<button type="button" data-vr="noshow">📞 안 오심</button><button type="button" class="cx" data-vr="cancel">✕ 방문 취소</button></div>'}
async function vrDo(c,r,b){const w=c.nextAt?fmtDate(c.nextAt)+(c.nextTime?' '+c.nextTime:''):'';
  if(r==='done'){vrOpen.delete(c.id);open(c,'visited')}
  else if(r==='move'){vrOpen.delete(c.id);openCS(c,'visit')}
  else if(r==='noshow'){b.disabled=true;if(await vrClear(c,'📞 방문 안 오심 (노쇼)'+(w?' · '+w+' 예약':''))){vrOpen.delete(c.id);toast('안 오심으로 남겼어요. 다시 콜 날짜를 잡아 주세요');loadAll();openCS(c,'call')}b.disabled=false}
  else if(r==='cancel'){if(!confirm(c.name+' 님 방문 예약을 취소할까요?'))return;b.disabled=true;if(await vrClear(c,'✕ 방문 취소'+(w?' ('+w+' 예약)':''))){vrOpen.delete(c.id);toast('방문 예약을 취소했어요');loadAll()}b.disabled=false}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a="vres"],[data-vr]');if(!b)return;const r=b.closest('[data-id]');const c=r&&all.find(x=>x.id===r.dataset.id);if(!c)return;e.preventDefault();e.stopPropagation();
  if(b.dataset.vr){vrDo(c,b.dataset.vr,b);return}
  const art=b.closest('article');const ex=art&&art.querySelector('.vrP');
  const ar=b.querySelector('.vrA');if(ex){ex.remove();vrOpen.delete(c.id);b.classList.remove('open');if(ar)ar.textContent='▾'}else{vrOpen.add(c.id);b.classList.add('open');if(ar)ar.textContent='▴';art.insertAdjacentHTML('beforeend',vrPanel(c));const p=art.querySelector('.vrP');if(p)setTimeout(()=>p.scrollIntoView({block:'nearest',behavior:'smooth'}),30)}},true);
async function openQuick(c){qC=c;const ph=(c.phone||'').replace(/[^0-9+]/g,'');
  $('qT').innerHTML='<span class="vtn">'+esc(c.name)+' 님</span>'+(c.site?'<span class="siteN">'+esc(c.site)+'</span>':'');
  const rows=[['연락처',ph?'<a href="tel:'+esc(ph)+'" data-cid="'+esc(c.id)+'">'+esc(c.phone)+'</a>':''],['현장',esc(c.site||'')],['생년월일',esc(c.birth||'')],['거주지',esc(c.addr||'')],['담당',esc(nameOf(c.ownerId))],['감도',HEAT[c.heat]?esc(c.heat+' '+HEAT[c.heat]):''],['특이사항',esc(hpNote(c))]].filter(r=>r[1]);
  $('qBody').innerHTML='<dl class="qInfo">'+rows.map(r=>'<dt>'+r[0]+'</dt><dd>'+r[1]+'</dd>').join('')+'</dl><h3 class="qH">코멘트</h3><div id="qLogs"><div class="muted">불러오는 중…</div></div>';
  $('qFoot').innerHTML='<button type="button" id="qClose">나가기</button><button type="button" id="qMore">자세히</button><button type="button" class="pri" id="qAdd">💬 코멘트</button>';
  show('qv');
  const {data}=await sb.from('notes').select('*').eq('customer_id',c.id).order('created_at',{ascending:false}).limit(100);
  if(qC!==c)return;const dv=(data||[]).filter(n=>!isSysNote(n));
  $('qLogs').innerHTML=dv.length?dv.map(n=>noteHtml(n,true,c)).join(''):(c.memo&&!isSysText(c.memo)?'<div class="log">'+esc(c.memo)+'</div>':'<div class="muted">아직 코멘트가 없어요.</div>')}
$('qX').addEventListener('click',()=>close('qv'));
$('qv').addEventListener('click',e=>{const t=e.target;if(!qC)return;
  if(t.closest('#qClose'))close('qv');
  else if(t.closest('#qMore')){close('qv');openView(qC)}
  else if(t.closest('#qAdd')){close('qv');canEdit(qC)?open(qC,'call'):openCmt(qC)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-a="sidego"]');if(!b)return;const r=b.closest('[data-id]');const c=r&&all.find(x=>x.id===r.dataset.id);if(!c)return;e.preventDefault();e.stopPropagation();sideSend(c)},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-a="quick"]');if(!b)return;const r=b.closest('[data-id]');const c=r&&all.find(x=>x.id===r.dataset.id);if(!c)return;e.preventDefault();e.stopPropagation();openView(c)},true);
// 관심 타입: 직접 적은 값, 없으면 홈페이지 신청서의 관심평형
function hpSrc(c){return [...allNotes.filter(n=>n.customer_id===c.id).map(n=>n.body),c.memo||''].find(t=>/^\s*\[홈페이지/.test(String(t||'')))||''}
function unitOf(c){if(!c)return'';if(c.interest)return c.interest;const m=/·\s*관심평형\s+([^·]+)/.exec(hpSrc(c));const v=m?m[1].trim():'';return v&&v!=='-'?v:''}
// 홈페이지 신청 때 남긴 관심평형·방문목적·문의사항 → 특이사항 한 줄
function hpNote(c){const src=[...allNotes.filter(n=>n.customer_id===c.id).map(n=>n.body),c.memo||''].find(t=>/^\s*\[홈페이지/.test(String(t||'')));if(!src)return'';
  const out=[];for(const seg of String(src).split(' · ').slice(1)){const m=/^(관심평형|목적|문의)\s+([\s\S]+)$/.exec(seg.trim());if(!m)continue;const v=m[2].trim();if(!v||v==='-')continue;
    if(m[1]==='관심평형')continue;out.push(m[1]==='목적'?'방문목적 '+v:'문의 "'+v+'"')}
  return out.join(' · ')}
// 보기 화면: 이름·연락처·생년월일·거주지를 그 자리에서 입력/수정 (A안)
const VED={name:['이름','이름'],phone:['연락처','010-0000-0000'],birth:['생년월일','6자리 (예: 750315)'],addr:['거주지','예: 중랑구 상봉동']};
function vedHtml(f,v){return '<dd class="ved" data-f="'+f+'">'+(v?esc(v):'<span class="vedE">+ '+VED[f][0]+' 입력</span>')+'</dd>'}
function vedOpen(dd){if(dd.querySelector('input'))return;const f=dd.dataset.f,v=vC[f]||'';
  dd.innerHTML='<div class="vedI"><input type="'+(f==='phone'||f==='birth'?'tel':'text')+'" value="'+esc(v)+'" placeholder="'+esc(VED[f][1])+'"'+(f==='birth'?' maxlength="8"':'')+'><button type="button" class="vedS">저장</button></div>';
  const i=dd.querySelector('input');i.focus();const L=i.value.length;try{i.setSelectionRange(L,L)}catch(_){}
  if(f==='phone')i.addEventListener('input',()=>{const x=fmtPhone(i.value);if(x!==i.value)i.value=x});
  i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();vedSave(dd)}else if(e.key==='Escape'){dd.outerHTML=vedHtml(f,vC[f]||'')}});
  i.addEventListener('blur',()=>setTimeout(()=>{if(dd.isConnected&&dd.querySelector('input'))vedSave(dd)},150))}
async function vedSave(dd){const i=dd.querySelector('input');if(!i||dd.dataset.busy)return;const f=dd.dataset.f,c=vC;let v=i.value.trim();
  if(f==='phone')v=fmtPhone(v);if(f==='birth')v=fmtBirth(v);
  if(f==='name'&&!v){i.focus();return}
  if(v===(c[f]||'')){dd.outerHTML=vedHtml(f,v);return}
  dd.dataset.busy='1';const {error}=await sb.from('customers').update({[f]:v,updated_at:new Date().toISOString()}).eq('id',c.id);delete dd.dataset.busy;
  if(error){toast('저장하지 못했어요. 다시 해 주세요.');return}
  c[f]=v;const o=all.find(x=>x.id===c.id);if(o)o[f]=v;if(f==='name'){const t=$('vT').querySelector('.vtn');if(t)t.textContent=v+' 님'}
  if(dd.isConnected)dd.outerHTML=vedHtml(f,v);toast('✓ 저장했어요');render()}
function vSiteHtml(c,ed){return ed?'<span class="siteN vSiteE" id="vSiteE" title="눌러서 현장 바꾸기">'+(c.site?esc(c.site):'+ 현장 입력')+' ✎</span>':(c.site?'<span class="siteN">'+esc(c.site)+'</span>':'')}
function vSiteOpen(){const el=$('vSiteE');if(!el||el.querySelector('input'))return;
  el.outerHTML='<span class="vSiteI" id="vSiteI"><input list="vSiteL" value="'+esc(vC.site||'')+'" placeholder="현장명"><datalist id="vSiteL">'+SITES.map(x=>'<option value="'+esc(x.n)+'">').join('')+'</datalist><button type="button" class="vedS" id="vSiteS">저장</button></span>';
  const i=$('vSiteI').querySelector('input');i.focus();
  i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();vSiteSave()}else if(e.key==='Escape')vSiteDone(vC)})}
function vSiteDone(c){const w=$('vSiteI');if(w)w.outerHTML=vSiteHtml(c,true);}
async function vSiteSave(){const w=$('vSiteI');if(!w||w.dataset.busy)return;const c=vC;let v=w.querySelector('input').value.trim();
  const hit=SITES.find(x=>norm(x.n)===norm(v))||(v?SITES.find(x=>siteMatch(x.n,v)):null);if(hit)v=hit.n;
  if(v===(c.site||'')){vSiteDone(c);return}
  const grade=gradeOf(v)||c.grade||'';w.dataset.busy='1';
  const {error}=await sb.from('customers').update({site:v,grade,updated_at:new Date().toISOString()}).eq('id',c.id);delete w.dataset.busy;
  if(error){toast('저장하지 못했어요. 다시 해 주세요.');return}
  c.site=v;c.grade=grade;const o=all.find(x=>x.id===c.id);if(o){o.site=v;o.grade=grade}
  vSiteDone(c);toast('✓ 현장을 바꿨어요');render()}
async function vLoadLogs(c){const {data}=await sb.from('notes').select('*').eq('customer_id',c.id).order('created_at',{ascending:false}).limit(100);
  if(vC!==c||!$('vLogs'))return;const dv=(data||[]).filter(n=>!isSysNote(n));
  $('vLogs').innerHTML=dv.length?dv.map(n=>noteHtml(n,true,c)).join(''):(c.memo&&!isSysText(c.memo)?'<div class="log">'+esc(c.memo)+'</div>':'<div class="muted">아직 기록이 없어요.</div>')}
function vNewShow(on){$('vNew').hidden=!on;$('vAddT').hidden=on;$('vNewX').hidden=!on;$('vNewS').hidden=!on;if(on)setTimeout(()=>{$('vNewT').focus();const h=document.querySelector('#vBody .vhRow');if(h)h.scrollIntoView({block:'start',behavior:'smooth'})},80)}
async function vNewSave(){const c=vC,ta=$('vNewT'),b=$('vNewS');const t=(ta.value||'').trim();if(!t){ta.focus();return}if(b.disabled)return;b.disabled=true;
  try{const own=canEdit(c);
    const {error}=await sb.from('notes').insert({customer_id:c.id,kind:own?'call':'memo',body:t});if(error)throw error;
    if(own){const up={last_memo:t,updated_at:new Date().toISOString()};
      if(c.todo&&!/배정해 주세요/.test(c.todo)&&c.ownerId===uid){up.todo='';up.todo_at=null;up.todo_done_at=new Date().toISOString();if(!c.todoSeenAt)up.todo_seen_at=up.todo_done_at}
      await sb.from('customers').update(up).eq('id',c.id);c.memo=t;c.updatedAt=up.updated_at;if('todo' in up)c.todo=''}
    ta.value='';vNewShow(false);toast('✓ 기록했어요');await vLoadLogs(c);loadAll()
  }catch(e){toast('저장하지 못했어요. 다시 해 주세요.')}finally{b.disabled=false}}
async function openView(c){vC=c;autoReq(c);const canEd=canEdit(c),ph=(c.phone||'').replace(/[^0-9+]/g,'');
  $('vT').innerHTML='<span class="vtn">'+esc(c.name)+' 님</span>'+vSiteHtml(c,canEd);
  const rows=[['성명',c.name,'name'],['연락처',c.phone,'phone'],['생년월일',c.birth,'birth'],['거주지',c.addr,'addr'],['문의유형',inqLabel(c)+(c.stage==='방문예약'&&c.nextAt?' · '+fmtDate(c.nextAt)+(c.nextTime?' '+c.nextTime:''):'')+(unitOf(c)?' · 관심 타입 '+unitOf(c):'')],['특이사항',hpNote(c)],
['담당자',nameOf(c.ownerId)],...(isSide(c.site)?[['사이드 담당',[siteRow(c.site).side_name,siteRow(c.site).side_phone].filter(Boolean).join(' ')||'(미입력)'],['사이드 상태',c.sideStatus||'미전달']]:[]),['수수료',(siteRow(c.site)||{}).side_fee||''],['등록일',c.createdAt?hm(c.createdAt):'']].filter(r=>r[1]||(r[2]&&canEd));
  const rq=c.todo&&!/배정해 주세요/.test(c.todo)?c.todo:(c.todoLast&&c.todoDoneAt&&Date.now()-new Date(c.todoDoneAt).getTime()<7*864e5?c.todoLast:'');
  $('vBody').innerHTML='<div style="height:12px"></div>'+'<dl class="vinfo">'+rows.map(r=>'<dt>'+r[0]+'</dt>'+(r[2]&&canEd?vedHtml(r[2],r[1]):'<dd>'+esc(r[1])+'</dd>')).join('')+'</dl>'+
    (ph?'<div class="vq"><a class="call" href="tel:'+esc(ph)+'"'+(canEd?' data-cid="'+esc(c.id)+'"':'')+'>📞 전화하기</a>'+(canEd?'<button type="button" id="vSms">💬 문자보내기</button>':'')+'</div>':'')+(false&&rq?'<div class="vReq"><div class="vReqH">📞 신규 콜 '+inqType({...c,todo:rq})+'</div><div class="vReqB">'+esc(String(rq).replace(/^\[[^\]]+\]\s*/,''))+'</div>'+(c.todoAt?'<div class="vReqT">'+esc(hm(c.todoAt))+' · '+esc(nameOf(Object.keys(staff).find(id=>staff[id].role==='owner')||''))+'</div>':'')+'</div>':'')+
    (/배정해 주세요/.test(c.todo||'')?'<div class="todoB">📥 홈페이지 신청 · 담당자를 배정해 주세요</div>':'')+
    (isSide(c.site)&&canEd?'<h3 class="vh">사이드 상태</h3><div class="seg vSdSt">'+SDST.map(s=>'<button type="button" data-vst="'+s+'" aria-pressed="'+(c.sideStatus===s)+'">'+s+'</button>').join('')+'</div>':'')+
    '<h3 class="vh vhRow">상담 기록'+'<span class="vAddW"><button type="button" class="vAdd" id="vAddT">+ 코멘트 추가</button><button type="button" class="vAddX" id="vNewX" hidden>취소</button><button type="button" class="vAddS" id="vNewS" hidden>저장</button></span></h3><div class="vNew" id="vNew" hidden><textarea id="vNewT" rows="3" placeholder="상담 내용을 적어 주세요. 저장하면 지금 시각으로 기록돼요."></textarea></div><div id="vLogs"><div class="muted">불러오는 중…</div></div>'+
    '<div class="fh">고객 감도</div><div class="seg vHeat" id="vHeat">'+['A','B','C','D'].map(h=>'<button type="button" data-vh="'+h+'" data-h="'+h+'" aria-pressed="'+(c.heat===h)+'"'+(canEd?'':' disabled')+'>'+h+' '+HEAT[h]+'</button>').join('')+'</div>'+
    '<div class="fh">방문 여부'+(c.visitedAt?' <small>'+esc(hm(c.visitedAt))+' 방문</small>':c.stage==='방문예약'&&c.nextAt?' <small>'+esc(fmtDate(c.nextAt))+(c.nextTime?' '+esc(c.nextTime):'')+' 예약</small>':'')+'</div><div class="seg vVis" id="vVis">'+[['0','미정',visSt(c)==='미정'],['r','예약함',visSt(c)==='예약'],['1','방문완료',visSt(c)==='방문완료']].map(([k,l,on])=>'<button type="button" data-vv="'+k+'" aria-pressed="'+on+'"'+(canEd?'':' disabled')+'>'+l+'</button>').join('')+'</div>'+
    ((c.visitedAt||c.deal)?'<div class="fh">계약 단계'+(c.dealAt?' <small>'+esc(hm(c.dealAt))+'</small>':'')+'</div><div class="seg dealSeg" id="vDeal">'+DEALS.map(d=>'<button type="button" data-deal="'+d+'" aria-pressed="'+(c.deal===d)+'"'+(canEd?'':' disabled')+'>'+d+'</button>').join('')+'</div>'+(c.deal==='계약완료'&&canEd?'<button type="button" class="feeEdit" id="vFee">💰 수수료 '+(c.fee!=null?fmtMan(c.fee):'금액 입력')+' · 고치기</button>':''):'')+
    '<div class="fh">추후 통화 스케줄</div><button type="button" class="vCall'+(c.callDate?' on':'')+'" id="vCallS"'+(canEd?'':' disabled')+'>'+(c.callDate?'📞 '+esc(fmtDate(c.callDate))+(c.callTime?' '+esc(c.callTime):' (시간 미정)'):'📅 추후 통화 잡기')+'<i>'+(canEd?(c.callDate?'바꾸기 ›':'누르기 ›'):'')+'</i></button>';
  $('vFoot').innerHTML=((owner||c.ownerId===uid)?'<button type="button" id="vDel" style="flex:0 0 auto;color:#d33">🗑 고객 삭제</button>':'')+'<button type="button" id="vClose">나가기</button>';
  show('vw');
  const {data}=await sb.from('notes').select('*').eq('customer_id',c.id).order('created_at',{ascending:false}).limit(100);
  if(vC!==c)return;
  const dv=(data||[]).filter(n=>!isSysNote(n));
  $('vLogs').innerHTML=dv.length?dv.map(n=>noteHtml(n,true,c)).join(''):(c.memo&&!isSysText(c.memo)?'<div class="log">'+esc(c.memo)+'</div>':'<div class="muted">아직 기록이 없어요.</div>');
}
$('vX').addEventListener('click',()=>close('vw'));
$('vw').addEventListener('click',e=>{const t=e.target;if(!vC)return;
  if(t.closest('#vEdit')){close('vw');open(vC,'edit')}
  {const vs=t.closest('[data-vst]');if(vs){const s=vs.dataset.vst,c=vC;
    if(c.sideStatus!==s&&s!=='전달'&&!confirm((c.name||'')+' 님 사이드 상태를 "'+s+'"(으)로 바꿀까요?'))return;
    if(c.sideStatus===s&&!confirm('"'+s+'" 표시를 지울까요?'))return;
    const nv=c.sideStatus===s?'':s;setSideStatus(c,s).then(()=>{c.sideStatus=nv;if(vC===c)openView(c)});return}}
  if(t.closest('#vDel')){editing=vC;$('cfmTxt').textContent=(vC.name||'')+' 님의 정보와 상담 기록이 모두 지워지고 되돌릴 수 없어요.';show('cfm')}
  else if(t.closest('#vMemo')){close('vw');open(vC,'call')}
  else if(t.closest('#vSms')){close('vw');openSms(vC)}
  else if(t.closest('#vClose'))close('vw');
  else if(t.closest('#vCmt')){close('vw');openCmt(vC)}
  else if(t.closest('#vFee')){askFee(vC)}
  else if(t.closest('#vAddT')){vNewShow(true)}
  else if(t.closest('#vNewX')){$('vNewT').value='';vNewShow(false)}
  else if(t.closest('#vNewS')){vNewSave()}
  else if(t.closest('#vSiteS')){vSiteSave()}
  else if(t.closest('#vSiteE')){vSiteOpen()}
  else if(t.closest('.vedS')){vedSave(t.closest('.ved'))}
  else if(t.closest('.ved')&&!t.closest('input')){vedOpen(t.closest('.ved'))}
  else if(t.closest('#vCallS')){openCS(vC)}
  else if(t.closest('[data-vv]')){const b=t.closest('[data-vv]');if(!b.disabled){const k=b.dataset.vv;if(k==='r')openCS(vC,'visit');else setVisit(vC,k==='1'?'방문완료':'미정')}}
  else if(t.closest('[data-vh]')){const b=t.closest('[data-vh]');if(!b.disabled)setHeatQuick(vC,b.dataset.vh)}
  else{const d=t.closest('[data-deal]');if(d&&!d.disabled)askDeal(vC,d.dataset.deal)}});
let dcf=null;
function askDeal(c,d){const off=c.deal===d;dcf={c,d};
  $('dcfH').textContent=off?'계약 단계를 해제할까요?':'계약 단계를 바꿀까요?';
  $('dcfP').innerHTML='<b>'+esc(c.name)+'</b> 님'+(c.site?' ('+esc(c.site)+')':'')+'<br>'+(off?'<b>'+esc(d)+'</b> 체크를 해제합니다.':(c.deal?esc(c.deal)+' → ':'')+'<b style="color:#5b34c4">'+esc(d)+'</b>(으)로 저장합니다.');
  const fe=!off&&d==='계약완료';$('dcfFeeL').hidden=!fe;
  if(fe){const sf=(siteRow(c.site)||{}).side_fee||'';const m=/(\d+(?:\.\d+)?)\s*만/.exec(sf);$('dcfFee').value=c.fee!=null?c.fee:(m?m[1]:'');$('dcfFeeHint').textContent=sf?' 현장 수수료: '+sf:' 나중에 고쳐도 돼요'}
  show('dcf')}
$('dcfNo').addEventListener('click',()=>{dcf=null;close('dcf')});
$('dcfYes').addEventListener('click',()=>{const x=dcf;dcf=null;const fv=$('dcfFeeL').hidden?undefined:$('dcfFee').value.replace(/[^0-9.]/g,'');close('dcf');if(!x)return;if(x.feeOnly){saveFee(x.c,fv);return}setDeal(x.c,x.d,fv)});
const DEALS=['고민중','동호지정','가계약','계약완료'];
async function setDeal(c,d,fv){const nd=c.deal===d?'':d,t=new Date().toISOString();
  const row={deal:nd,deal_at:nd?t:null,updated_at:t};if(nd==='계약완료'&&fv!==undefined)row.fee_amount=fv===''?null:+fv;if(nd!=='계약완료')row.fee_amount=null;
  const {error}=await sb.from('customers').update(row).eq('id',c.id);
  if(error){toast(/fee_amount/.test(error.message||'')?'12 SQL을 먼저 실행해 주세요':/deal/.test(error.message||'')?'10 SQL을 먼저 실행해 주세요':'저장하지 못했어요');return}
  await sb.from('notes').insert({customer_id:c.id,kind:'memo',body:nd?'📝 '+nd+(nd==='계약완료'&&row.fee_amount!=null?' · 수수료 '+fmtMan(row.fee_amount):''):'📝 계약 단계 해제'});c.fee=nd==='계약완료'?(row.fee_amount??c.fee):null;
  c.deal=nd;c.dealAt=nd?t:'';for(const b of $('vDeal').children)b.setAttribute('aria-pressed',b.dataset.deal===nd);
  toast(nd?nd+'(으)로 체크했어요'+(nd==='계약완료'?' 🎉':''):'계약 단계를 지웠어요');loadAll()}
// 카드 빈 곳을 누르면 보기
document.addEventListener('click',e=>{const art=e.target.closest('article.c[data-id]');if(!art||e.target.closest('a,button,[data-a],input,select,textarea'))return;
  const c=all.find(x=>x.id===art.dataset.id);if(c)openView(c)});
// ================= 현장 선택 =================
function siteCounts(){const sc={};for(const c of (scopeList())){if(gfilter!=='전체'&&c.grade!==gfilter)continue;const k=c.site||'(현장 미입력)';sc[k]=(sc[k]||0)+1}return sc}
function fillSp(){const sc=siteCounts(),q=$('spQ').value.trim();
  const ks=Object.keys(sc).filter(k=>siteMatch(k,q)).sort((a,b)=>sc[b]-sc[a]||a.localeCompare(b,'ko'));
  const tot=Object.values(sc).reduce((a,b)=>a+b,0);
  $('spList').innerHTML=(q?'':'<li data-s="" class="'+(!siteF?'on':'')+'">전체 현장<b>'+tot+'명</b></li>')+
    (ks.length?ks.map(k=>{const g=gradeOf(k);return'<li data-s="'+esc(k)+'" class="'+(k===siteF?'on':'')+'">'+esc(k)+(g?'<span class="g">'+g+'</span>':'')+'<b>'+sc[k]+'명</b></li>'}).join(''):'<li class="none">맞는 현장이 없어요</li>')}
function syncSpBtn(){$('spTxt').textContent=siteF||'현장 선택';$('spBtn').classList.toggle('on',!!siteF);$('spClr').hidden=!siteF}
$('spBtn').addEventListener('click',()=>{$('spQ').value='';fillSp();show('sp');setTimeout(()=>$('spQ').focus(),200)});
$('spQ').addEventListener('input',fillSp);
$('spX').addEventListener('click',()=>close('sp'));
$('spList').addEventListener('click',e=>{const li=e.target.closest('li[data-s]');if(!li)return;siteF=li.dataset.s;siteIdx='';close('sp');syncSpBtn();render()});
$('spQ').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const li=$('spList').querySelector('li[data-s]:not([data-s=""])');if(li)li.click()}});
$('spClr').addEventListener('click',()=>{siteF='';syncSpBtn();render()});
// ================= 사이드 =================
const SDST=['전달','방문','계약','취소'];
const sdType={};
const sdQ={};
function sideMsg(c,ty){const q=(sdQ[c.id]||'').trim();
  const head=['현장: '+(c.site||''),'고객명: '+c.name,'연락처: '+(c.phone||''),...(unitOf(c)?['관심 타입: '+unitOf(c)]:[])];
  if(ty==='방문완료'){const d=c.visitedAt?new Date(c.visitedAt):null;return ['[방문완료]',...head,...(d&&!isNaN(d)?['방문일: '+(d.getMonth()+1)+'월 '+d.getDate()+'일']:[]),'','방문 완료 고객입니다. 후속 상담 부탁드립니다.'].join('\n')}
  if(ty==='인콜')return ['[인콜]',...head,'','인콜 바로 통화 부탁드립니다.'].join('\n');
  if(ty==='방문예약')return ['[방문예약]',...head,'방문일자: '+(c.nextAt?krDate(c.nextAt):'(미정)'),'방문시간: '+(c.nextTime?krTime(c.nextTime):'(미정)'),...(q?['문의사항: '+q]:[]),'','예약안내 바로 통화·문자 부탁드립니다.'].join('\n');
  return ['[관심고객]',...head,...(q?['문의사항: '+q]:[]),'','바로 통화 부탁드립니다!'].join('\n')}
const tyOf=c=>sdType[c.id]||(c.stage==='방문예약'?'방문예약':c.visitedAt?'방문완료':'관심고객');
function renderSide(){
  const csAll=all.filter(c=>isSide(c.site));
  const sc={};for(const c of csAll)sc[c.site]=(sc[c.site]||0)+1;if(sdSite&&!sc[sdSite])sdSite='';
  $('sdSiteF').innerHTML='<button type="button" data-s="" aria-pressed="'+(!sdSite)+'">전체<small>'+csAll.length+'</small></button>'+Object.keys(sc).sort((a,b)=>sc[b]-sc[a]||a.localeCompare(b,'ko')).map(k=>'<button type="button" data-s="'+esc(k)+'" aria-pressed="'+(k===sdSite)+'">'+esc(k)+'<small>'+sc[k]+'</small></button>').join('');
  const cs=csAll.filter(c=>!sdSite||c.site===sdSite);
  $('sdSetSec').hidden=!owner;
  const cnt={'':0};for(const s of SDST)cnt[s]=0;for(const c of cs)cnt[c.sideStatus||'']=(cnt[c.sideStatus||'']||0)+1;
  $('sdStat').innerHTML=[['','전체',cs.length],['미전달','미전달',cnt['']],...SDST.map(s=>[s,s,cnt[s]])].map(([k,l,n])=>'<button type="button" data-f="'+k+'" aria-pressed="'+(sdF===k)+'">'+l+' '+n+'</button>').join('');
  const shown=cs.filter(c=>!sdF||(sdF==='미전달'?!c.sideStatus:c.sideStatus===sdF)).sort((a,b)=>(a.sideStatus?1:0)-(b.sideStatus?1:0)||((b.updatedAt||'')>(a.updatedAt||'')?1:-1));
  $('sdCount').textContent=cs.length?cs.length+'명':'';
  // 고객 탭과 같은 카드 (넘기기는 이름 옆 버튼, 상태는 보기 화면에서)
  $('sdList').innerHTML=shown.length?shown.map(c=>'<div class="sdc" data-id="'+esc(c.id)+'">'+card(c,false,!canEdit(c),true)+'</div>').join('')
    :'<div class="empty">'+(cs.length?'조건에 맞는 고객이 없어요.':'사이드 현장 고객이 없어요. 아래 "현장 구분"에서 사이드 현장을 정해 주세요.')+'</div>';
  const pool=SITES.filter(x=>x.g===sdG);
  
  $('sdSites').innerHTML=pool.map(x=>{const r=siteRows[x.n]||{},sd=r.kind==='side';
    return '<div class="sdRow" data-site="'+esc(x.n)+'"><div class="nm2">'+esc(x.n)+((sd||r.side_fee)?'<small>'+esc([sd?r.side_name:'',sd?r.side_phone:'',r.side_fee?'수수료 '+r.side_fee:''].filter(Boolean).join(' · ')||'담당자 정보 없음')+'</small>':'')+'</div><span class="k '+(sd?'side':'direct')+'">'+(sd?'🤝 사이드':'직접')+'</span></div>'}).join('');
}
// 사이드 수수료 비율 (90% / 70%) — 같은 걸 다시 누르면 지움
async function setSideRate(c,v){const nv=c.sideRate===v?null:v;
  const {error}=await sb.from('customers').update({side_rate:nv}).eq('id',c.id);
  if(error){toast(/side_rate/.test(error.message||'')?'19 SQL을 먼저 실행해 주세요':'저장하지 못했어요');return}
  c.sideRate=nv;await sb.from('notes').insert({customer_id:c.id,kind:'memo',body:'🤝 수수료 비율 '+(nv?nv+'%':'지움')+(meP&&meP.name?' · '+meP.name:'')});
  toast(nv?'수수료 비율 '+nv+'%로 정했어요':'수수료 비율을 지웠어요');loadAll()}
// 사이드 넘기기: 카톡 문구 복사 + '전달'로
function sideSend(c){const tx=sideMsg(c,tyOf(c));try{navigator.clipboard.writeText(tx)}catch(_){const ta=document.createElement('textarea');ta.value=tx;document.body.appendChild(ta);ta.select();try{document.execCommand('copy')}catch(__){}ta.remove()}sdOkPop(tx);if(!c.sideStatus)setSideStatus(c,'전달')}
// 복사 완료 안내 팝업 (카톡 열기 / 확인)
function sdOkPop(tx){let d=document.getElementById('sdOk');
  if(!d){d=document.createElement('dialog');d.id='sdOk';d.style.cssText='border:0;border-radius:18px;padding:22px 20px 18px;max-width:340px;width:calc(100% - 40px)';
    d.innerHTML='<div style="font-size:40px;text-align:center">📋</div><h3 style="margin:6px 0 6px;text-align:center;font-size:18px">문구가 복사되었습니다</h3><p style="margin:0 0 16px;text-align:center;color:#666;font-size:15px">사이드 담당자 카톡에 붙여넣기 해 주세요</p><div style="display:flex;gap:8px"><a id="sdOkKa" href="kakaotalk://launch" style="flex:1;text-align:center;padding:13px 0;border-radius:12px;background:#fee500;color:#191919;font-weight:800;text-decoration:none">💬 카톡 열기</a><button type="button" id="sdOkX" style="flex:1;padding:13px 0;border-radius:12px;border:0;background:#111;color:#fff;font-weight:800;font-size:15px">확인</button></div>';
    document.body.appendChild(d);d.querySelector('#sdOkX').onclick=()=>d.close();d.querySelector('#sdOkKa').onclick=()=>setTimeout(()=>{try{d.close()}catch(_){}},300)}
  try{d.showModal()}catch(_){d.setAttribute('open','')}}
async function setSideStatus(c,st){const t=new Date().toISOString();const ns=c.sideStatus===st?'':st;
  // 사이드 전달은 고객이 들어온(인입) 시각으로 기록 (방문완료처럼, 코멘트 위로 튀지 않게)
  const inAt=(()=>{const d=new Date(c.createdAt||'');return isNaN(d)||d>new Date()?t:d.toISOString()})();
  const row={side_status:ns,updated_at:t};if(ns==='전달'&&!c.sideAt)row.side_at=inAt;
  const {error}=await sb.from('customers').update(row).eq('id',c.id);if(error){toast('저장하지 못했어요 (09 SQL 실행 필요)');return}
  if(ns){const {error:ne}=await sb.from('notes').insert({customer_id:c.id,kind:'memo',...(ns==='전달'?{created_at:c.sideAt||inAt}:{}),body:'🤝 사이드 '+ns+((siteRow(c.site)||{}).side_name?' ('+siteRow(c.site).side_name+')':'')+(meP&&meP.name?' · '+meP.name:'')});if(ne)toast('상태는 바꿨지만 기록을 남기지 못했어요')}
  else await sb.from('notes').insert({customer_id:c.id,kind:'memo',body:'🤝 사이드 상태 지움 ('+(c.sideStatus||'')+')'});
  toast(ns?'사이드 '+ns+'(으)로 바꿨어요':'사이드 상태를 지웠어요');loadAll()}
$('sdSiteF').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;sdSite=b.dataset.s;renderSide()});
$('sdStat').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;sdF=b.dataset.f;renderSide()});
$('sdGrade').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;sdG=b.dataset.g;for(const x of $('sdGrade').children)x.setAttribute('aria-pressed',x===b);renderSide()});
$('sdList').addEventListener('input',e=>{const el=e.target.closest('[data-q]');if(!el)return;const card=el.closest('.sdc');sdQ[card.dataset.id]=el.value});
$('sdList').addEventListener('click',e=>{if(e.target.closest('article [data-a]')){cardClick(()=>all)(e);return}const card=e.target.closest('.sdc');if(!card)return;const c=all.find(x=>x.id===card.dataset.id);if(!c)return;
  const rt=e.target.closest('[data-rate]');if(rt){setSideRate(c,+rt.dataset.rate);return}
  const st=e.target.closest('[data-st]');if(st){const s=st.dataset.st;
    // 잘못 눌러서 바뀌지 않게: 방문·계약·취소는 한 번 더 물어봄
    if(c.sideStatus!==s&&s!=='전달'&&!confirm((c.name||'')+' 님 사이드 상태를 "'+s+'"(으)로 바꿀까요?'))return;
    if(c.sideStatus===s&&!confirm('"'+s+'" 표시를 지울까요?'))return;
    setSideStatus(c,s);return}
  const ty=e.target.closest('[data-ty]');if(ty){sdType[c.id]=ty.dataset.ty;renderSide();return}
  if(e.target.closest('[data-copy]')){sideSend(c);return}
  if(e.target.closest('a,button'))return;openView(c)});
let sdKind='direct';
function setSdKind(k){sdKind=k;for(const x of $('sdKind').children)x.setAttribute('aria-pressed',x.dataset.k===k);$('sdSideBox').hidden=k!=='side'}
$('sdKind').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setSdKind(b.dataset.k)});
$('sdSites').addEventListener('click',e=>{const row=e.target.closest('.sdRow');if(!row||!owner)return;const s=row.dataset.site,r=siteRows[s]||{};sdEdit=s;
  $('sdT').textContent=s;setSdKind(r.kind==='side'?'side':'direct');$('sdName').value=r.side_name||'';$('sdPhone').value=r.side_phone||'';$('sdFee').value=r.side_fee||'';$('sdAddr').value=r.mh_addr||siteInfo[s]||'';$('sdErr').textContent='';show('sdDlg')});
$('sdPhone').addEventListener('input',()=>{const v=fmtPhone($('sdPhone').value);if(v!==$('sdPhone').value)$('sdPhone').value=v});
$('sdX').addEventListener('click',()=>close('sdDlg'));
$('sdForm').addEventListener('submit',async e=>{e.preventDefault();if(!sdEdit)return;
  const row={site:sdEdit,kind:sdKind,side_name:$('sdName').value.trim(),side_phone:$('sdPhone').value.trim(),side_fee:$('sdFee').value.trim(),mh_addr:$('sdAddr').value.trim(),updated_at:new Date().toISOString()};
  $('sdSave').disabled=true;
  try{const {error}=await sb.from('site_info').upsert(row);if(error)throw error;siteRows[sdEdit]={...(siteRows[sdEdit]||{}),...row};siteInfo[sdEdit]=row.mh_addr;close('sdDlg');toast(sdEdit+' · '+(sdKind==='side'?'사이드 현장':'직접 현장')+'으로 저장했어요');renderSide();render()}
  catch(err){$('sdErr').textContent=/kind|side_/.test(err?.message||'')?'09 SQL을 먼저 실행해 주세요.':'저장하지 못했어요. ('+(err?.message||'')+')'}
  finally{$('sdSave').disabled=false}});
// ================= 🔔 알림 =================
const NT_KEY=()=>'hl_nt_seen_'+uid;
const ntSeen=()=>{try{return localStorage.getItem(NT_KEY())||''}catch(e){return''}};
function ntItems(){const wk=new Date(Date.now()-7*864e5).toISOString(),out=[],byId={};for(const c of all)byId[c.id]=c;
  for(const n of allNotes){if(!n.created_at||n.created_at<wk||n.author_id===uid)continue;const c=byId[n.customer_id];if(!c)continue;
    const mine=c.ownerId===uid,imp=/^(📝|🤝)/.test(n.body||'');
    if(!(mine||(owner&&imp)))continue;
    const who=nameOf(n.author_id);
    if(n.kind==='request')out.push({t:n.created_at,c,ic:'📞',h:'신규 콜 · '+c.name+(c.site?' ('+c.site+')':''),b:who+' → '+String(n.body||'').replace(/^→\s*[^·]*·\s*/,'')});
    else out.push({t:n.created_at,c,ic:imp?(n.body||'').slice(0,2):'💬',h:who+' · '+c.name+(c.site?' ('+c.site+')':''),b:n.body||''})}
  if(owner)for(const c of all){
    if(/배정해 주세요/.test(c.todo||'')&&(c.createdAt||c.todoAt)>=wk)out.push({t:c.createdAt||c.todoAt,c,ic:'📥',h:'홈페이지 신청 · '+c.name,b:(c.site||'')+' · 담당자를 배정해 주세요'});
    if(c.ownerId!==uid&&c.todoSeenAt&&c.todoSeenAt>=wk&&!c.todoDoneAt)out.push({t:c.todoSeenAt,c,ic:'👀',h:nameOf(c.ownerId)+' 님이 확인했어요',b:c.name+' · '+(c.todo||c.todoLast||'')});
    if(c.ownerId!==uid&&c.todoDoneAt&&c.todoDoneAt>=wk)out.push({t:c.todoDoneAt,c,ic:'✅',h:nameOf(c.ownerId)+' 님이 처리했어요',b:c.name+' · '+(c.todoLast||'')})}
  return out.sort((a,b)=>a.t<b.t?1:-1).slice(0,60)}
function renderBell(){if(!uid)return;const s=ntSeen(),items=ntItems(),n=items.filter(x=>x.t>s).length;
  $('bellN').hidden=!n;$('bellN').textContent=n>99?'99+':n;if($('nt').open)fillNt()}
let ntShownSeen='';
function fillNt(){const items=ntItems();
  $('ntHint').textContent=owner?'최근 7일 · 홈페이지 신청, 직원 확인·처리, 계약·사이드 변경, 내 고객에 남긴 코멘트':'최근 7일 · 새로 받은 신규 콜, 내 고객에 다른 사람이 남긴 코멘트';
  $('ntList').innerHTML=items.length?items.map((x,i)=>'<li data-i="'+i+'" class="'+(x.t>ntShownSeen?'new':'')+'"><span class="ic">'+esc(x.ic)+'</span><div><b>'+esc(x.h)+'</b><div class="bd">'+esc(x.b)+'</div><div class="tm2">'+esc(hm(x.t))+'</div></div></li>').join(''):'<li class="none">새 알림이 없어요.</li>';
  $('ntList')._items=items}
function markNtSeen(){try{localStorage.setItem(NT_KEY(),new Date().toISOString())}catch(e){}renderBell()}
$('bell').addEventListener('click',()=>{ntShownSeen=ntSeen();fillNt();show('nt')});
$('ntX').addEventListener('click',()=>{close('nt');markNtSeen()});
$('ntAll').addEventListener('click',()=>{markNtSeen();ntShownSeen=ntSeen();fillNt()});
$('ntList').addEventListener('click',e=>{const li=e.target.closest('li[data-i]');if(!li)return;const x=$('ntList')._items[+li.dataset.i];if(!x)return;close('nt');markNtSeen();openView(x.c)});
$('nt').addEventListener('close',markNtSeen);
$('fltReset').addEventListener('click',()=>{inSel=null;gfilter='전체';filter='전체';sortO='new';hfilter='전체';dfilter='전체';vfilter='전체';
  for(const [id,k,v] of [['gchips','g','전체'],['chips','s','전체'],['sortChips','o','new'],['hchips','h','전체'],['dchips','d','전체'],['vchips','v','전체']])for(const x of $(id).children)x.setAttribute('aria-pressed',x.dataset[k]===v);
  render()});

// ===== 상세 필터: 인입 날짜 달력 (일간 / 주간) =====
let calModeV='d',calYM=today().slice(0,7),inSel=null;
const inDay=c=>c.createdAt?ymd(new Date(c.createdAt)):'';
const inOk=c=>!inSel||(()=>{const d=inDay(c);return d>=inSel.from&&d<=inSel.to})();
function renderInCal(){const el=$('inCal');if(!el)return;
  const cnt={};for(const c of scopeList()){const d=inDay(c);if(d)cnt[d]=(cnt[d]||0)+1}
  const [Y,M]=calYM.split('-').map(Number),first=new Date(Y,M-1,1),start=new Date(Y,M-1,1-first.getDay());
  const last=new Date(Y,M,0),weeks=Math.ceil((first.getDay()+last.getDate())/7),T=today(),W=calModeV==='w';
  let g='<div class="cG'+(W?' w':'')+'">'+'일월화수목금토'.split('').map((x,i)=>'<div class="dw'+(i===0?' su':i===6?' sa':'')+'">'+x+'</div>').join('')+(W?'<div class="dw">주</div>':'');
  for(let w=0;w<weeks;w++){let wsum=0;const ws=new Date(start);ws.setDate(start.getDate()+w*7);const wFrom=ymd(ws),we=new Date(ws);we.setDate(ws.getDate()+6);const wTo=ymd(we);
    const wOn=inSel&&inSel.from===wFrom&&inSel.to===wTo;
    for(let k=0;k<7;k++){const d=new Date(ws);d.setDate(ws.getDate()+k);const ds=ymd(d),n=cnt[ds]||0;wsum+=n;
      const on=W?wOn:(inSel&&inSel.from===ds&&inSel.to===ds);
      g+='<button type="button" class="d'+(d.getMonth()!==M-1?' o':'')+(ds===T?' t':'')+(n?'':' z')+(on?' on':'')+'" data-d="'+ds+'"><i>'+d.getDate()+'</i><b>'+(n||'·')+'</b></button>'}
    if(W)g+='<button type="button" class="wk'+(wOn?' on':'')+'" data-wf="'+wFrom+'" data-wt="'+wTo+'">'+wsum+'</button>'}
  g+='</div>';
  const sel=inSel?(inSel.from===inSel.to?fmtDate(inSel.from):fmtDate(inSel.from)+' ~ '+fmtDate(inSel.to)):'';
  const selN=inSel?scopeList().filter(inOk).length:0;
  el.innerHTML='<div class="cH"><button type="button" data-mv="-1" aria-label="이전 달">‹</button><span>'+Y+'년 '+M+'월</span><button type="button" data-mv="1" aria-label="다음 달">›</button></div>'+g+
    '<div class="cS">'+(inSel?'<span><b>'+esc(sel)+'</b> 인입 '+selN+'명</span><button type="button" data-clr="1">선택 해제</button>':'<span>'+(W?'주를 누르면 그 주 인입 고객만 보여요':'날짜를 누르면 그날 인입 고객만 보여요')+'</span>')+'</div>'}
$('inCal').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.mv){const [Y,M]=calYM.split('-').map(Number);const d=new Date(Y,M-1+ +b.dataset.mv,1);calYM=d.getFullYear()+'-'+pad(d.getMonth()+1);renderInCal();return}
  if(b.dataset.clr){inSel=null;render();return}
  let f,t;if(b.dataset.wf){f=b.dataset.wf;t=b.dataset.wt}else if(b.dataset.d){if(calModeV==='w'){const d=new Date(b.dataset.d+'T00:00');const s=new Date(d);s.setDate(d.getDate()-d.getDay());const e2=new Date(s);e2.setDate(s.getDate()+6);f=ymd(s);t=ymd(e2)}else{f=t=b.dataset.d}}else return;
  inSel=inSel&&inSel.from===f&&inSel.to===t?null:{from:f,to:t};pickId=null;render()});
$('calMode').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;calModeV=b.dataset.m;for(const x of $('calMode').children)x.setAttribute('aria-pressed',x===b);inSel=null;render()});
// ================= 팀 코멘트 (다른 사람 고객에게) =================
let cmC=null;
function openCmt(c){cmC=c;$('cmT').textContent='💬 '+c.name+' 님 코멘트';$('cmHint').textContent='담당 '+nameOf(c.ownerId)+' 님 고객이에요. 남긴 코멘트는 담당자 알림에 떠요.';$('cmTxt').value='';$('cmErr').textContent='';show('cm');setTimeout(()=>$('cmTxt').focus(),250)}
$('cmX').addEventListener('click',()=>close('cm'));$('cmCancel').addEventListener('click',()=>close('cm'));
$('cmForm').addEventListener('submit',async e=>{e.preventDefault();const t=$('cmTxt').value.trim();if(!t){$('cmErr').textContent='코멘트를 적어 주세요.';return}
  $('cmSave').disabled=true;
  try{const {error}=await sb.from('notes').insert({customer_id:cmC.id,kind:'memo',body:t});if(error)throw error;close('cm');toast('코멘트를 남겼어요');loadAll()}
  catch(err){$('cmErr').textContent=/row-level|policy|permission/i.test(err?.message||'')?'설정 SQL(11)을 먼저 실행해 주세요.':'저장하지 못했어요. ('+(err?.message||'')+')'}
  finally{$('cmSave').disabled=false}});
// ================= 💰 수수료 =================
const fmtMan=v=>{v=+v||0;if(v>=10000){const e=Math.floor(v/10000),r=Math.round(v%10000);return e+'억'+(r?' '+r.toLocaleString()+'만':'')+'원'}return Math.round(v*10)/10+'만원'};
function askFee(c){dcf={c,d:'계약완료',feeOnly:true};$('dcfH').textContent='수수료 금액';$('dcfP').innerHTML='<b>'+esc(c.name)+'</b> 님'+(c.site?' ('+esc(c.site)+')':'')+' 계약완료 수수료';
  $('dcfFeeL').hidden=false;$('dcfFee').value=c.fee!=null?c.fee:'';const sf=(siteRow(c.site)||{}).side_fee||'';$('dcfFeeHint').textContent=sf?' 현장 수수료: '+sf:'';show('dcf')}
async function saveFee(c,fv){const v=fv===''||fv==null?null:+fv;const {error}=await sb.from('customers').update({fee_amount:v}).eq('id',c.id);
  if(error){toast(/fee_amount/.test(error.message||'')?'12 SQL을 먼저 실행해 주세요':'저장하지 못했어요');return}
  await sb.from('notes').insert({customer_id:c.id,kind:'memo',body:'💰 수수료 '+(v==null?'금액 지움':fmtMan(v))});c.fee=v;toast('수수료를 저장했어요');close('vw');loadAll()}
let feeR='m';
function renderFee(){if(!$('feeKpi'))return;const now=new Date(),ym=d=>d.slice(0,7),thisM=ymd(now).slice(0,7),thisY=String(now.getFullYear());
  const done=all.filter(c=>c.deal==='계약완료'&&c.dealAt);
  const inR=c=>{const d=ymd(new Date(c.dealAt));return feeR==='a'||(feeR==='y'?d.slice(0,4)===thisY:d.slice(0,7)===thisM)};
  const cs=done.filter(inR),tot=cs.reduce((a,c)=>a+(c.fee||0),0),noFee=cs.filter(c=>c.fee==null).length;
  const prog=all.filter(c=>c.deal==='가계약').length,dong=all.filter(c=>c.deal==='동호지정').length;
  $('feeKpi').innerHTML='<div class="big"><small>'+(feeR==='m'?'이번 달':feeR==='y'?'올해':'전체')+' 수수료 합계</small><b>'+fmtMan(tot)+'</b></div><div><small>계약완료</small><b>'+cs.length+'건</b></div><div><small>진행 중 (가계약 · 동호지정)</small><b>'+prog+' · '+dong+'</b></div>';
  const grp=(key)=>{const m={};for(const c of cs){const k=key(c);m[k]=(m[k]||0)+(c.fee||0)}return Object.entries(m).sort((a,b)=>b[1]-a[1])};
  const barHtml=arr=>{const mx=Math.max(1,...arr.map(x=>x[1]));return arr.length?arr.map(([k,v])=>'<div class="bar"><span class="nm3">'+esc(k)+'</span><span class="tr"><i style="width:'+Math.max(2,v/mx*100)+'%"></i></span><span class="v">'+fmtMan(v)+'</span></div>').join(''):'<div class="muted">계약완료 건이 없어요.</div>'};
  $('feeBySite').innerHTML=barHtml(grp(c=>c.site||'(현장 미입력)'));
  const months=[];for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1);months.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'))}
  const mv=months.map(m=>done.filter(c=>ymd(new Date(c.dealAt)).slice(0,7)===m).reduce((a,c)=>a+(c.fee||0),0)),mx=Math.max(1,...mv);
  $('feeByMonth').innerHTML=months.map((m,i)=>'<div class="mb"><b>'+(mv[i]?fmtMan(mv[i]).replace('원',''):'')+'</b><i style="height:'+(mv[i]/mx*120)+'px"></i><span>'+(+m.slice(5))+'월</span></div>').join('');
  $('feeNote').textContent=noFee?'⚠ 수수료 금액을 안 적은 계약완료 '+noFee+'건이 있어요. 고객 보기 화면에서 "💰 수수료 금액 입력"을 눌러 주세요.':'계약완료로 체크할 때 적은 수수료 금액(만원)으로 계산해요.'}
$('feeRange').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;feeR=b.dataset.r;for(const x of $('feeRange').children)x.setAttribute('aria-pressed',x===b);renderFee()});
// ================= 보기 화면: 감도 · 추후 통화 바로 바꾸기 =================
// 방문 완료 시각 = 예약 날짜·시간 (지났으면). 예약이 없거나 아직 미래면 지금
function resvISO(c){if(!c||!c.nextAt)return new Date().toISOString();const d=new Date(c.nextAt+'T'+(/^\d{1,2}:\d{2}/.test(c.nextTime||'')?c.nextTime.slice(0,5).padStart(5,'0'):'12:00')+':00+09:00');return isNaN(d)||d>new Date()?new Date().toISOString():d.toISOString()}
const visSt=c=>c.visitedAt?'방문완료':c.stage==='방문예약'?'예약':'미정';
async function setVisit(c,st){if(visSt(c)===st)return;const on=st==='방문완료',t=new Date().toISOString();const wasRes=c.stage==='방문예약',wasVis=!!c.visitedAt;const vt=on&&wasRes?resvISO(c):t;
  const {error}=await sb.from('customers').update({visited_at:on?vt:null,stage:'관심고객',updated_at:t}).eq('id',c.id);
  if(error){toast(/visited_at/.test(error.message||'')?'13 SQL을 먼저 실행해 주세요':'저장하지 못했어요');return}
  await sb.from('notes').insert({customer_id:c.id,kind:on?'visit':'memo',...(on?{created_at:vt}:{}),body:on?'🏠 방문완료':'방문 여부 미정으로 바꿈'+(wasRes?' (예약 취소)':'')});
  c.visitedAt=on?vt:'';c.stage='관심고객';c.nextAt='';toast(on?'방문완료로 체크했어요':'미정으로 바꿨어요');
  if(wasRes||wasVis)calClear(c);openView(c);loadAll()}
async function setHeatQuick(c,h){const nh=c.heat===h?'':h;const {error}=await sb.from('customers').update({heat:nh,updated_at:new Date().toISOString()}).eq('id',c.id);
  if(error){toast('저장하지 못했어요');return}c.heat=nh;for(const b of $('vHeat').children)b.setAttribute('aria-pressed',b.dataset.vh===nh);toast(nh?'감도 '+nh+' '+HEAT[nh]+'(으)로 바꿨어요':'감도를 지웠어요');loadAll()}
let csC=null;
let csMode='call';
function openCS(c,mode){csC=c;csMode=mode||'call';const vis=csMode==='visit',d0=vis?(c.stage==='방문예약'?c.nextAt:''):c.callDate,t0=vis?(c.stage==='방문예약'?c.nextTime:''):c.callTime;
  $('csH').textContent=vis?'🏠 방문 예약':'📞 추후 통화 스케줄';$('csHint').textContent=vis?'저장하면 네이버 캘린더에도 자동으로 들어가요.':'그 시간에 담당자 휴대폰으로 알림이 가요. 시간 미정이면 오전 9시에 알려 줘요.';
  $('csP').textContent=c.name+' 님'+(c.site?' · '+c.site:'');$('csDate').value=d0||'';fillTimes($('csTime'),t0||'','시간 미정');$('csErr').textContent='';
  for(const b of $('csQ').children)b.setAttribute('aria-pressed',!!d0&&addDays(+b.dataset.d)===d0);$('csClr').hidden=vis||!c.callDate;show('cs')}
$('csQ').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;for(const x of $('csQ').children)x.setAttribute('aria-pressed',x===b);$('csDate').value=addDays(+b.dataset.d)});
$('csDate').addEventListener('input',()=>{for(const x of $('csQ').children)x.setAttribute('aria-pressed',addDays(+x.dataset.d)===$('csDate').value)});
$('csNo').addEventListener('click',()=>close('cs'));
async function saveCS(d,t){const c=csC;if(!c)return;const now=new Date().toISOString();
  const row=csMode==='visit'?{stage:'방문예약',visit_date:d,visit_time:t||'',updated_at:now,...(colVisited?{visited_at:null}:{})}:{call_date:d||null,call_time:d?(t||''):'',call_notified_at:null,call_alerts:0,updated_at:now};
  const {error}=await sb.from('customers').update(row).eq('id',c.id);if(error){$('csErr').textContent='저장하지 못했어요.';return}
  close('cs');
  if(csMode==='visit'){await sb.from('notes').insert({customer_id:c.id,kind:'vplan',body:'방문예약 '+fmtDate(d)+(t?' '+t:'')});c.stage='방문예약';c.nextAt=d;c.nextTime=t||'';c.visitedAt='';
    toast('방문 예약 '+fmtDate(d)+(t?' '+t:'')+' 저장했어요');sb.functions.invoke('naver-cal',{body:{action:'upsert',customer_id:c.id}}).then(()=>loadAll()).catch(()=>{})}
  else{c.callDate=row.call_date||'';c.callTime=row.call_time;toast(d?'추후 통화 '+fmtDate(d)+(t?' '+t:'')+' 저장했어요':'추후 통화 일정을 지웠어요')}
  if($('vw').open)openView(c);loadAll()}
$('csOk').addEventListener('click',()=>{const d=$('csDate').value;if(!d){$('csErr').textContent='날짜를 골라 주세요.';return}saveCS(d,$('csTime').value)});
$('csClr').addEventListener('click',()=>saveCS('',''));
// ================= 📅 방문 예약 달력 =================
let calM=null,calSel='';
const pad2=n=>String(n).padStart(2,'0');
function renderCal(){if(!$('calGrid'))return;const t=today();if(!calM)calM=t.slice(0,7);if(!calSel)calSel=t;
  const [Y,M]=calM.split('-').map(Number),first=new Date(Y,M-1,1),start=new Date(Y,M-1,1-first.getDay());
  $('calT').textContent=Y+'년 '+M+'월 방문 예약';
  // 예약 + 이미 방문한 고객도 그 날짜에 그대로 남김 (방문 완료 표시)
  const by={},put=(k,o)=>(by[k]=by[k]||[]).push(o);
  for(const c of all){if(c.stage==='방문예약'&&c.nextAt)put(c.nextAt,{c,tm:c.nextTime||'',done:false});
    else if(c.visitedAt){const d=new Date(c.visitedAt);if(!isNaN(d)){const tm=pad2(d.getHours())+':'+pad2(d.getMinutes());put(ymd(d),{c,tm:tm==='12:00'?'':tm,done:true})}}}
  let h=['일','월','화','수','목','금','토'].map((d,i)=>'<span class="wd'+(i===0?' sun':i===6?' sat':'')+'">'+d+'</span>').join('');
  for(let i=0;i<42;i++){const d=new Date(start);d.setDate(start.getDate()+i);const k=ymd(d),n=(by[k]||[]).length,wd=d.getDay();
    if(i>=35&&d.getMonth()!==M-1)break;
    h+='<button type="button" data-d="'+k+'" class="'+(d.getMonth()!==M-1?'out ':'')+(k===t?'today ':'')+(wd===0?'sun':wd===6?'sat':'')+'" aria-pressed="'+(k===calSel)+'">'+d.getDate()+(n?'<i>'+n+'</i>':'')+'</button>'}
  $('calGrid').innerHTML=h;
  const L=(by[calSel]||[]).sort((a,b)=>(a.tm||'99')<(b.tm||'99')?-1:1);
  $('calDay').innerHTML=L.length?L.map(({c,tm,done})=>'<div class="cdi'+(done?' vdone':'')+'" data-id="'+esc(c.id)+'"><span class="t">'+esc(tm||'미정')+'</span><span class="n"><b>'+(done?'✅ ':'')+esc(c.name)+'</b>'+esc(c.site||'')+(done?' · 방문 완료':'')+'</span><span class="o">'+esc(nameOf(c.ownerId))+'</span></div>').join(''):'<div class="muted" style="text-align:center;padding:8px 0;font-size:14px">'+esc(fmtDate(calSel))+' 방문 예약이 없어요</div>'}
$('calGrid').addEventListener('click',e=>{const b=e.target.closest('button[data-d]');if(!b)return;calSel=b.dataset.d;if(b.dataset.d.slice(0,7)!==calM)calM=b.dataset.d.slice(0,7);renderCal()});
$('calPrev').addEventListener('click',()=>{const [y,m]=calM.split('-').map(Number);const d=new Date(y,m-2,1);calM=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');renderCal()});
$('calNext').addEventListener('click',()=>{const [y,m]=calM.split('-').map(Number);const d=new Date(y,m,1);calM=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');renderCal()});
$('calDay').addEventListener('click',e=>{e.stopPropagation();const r=e.target.closest('.cdi');if(!r)return;const c=all.find(x=>x.id===r.dataset.id);if(c)openView(c)});
// 텔레그램 알림 링크: ?add=인콜&site=현장명 → 고객 추가 창 바로 열기
function deepAdd(){try{const q=new URLSearchParams(location.search);const add=q.get('add');if(!add)return;
  const st=q.get('site')||'';history.replaceState(null,'',location.pathname);
  open(null,canAsg()?'add':undefined);
  if(st){const hit=SITES.find(x=>x.n===st)||SITES.find(x=>siteMatch(x.n,st))||SITES.find(x=>siteMatch(st,x.n));$('fSite').value=hit?hit.n:st;if(hit)setGrade(hit.g)}
  if(owner){for(const x of $('fInq').children)x.setAttribute('aria-pressed',x.dataset.q===add)}
  else{$('fMemo').value='['+add+'] ';}
  setTimeout(()=>$('fPhone').focus(),300)}catch(e){}}
// 아이폰: 두 번 탭·두 손가락 확대 막기
(function(){let last=0;document.addEventListener('touchend',e=>{const n=Date.now();if(n-last<320&&!e.target.closest('input,textarea,select')){e.preventDefault()}last=n},{passive:false});
  for(const ev of ['gesturestart','gesturechange'])document.addEventListener(ev,e=>e.preventDefault(),{passive:false})})();
// ================= 상담기록 삭제 =================
let ndelId=null;
document.addEventListener('click',e=>{const b=e.target.closest('[data-ndel]');if(!b)return;e.preventDefault();e.stopPropagation();ndelId=b.dataset.ndel;
  const box=b.closest('[data-nid]');$('ndP').textContent=(box?box.textContent.replace('×','').trim():'').slice(0,80);show('nd')},true);
$('ndNo').addEventListener('click',()=>{ndelId=null;close('nd')});
$('ndYes').addEventListener('click',async()=>{const id=ndelId;ndelId=null;close('nd');if(!id)return;
  const {error,count}=await sb.from('notes').delete({count:'exact'}).eq('id',id);
  if(error||count===0){toast(error?'삭제하지 못했어요 (14 SQL 실행 필요)':'삭제 권한이 없어요 (14 SQL 실행 필요)');return}
  for(const el of document.querySelectorAll('[data-nid="'+id+'"]'))el.remove();toast('상담기록을 삭제했어요');loadAll()});
// ================= ✅ 할일 (개인 체크 목록) =================
async function loadPins(){try{const {data,error}=await sb.from('user_pins').select('customer_id,created_at').eq('user_id',uid);if(error)throw error;
    pins=new Set(data.map(x=>x.customer_id));pinsAt={};for(const x of data)pinsAt[x.customer_id]=x.created_at;pinLocal=false}
  catch(e){pinLocal=true;try{const o=JSON.parse(localStorage.getItem('hl_pins_'+uid)||'{}');pins=new Set(Object.keys(o));pinsAt=o}catch(_){}}
  render()}
function savePinLocal(){try{const o={};for(const id of pins)o[id]=pinsAt[id]||new Date().toISOString();localStorage.setItem('hl_pins_'+uid,JSON.stringify(o))}catch(e){}}
async function togglePin(id){const on=!pins.has(id),t=new Date().toISOString();
  if(on){pins.add(id);pinsAt[id]=t}else{pins.delete(id);delete pinsAt[id]}
  for(const b of document.querySelectorAll('[data-pin="'+id+'"]'))b.setAttribute('aria-pressed',on);
  toast(on?'할일로 보냈어요':'할일에서 뺐어요');
  if(pinLocal)savePinLocal();
  else{const r=on?await sb.from('user_pins').insert({customer_id:id}):await sb.from('user_pins').delete().eq('user_id',uid).eq('customer_id',id);if(r.error){pinLocal=true;savePinLocal()}}
  if(curView==='pin')renderPins()}
function renderPins(){const L=all.filter(c=>pins.has(c.id)).sort((a,b)=>(pinsAt[a.id]||'')<(pinsAt[b.id]||'')?1:-1);
  $('pinCount').textContent=L.length?L.length+'명':'';
  $('pinList').innerHTML=L.length?L.map(c=>{const fbs=allNotes.filter(n=>n.customer_id===c.id&&!isSysNote(n)).slice(0,2);const ph=(c.phone||'').replace(/[^0-9+]/g,'');
    return '<div class="pr" data-pid="'+esc(c.id)+'"><div class="a"><b>'+esc(c.name)+'</b>'+(c.site?'<span class="siteN">'+esc(c.site)+'</span>':'')+'</div>'+
      '<div class="pb"><button type="button" class="pinChk" data-pin="'+esc(c.id)+'" aria-pressed="true" aria-label="할일에서 빼기">✓</button></div>'+
      (c.phone?'<span class="p">'+esc(c.phone)+'</span>':'<span></span>')+
      '<div class="fz" data-padd="'+esc(c.id)+'">'+(fbs.length?fbs.map(n=>'<div class="f"><small>'+esc(noteAt(n.created_at))+(staff[n.author_id]?' · '+esc(staff[n.author_id].name):'')+'</small>'+esc(n.body)+'</div>').join(''):'')+'<div class="fadd">✏️ 눌러서 코멘트 남기기</div></div></div>'}).join('')
    :'<div class="empty">할일이 비어 있어요.<br><span style="font-size:14px">고객 카드 오른쪽 위 ☐를 누르면 여기로 와요.</span></div>'}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pin]');if(!b)return;e.preventDefault();e.stopPropagation();togglePin(b.dataset.pin)},true);
$('pinList').addEventListener('click',e=>{const ad=e.target.closest('[data-padd]');if(ad){const c=all.find(x=>x.id===ad.dataset.padd);if(c){if(canEdit(c))open(c,'call');else openCmt(c)}return}if(e.target.closest('a,button'))return;const r=e.target.closest('[data-pid]');if(!r)return;const c=all.find(x=>x.id===r.dataset.pid);if(c)openView(c)});
setInterval(render,60000);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
// 앱으로 돌아오면 지금 시각 기준으로 오늘 스케줄 순서 다시 정렬
// 실시간 연결이 끊겨도 새 고객이 보이게: 앱으로 돌아올 때·알림 왔을 때·1분마다 다시 불러오기
let lastLoad=0;function refreshNow(force){if(!started||!uid)return;if(!force&&Date.now()-lastLoad<5000)return;lastLoad=Date.now();loadAll().catch(()=>{});
  try{if(chan&&chan.state!=='joined'){sb.removeChannel(chan);chan=null;subscribeRT()}}catch(_){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&uid){try{renderToday()}catch(_){}refreshNow();ensurePush()}});
addEventListener('focus',()=>refreshNow());addEventListener('online',()=>refreshNow(true));
setInterval(()=>{if(!document.hidden)refreshNow()},60000);
try{navigator.serviceWorker&&navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='refresh')refreshNow(true);if(e.data&&e.data.type==='open'){pushOpen=(e.data.title||'')+' | '+(e.data.body||'');tryPushOpen(0)}})}catch(_){}
// ===== 알림을 누르면 그 고객 화면 열기 (연락처 → 이름 순으로 찾음) =====
let pushOpen='';try{const q=new URLSearchParams(location.search);if(q.get('n')){pushOpen=q.get('n');history.replaceState(null,'',location.pathname)}}catch(_){}
function findPushCust(s){const digs=(s.match(/01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/g)||[]).map(x=>x.replace(/\D/g,''));
  for(const d of digs){const c=all.find(x=>(x.phone||'').replace(/\D/g,'')===d);if(c)return c}
  // 이름: 긴 이름부터, 제목·내용에 그대로 들어 있는 고객
  const hits=all.filter(x=>x.name&&x.name.length>=2&&s.includes(x.name)).sort((a,b)=>b.name.length-a.name.length||(b.createdAt||'').localeCompare(a.createdAt||''));return hits[0]||null}
function tryPushOpen(n){if(!pushOpen)return;const c=all.length?findPushCust(pushOpen):null;
  if(c){pushOpen='';try{document.querySelectorAll('dialog[open]').forEach(d=>{if(d.id!=='vw')try{d.close()}catch(_){}})}catch(_){}openView(c);return}
  if(n<10)setTimeout(()=>{if(n%3===2)refreshNow(true);tryPushOpen(n+1)},800);else pushOpen=''}
setTimeout(()=>tryPushOpen(0),1200);
// ===== 네이버 캘린더에서 바꾼 방문 일정 가져오기 (양방향) — 앱을 볼 때·10분마다 =====
let pullAt=0;async function naverPull(){if(!uid||document.hidden||Date.now()-pullAt<10*60e3)return;pullAt=Date.now();
  try{const {data}=await sb.functions.invoke('naver-cal',{body:{action:'pull'}});if(data&&data.changed>0){toast('📅 네이버 캘린더에서 바꾼 일정 '+data.changed+'건을 반영했어요');loadAll()}}catch(_){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(naverPull,3000)});setInterval(naverPull,60e3);setTimeout(naverPull,8000);
// ===== 휴대폰 뒤로가기(<): 앱이 꺼지지 않고 열린 창 닫기 → 첫 화면(오늘) → 두 번 누르면 종료 =====
let backArm=false,backExitAt=0;
function armBack(){try{if(!backArm){history.pushState({crmBack:1},'');backArm=true}}catch(_){}}
addEventListener('popstate',()=>{backArm=false;
  const ds=[...document.querySelectorAll('dialog[open]')];
  if(!$('lockScr').hidden){armBack();return}
  if(ds.length){const d=ds.pop();try{d.close()}catch(_){d.removeAttribute('open')}armBack();return}
  const cn=document.querySelector('.cNew');if(cn){cn.remove();renderHeld&&render();armBack();return}
  if(curView!=='today'){setView('today');armBack();return}
  // 첫 화면: 안내만 하고 다시 잡지 않음 → 한 번 더 누르면 앱이 닫힘 (화면을 누르면 다시 잡힘)
  backExitAt=Date.now();toast('한 번 더 누르면 앱이 닫혀요')});
document.addEventListener('pointerdown',()=>{if(Date.now()-backExitAt>1500)armBack()},{capture:true,passive:true});
// ===== 새 버전 자동 반영: 앱을 다시 볼 때·5분마다 확인해서, 아무 창도 안 열려 있으면 새로고침 =====
const myV=(()=>{try{return +((document.querySelector('script[src*="app.js?v="]')||{}).src||'').match(/v=(\d+)/)[1]||0}catch(_){return 0}})();
let verAt=0;async function checkVer(){if(!myV||Date.now()-verAt<60e3)return;verAt=Date.now();
  try{const r=await fetch('index.html?ts='+Date.now(),{cache:'no-store'});const t=await r.text();const m=t.match(/app\.js\?v=(\d+)/);
    if(m&&+m[1]>myV){if(!document.querySelector('dialog[open]')&&!document.querySelector('.cNew')){try{sessionStorage.setItem('crmPos',JSON.stringify({y:scrollY,v:curView,t:Date.now()}))}catch(_){}location.reload()}else verAt=0}}catch(_){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkVer()});setInterval(()=>{if(!document.hidden)checkVer()},5*60e3);setTimeout(checkVer,5000);
}
