// 방문예약 링크가 부르는 기능
//  ① 현장 링크: vip갤러리예약.com/파크로쉬서울원 → 고객이 이름·번호 입력, 번호로 기존 고객 찾아 예약 (없으면 새 고객)
//  ② 고객 전용 링크: …/book.html?t=예약코드
// Supabase → Edge Functions → 함수 이름: book  (Verify JWT 끄기)
// 고객이 링크에서 날짜·시간을 고르면 → 그 고객 카드에 방문예약 저장,
// 상담기록 남김, 담당자(+대표) 휴대폰 알림, 네이버 "우리끼리" 캘린더 등록
import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const WD = ["일", "월", "화", "수", "목", "금", "토"];
const kDate = (d: string) => { const [y, m, dd] = d.split("-").map(Number); return m + "/" + dd + "(" + WD[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()] + ")"; };
const todayKST = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const addDays = (d: string, n: number) => { const t = new Date(d + "T00:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const HI: string[] = ['코르디아 용산','더파크사이드 서울','상지카일룸 밤섬 석경','더파크사이드 스위트','에테르노 용산','르엘 어퍼하우스','에테르노 압구정','포제스 한강','보스크 남산','라브르27','세레노 삼성','아페르 파크','더 갤러리832','브라이튼 N40','앙사나 레지던스 여의도','아르시엘 방배','르블랑 한남','소요한남','어퍼하우스 청담'];
const LO: string[] = ['목동 윤슬 자이','의정부역 펠리스타워 양우내안애','옥정중앙역 디에트르','더샵 퍼스트월드 서울','향남역 그로브 스위첸','힐스테이트 송파더그리드','제일풍경채 포에듀','상동역 롯데캐슬 시그니처','아크메르 동탄','더샵 분당하이스트','회천 대광로제비앙 모아엘가','덕계역 지웰 엘리움','구리 센트레빌 인더포레 단지내상가','왕십리역 어반홈스','파크로쉬 서울원','중화역 라온프라이빗 센트로','평택 고덕 우미린 더 프리미어','부천역 에피트 어바닉','이천 휴먼빌 클래스원','산곡역 자이힐스테이트&하늘채','한강 푸르지오 리버프론트','더샵 여주역더퍼스트','경기광주역 롯데캐슬 시그니처 2단지','고촌센트럴자이','호반써밋 에디션 위례','화성 향남 롯데캐슬 시그니처','해링턴 플레이스 노원 센트럴','의정부역 센트럴 아이파크 2단지'];
const nz = (s: string) => String(s || "").replace(/[\s\-·()]/g, "").toLowerCase();
const fmtPhone = (v: string) => String(v || "").replace(/\D/g, "").replace(/^(\d{3})(\d{3,4})(\d{4})$/, "$1-$2-$3");
const SLOT_FROM = 10, SLOT_TO = 17; // 10:00 ~ 17:30, 30분 단위
const okTime = (t: string) => { const m = /^(\d{2}):(00|30)$/.exec(t); return !!m && +m[1] >= SLOT_FROM && +m[1] <= SLOT_TO; };

// ---------- 휴대폰 알림 (notify와 같은 방식) ----------
const te = new TextEncoder();
const b64uEnc = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64uDec = (s: string) => { const p = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4); return Uint8Array.from(atob(p), (c) => c.charCodeAt(0)); };
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, len: number) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
async function vapidHeader(endpoint: string, pubB64: string, privB64: string, subject: string) {
  const aud = new URL(endpoint).origin;
  const h = b64uEnc(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const p = b64uEnc(te.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const pub = b64uDec(pubB64);
  const key = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: b64uEnc(pub.slice(1, 33)), y: b64uEnc(pub.slice(33, 65)), d: privB64, ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, te.encode(h + "." + p)));
  return "vapid t=" + h + "." + p + "." + b64uEnc(sig) + ", k=" + pubB64;
}
async function encryptPayload(sub: { keys: { p256dh: string; auth: string } }, text: string) {
  const uaPub = b64uDec(sub.keys.p256dh), auth = b64uDec(sub.keys.auth);
  const as = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", as.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, as.privateKey, 256));
  const ikm = await hkdf(auth, ecdh, cat(te.encode("WebPush: info\0"), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, k, cat(te.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0]), new Uint8Array([asPub.length]), asPub, ct);
}
// 알림 받는 사람: 승인된 직원 전부(대표 제외) + 지정한 사람
async function teamIds(admin: ReturnType<typeof createClient>, extra: string[]) {
  const { data } = await admin.from("profiles").select("id,role").eq("approved", true);
  return [...new Set([...extra.filter(Boolean), ...(data ?? []).filter((p: { role: string }) => p.role !== "owner").map((p: { id: string }) => p.id)])];
}

async function pushTo(admin: ReturnType<typeof createClient>, userId: string, payload: unknown) {
  const pub = Deno.env.get("VAPID_PUBLIC_KEY") ?? "", priv = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
  if (!pub || !priv) return 0;
  const subject = "mailto:" + (Deno.env.get("VAPID_EMAIL") ?? "admin@example.com");
  const { data: subs } = await admin.from("push_subs").select("id,sub").eq("user_id", userId);
  let sent = 0;
  for (const s of subs ?? []) {
    try {
      const r = await fetch(s.sub.endpoint, { method: "POST", headers: { Authorization: await vapidHeader(s.sub.endpoint, pub, priv, subject), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "high" }, body: await encryptPayload(s.sub, JSON.stringify(payload)) });
      if (r.ok) sent++; else if (r.status === 404 || r.status === 410) await admin.from("push_subs").delete().eq("id", s.id);
    } catch (_) { /* 다음 기기 */ }
  }
  return sent;
}

// ---------- 네이버 캘린더 (naver-cal과 같은 방식) ----------
const BASE = "https://caldav.calendar.naver.com";
const NID = Deno.env.get("NAVER_ID") ?? "", NPW = Deno.env.get("NAVER_APP_PW") ?? "", CAL_NAME = Deno.env.get("NAVER_CAL_NAME") ?? "우리끼리";
const AUTH = "Basic " + btoa(unescape(encodeURIComponent(NID + ":" + NPW)));
const abs = (h: string) => (h.startsWith("http") ? h : BASE + h);
const dec = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim();
const tag = (x: string, n: string) => { const m = new RegExp("<(?:[\\w-]+:)?" + n + "(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?" + n + ">", "i").exec(x); return m ? m[1] : ""; };
const hrefIn = (x: string) => dec(tag(x, "href"));
async function dav(method: string, url: string, body?: string, depth = "0", ctype = "application/xml; charset=utf-8") {
  const r = await fetch(url, { method, headers: { Authorization: AUTH, "Content-Type": ctype, Depth: depth }, body });
  return { status: r.status, text: await r.text() };
}
// 이 고객의 일정을 캘린더에서 모두 찾아 지움 (날짜 변경·취소 때 예전 일정이 남지 않게)
// 1) UID 검색 2) 기간 검색 3) 목록을 받아 하나씩 열어 보기 — 이 고객 UID 또는 "이름 님 방문"+연락처가 같은 일정만 지움
async function clearUid(href: string, uid: string, name = "", phone = "", deep = false) {
  const coll0 = href.replace(/[^/]+$/, "");
  const hrefs = new Set<string>();
  const diag: string[] = [];
  const unfold = (s: string) => dec(s).replace(/\r?\n[ \t]/g, "");
  const pd = (phone || "").replace(/\D/g, "");
  // 연락처 숫자가 일정 내용에 들어 있으면 이 고객 일정으로 봄 (네이버가 글자를 바꿔 저장해도 숫자는 남아서)
  // 이 고객 일정: UID가 같거나, 제목에 "이름 님 방문"이 있고 (연락처가 있으면) 연락처 숫자도 같음
  const titled = (d: string) => !!name && d.includes(name + " 님 방문");
  const mine = (d: string) => d.includes("UID:" + uid) || (titled(d) && (pd.length < 9 || d.replace(/\D/g, "").includes(pd)));
  let sample = "";
  const peek = (d: string) => { const u = (d.match(/UID:[^\r\n<]{0,60}/) || [""])[0]; const s = (d.match(/SUMMARY:[^\r\n<]{0,40}/) || [""])[0]; return (u + " " + s).trim() || d.replace(/\s+/g, " ").slice(0, 120); };
  const resps = (xml: string) => [...xml.matchAll(/<(?:[\w-]+:)?response[\s>][\s\S]*?<\/(?:[\w-]+:)?response>/gi)].map((m) => m[0]);
  const ymd = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "") + "T000000Z";
  const now = Date.now();
  const filters = [
    `<c:comp-filter name="VEVENT"><c:prop-filter name="UID"><c:text-match collation="i;octet">${uid}</c:text-match></c:prop-filter></c:comp-filter>`,
    `<c:comp-filter name="VEVENT"><c:time-range start="${ymd(new Date(now - 90 * 864e5))}" end="${ymd(new Date(now + 240 * 864e5))}"/></c:comp-filter>`,
  ];
  // 이 캘린더 + 계정의 다른 캘린더까지
  const colls = [coll0];
  for (const coll of colls) {
    for (const f of filters) {
      try {
        const r = await dav("REPORT", abs(coll), `<?xml version="1.0"?><c:calendar-query xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav"><d:prop><d:getetag/><c:calendar-data/></d:prop><c:filter><c:comp-filter name="VCALENDAR">${f}</c:comp-filter></c:filter></c:calendar-query>`, "1");
        const rs = resps(r.text);
        let hit = 0, ev = 0;
        for (const x of rs) { const d = unfold(x); if (d.includes("BEGIN:VEVENT")) ev++; if (mine(d)) { const h = hrefIn(x); if (h && !h.endsWith("/")) { hrefs.add(h); hit++; if (!sample) sample = "찾은것 " + peek(d); } } }
        if (coll === coll0) { diag.push("R" + r.status + "/" + rs.length + "/" + hit + "/ev" + ev); if (!sample && rs[0]) sample = "첫일정 " + peek(unfold(rs[0])); }
      } catch (e) { if (coll === coll0) diag.push("RERR"); }
    }
  }
  // 그래도 못 찾으면: 이 캘린더 목록을 받아 최근 바뀐 일정만 하나씩 열어 봄
  if (!hrefs.size && deep) {
    let total = 0, hit = 0, named = 0;
    for (const coll of colls) {
      try {
        const r = await dav("PROPFIND", abs(coll), `<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:getetag/></d:prop></d:propfind>`, "1");
        const items = resps(r.text).map((x) => hrefIn(x)).filter((x) => x && !x.endsWith("/")).slice(0, 1500);
        total += items.length;
        for (let i = 0; i < items.length; i += 15) {
          await Promise.all(items.slice(i, i + 15).map(async (x) => {
            try {
              const g = await dav("GET", abs(x));
              const d = unfold(g.text);
              if (titled(d)) { named++; if (!sample.startsWith("찾은것")) sample = "이름일치 " + peek(d); }
              if (g.status < 300 && mine(d)) { hrefs.add(x); hit++; sample = "찾은것 " + peek(d); }
            } catch (_) { /* 다음 */ }
          }));
        }
      } catch (_) { diag.push("PERR"); }
      if (hrefs.size) break;
    }
    diag.push("P" + colls.length + "캘린더/" + total + "개/이름" + named + "/찾음" + hit);
  }
  const found = hrefs.size;
  hrefs.add(href);
  const res: string[] = [];
  let gone = 0;
  for (const h of hrefs) {
    try { const r = await dav("DELETE", abs(h)); res.push(String(r.status)); if (r.status >= 200 && r.status < 300) gone++; }
    catch (e) { res.push("ERR"); }
  }
  return { found, gone, res: [...res, ...diag, "번호" + (pd ? "있음" : "없음"), sample.slice(0, 160)] };
}

async function calendarHref() {
  const p1 = `<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:current-user-principal/></d:prop></d:propfind>`;
  let r = await dav("PROPFIND", BASE + "/", p1);
  let principal = hrefIn(tag(r.text, "current-user-principal"));
  if (!principal) { r = await dav("PROPFIND", BASE + "/.well-known/caldav", p1); principal = hrefIn(tag(r.text, "current-user-principal")); }
  if (!principal) return "";
  const r2 = await dav("PROPFIND", abs(principal), `<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav"><d:prop><c:calendar-home-set/></d:prop></d:propfind>`);
  const home = hrefIn(tag(r2.text, "calendar-home-set"));
  if (!home) return "";
  const r3 = await dav("PROPFIND", abs(home), `<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:displayname/><d:resourcetype/></d:prop></d:propfind>`, "1");
  for (const m of r3.text.matchAll(/<(?:[\w-]+:)?response[\s>][\s\S]*?<\/(?:[\w-]+:)?response>/gi)) {
    const b = m[0];
    if (dec(tag(b, "displayname")).replace(/\s/g, "").includes(CAL_NAME.replace(/\s/g, ""))) return hrefIn(b);
  }
  return "";
}
const pad = (n: number) => String(n).padStart(2, "0");
const esc = (s: string) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const utc = (d: Date) => d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + "00Z";
function ics(c: Record<string, string>) {
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//hlounge-crm//KO", "BEGIN:VEVENT", "UID:" + c.id + "@hlounge-crm", "DTSTAMP:" + utc(new Date())];
  const [y, m, d] = c.visit_date.split("-").map(Number);
  if (c.visit_time) {
    const [hh, mm] = c.visit_time.split(":").map(Number);
    const s = new Date(Date.UTC(y, m - 1, d, hh - 9, mm));
    L.push("DTSTART:" + utc(s), "DTEND:" + utc(new Date(s.getTime() + 3600e3)), "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc(c.name + " 님 방문 30분 전"), "TRIGGER:-PT30M", "END:VALARM");
  } else {
    const n = new Date(Date.UTC(y, m - 1, d + 1));
    L.push("DTSTART;VALUE=DATE:" + c.visit_date.replace(/-/g, ""), "DTEND;VALUE=DATE:" + n.getUTCFullYear() + pad(n.getUTCMonth() + 1) + pad(n.getUTCDate()));
  }
  L.push("SUMMARY:" + esc("🏠 " + c.name + " 님 방문" + (c.site ? " · " + c.site : "")), "DESCRIPTION:" + esc(["연락처 " + c.phone, "고객이 예약 링크로 직접 예약", c.last_memo].filter(Boolean).join("\n")));
  if (c.site) L.push("LOCATION:" + esc(c.site + " 견본주택"));
  L.push("END:VEVENT", "END:VCALENDAR");
  return L.join("\r\n") + "\r\n";
}

// ---------- 요청 처리 ----------
type Admin = ReturnType<typeof createClient>;
async function findSite(admin: Admin, slug: string) {
  const k = nz(decodeURIComponent(slug));
  if (!k) return null;
  const { data: si } = await admin.from("site_info").select("site,mh_addr");
  // 새 현장도 자동: 고객관리에 고객이 한 명이라도 있는 현장이면 링크가 열림
  const { data: cs } = await admin.from("customers").select("site,grade").neq("site", "").order("created_at", { ascending: false }).limit(5000);
  const names: string[][] = [...HI.map((n) => [n, "하이엔드"]), ...LO.map((n) => [n, "일반"]), ...(si ?? []).map((x: { site: string }) => [x.site, ""])];
  for (const x of cs ?? []) if (x.site && !names.some(([n]) => n === x.site)) names.push([x.site, x.grade || ""]);
  let hit = names.find(([n]) => nz(n) === k) ?? names.find(([n]) => nz(n).includes(k) || (k.length >= 4 && k.includes(nz(n))));
  if (!hit) return null;
  const grade = hit[1] || (HI.includes(hit[0]) ? "하이엔드" : LO.includes(hit[0]) ? "일반" : "");
  const addr = (si ?? []).find((x: { site: string }) => x.site === hit![0])?.mh_addr ?? "";
  return { site: hit[0], grade, addr };
}
async function notifyAndCal(admin: Admin, c: Record<string, any>, payload: unknown) {
  const { data: own } = await admin.from("profiles").select("id").eq("role", "owner").eq("approved", true);
  const ids = new Set(await teamIds(admin, [c.owner_id, ...(own ?? []).map((x: { id: string }) => x.id)]));
  for (const id of ids) { try { await pushTo(admin, id, payload); } catch (_) { /* 다음 */ } }
  if (NID && NPW) {
    try {
      let href = c.naver_href;
      if (!href) { const cal = await calendarHref(); if (cal) href = (cal.endsWith("/") ? cal : cal + "/") + c.id + ".ics"; }
      if (href) {
        await clearUid(href, c.id + "@hlounge-crm", c.name, c.phone, true);
        const put = await dav("PUT", abs(href), ics(c), "0", "text/calendar; charset=utf-8");
        await admin.from("customers").update(put.status < 300 ? { naver_href: href, naver_status: "ok" } : { naver_status: "fail" }).eq("id", c.id);
      }
    } catch (_) { await admin.from("customers").update({ naver_status: "fail" }).eq("id", c.id); }
  }
}
function checkWhen(date: string, time: string, today: string, until: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today || date > until) return "날짜를 다시 골라 주세요";
  if (!okTime(time)) return "시간을 다시 골라 주세요";
  if (date === today) { const now = new Date(Date.now() + 9 * 3600e3); const [h, m] = time.split(":").map(Number); if (h * 60 + m < now.getUTCHours() * 60 + now.getUTCMinutes() + 30) return "지금부터 30분 이후 시간으로 골라 주세요"; }
  return "";
}
const recent = (c: Record<string, any>) => c.booked_by_link_at && Date.now() - new Date(c.booked_by_link_at).getTime() < 20e3;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SB_SECRET_KEY")!);
    const u = new URL(req.url);
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const today = todayKST(), until = addDays(today, 45);
    const base = { today, until, from_h: SLOT_FROM, to_h: SLOT_TO };
    const slug = String(body.site ?? u.searchParams.get("site") ?? "").trim().slice(0, 80);
    // 발렛 현장(더파크사이드)용 차량번호
    const car = String(body.car ?? "").replace(/\s+/g, " ").trim().slice(0, 20);
    const carTxt = car ? " · 🚗 차량 " + car : "";

    // ① 현장 링크
    if (slug) {
      const S = await findSite(admin, slug);
      if (!S) return json({ error: "현장을 찾지 못했어요" }, 404);
      if (req.method === "GET") return json({ mode: "site", site: S.site, addr: S.addr, ...base });
      if (req.method !== "POST") return json({ error: "method" }, 405);
      if (body.botcheck) return json({ ok: true });
      const name = String(body.name ?? "").trim().slice(0, 30);
      const phone = fmtPhone(String(body.phone ?? ""));
      if (!name) return json({ error: "성함을 입력해 주세요" }, 400);
      if (!/^01\d-\d{3,4}-\d{4}$/.test(phone)) return json({ error: "휴대폰 번호를 다시 확인해 주세요" }, 400);
      const date = String(body.date ?? ""), time = String(body.time ?? "");
      const bad = checkWhen(date, time, today, until);
      if (bad) return json({ error: bad }, 400);

      const { data: same } = await admin.from("customers").select("*").eq("phone", phone).order("updated_at", { ascending: false }).limit(20);
      let c = (same ?? []).find((x: { site: string }) => x.site === S.site) ?? (same ?? [])[0] ?? null;
      const nowIso = new Date().toISOString();
      let isNew = false, changed = false;
      if (c) {
        if (recent(c)) return json({ error: "잠시 후 다시 시도해 주세요" }, 429);
        changed = c.stage === "방문예약" && !!c.visit_date && c.visit_date >= today;
        const memo = "🔗 고객이 예약 링크로 " + (changed ? "일정 변경 " + kDate(c.visit_date) + (c.visit_time ? " " + c.visit_time : "") + " → " : "방문예약 ") + kDate(date) + " " + time + (c.site !== S.site ? " (" + S.site + ")" : "") + carTxt;
        const patch: Record<string, unknown> = { stage: "방문예약", visit_date: date, visit_time: time, visited_at: null, updated_at: nowIso, booked_by_link_at: nowIso, last_memo: memo };
        if (/이름\s*미상/.test(c.name || "") || !c.name) patch.name = name;
        if (!c.site) { patch.site = S.site; patch.grade = S.grade; }
        const { data: up, error } = await admin.from("customers").update(patch).eq("id", c.id).select("*").single();
        if (error) return json({ error: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" }, 500);
        await admin.from("notes").insert({ customer_id: c.id, kind: "vplan", body: memo, author_id: c.owner_id });
        c = up;
      } else {
        const { data: owner } = await admin.from("profiles").select("id").eq("role", "owner").eq("approved", true).limit(1).single();
        if (!owner) return json({ error: "잠시 후 다시 시도해 주세요" }, 500);
        const memo = "🔗 예약 링크로 신규 방문예약 " + kDate(date) + " " + time + carTxt;
        const { data: ins, error } = await admin.from("customers").insert({
          owner_id: owner.id, created_by: owner.id, name, phone, grade: S.grade, site: S.site, birth: "", addr: "",
          stage: "방문예약", visit_date: date, visit_time: time, heat: "", last_memo: memo, booked_by_link_at: nowIso,
          todo: "예약 링크 신규 · 배정해 주세요", todo_at: nowIso,
        }).select("*").single();
        if (error) return json({ error: "저장하지 못했어요. 잠시 후 다시 시도해 주세요" }, 500);
        await admin.from("notes").insert({ customer_id: ins.id, kind: "vplan", body: memo, author_id: owner.id });
        c = ins; isNew = true;
      }
      const { data: o } = await admin.from("profiles").select("name,phone").eq("id", c!.owner_id).maybeSingle();
      await notifyAndCal(admin, c!, {
        title: "📅 " + (isNew ? "신규 방문예약" : changed ? "예약 변경" : "방문예약") + " · " + name + " · " + S.site,
        body: kDate(date) + " " + time + " · " + phone + carTxt + (isNew ? " · 배정해 주세요" : " · 고객이 링크로 " + (changed ? "변경" : "예약")),
        url: "./",
      });
      return json({ ok: true, mode: "site", site: S.site, addr: S.addr, name, staff: isNew ? "" : o?.name || "", staff_phone: isNew ? "" : o?.phone || "", visit_date: date, visit_time: time, changed, ...base });
    }

    // ② 고객 전용 링크
    const t = String(body.t ?? u.searchParams.get("t") ?? "").trim();
    if (!/^[0-9a-f]{8}([0-9a-f]{8})?$/.test(t)) return json({ error: "링크가 올바르지 않아요" }, 404);
    const { data: rows } = t.length === 16
      ? await admin.from("customers").select("*").eq("book_token", t).limit(1)
      : await admin.from("customers").select("*").like("book_token", t + "%").limit(2);
    const c = rows && rows.length === 1 ? rows[0] : null;
    if (!c) return json({ error: "링크가 만료되었거나 없는 예약이에요" }, 404);
    const { data: o } = await admin.from("profiles").select("name,phone").eq("id", c.owner_id).maybeSingle();
    const { data: si } = c.site ? await admin.from("site_info").select("mh_addr").eq("site", c.site).maybeSingle() : { data: null };
    const info = {
      mode: "token", name: !c.name || /이름\s*미상/.test(c.name) ? "" : c.name, site: c.site || "", staff: o?.name || "", staff_phone: o?.phone || "", addr: si?.mh_addr || "",
      visit_date: c.stage === "방문예약" && c.visit_date && c.visit_date >= today ? c.visit_date : "",
      visit_time: c.stage === "방문예약" ? c.visit_time || "" : "", ...base,
    };
    if (req.method === "GET") return json(info);
    if (req.method !== "POST") return json({ error: "method" }, 405);
    const date = String(body.date ?? ""), time = String(body.time ?? "");
    const bad = checkWhen(date, time, today, until);
    if (bad) return json({ error: bad }, 400);
    if (recent(c)) return json({ error: "잠시 후 다시 시도해 주세요" }, 429);
    const changed = !!info.visit_date;
    if (info.visit_date === date && info.visit_time === time && !car) return json({ ok: true, ...info });
    const nowIso = new Date().toISOString();
    const memo = (changed ? "🔗 고객이 예약 링크로 일정 변경 " + kDate(info.visit_date) + (info.visit_time ? " " + info.visit_time : "") + " → " : "🔗 고객이 예약 링크로 방문예약 ") + kDate(date) + " " + time + carTxt;
    const { data: up, error } = await admin.from("customers").update({
      stage: "방문예약", visit_date: date, visit_time: time, visited_at: null, updated_at: nowIso, booked_by_link_at: nowIso, last_memo: memo,
    }).eq("id", c.id).select("*").single();
    if (error) return json({ error: "저장하지 못했어요. 담당자에게 연락 부탁드려요" }, 500);
    await admin.from("notes").insert({ customer_id: c.id, kind: "vplan", body: memo, author_id: c.owner_id });
    await notifyAndCal(admin, up, { title: "📅 " + (changed ? "예약 변경" : "방문예약") + " · " + (c.name || "고객") + (c.site ? " · " + c.site : ""), body: kDate(date) + " " + time + carTxt + " · 고객이 링크로 " + (changed ? "변경" : "예약") + "했어요", url: "./" });
    return json({ ok: true, ...info, visit_date: date, visit_time: time, changed });
  } catch (e) {
    return json({ error: String((e as Error)?.message ?? e) }, 500);
  }
});
