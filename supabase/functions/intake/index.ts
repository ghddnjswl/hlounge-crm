// 홈페이지 상담신청(방문예약·관심고객)을 고객관리에 자동으로 넣는 기능
// Supabase → Edge Functions → 함수 이름: intake  (Verify JWT 끄기)
// 홈페이지 form.js가 신청 내용을 그대로 보내 줍니다. 대표 계정 담당으로 들어가고,
// 대표 휴대폰 알림 + 방문예약이면 네이버 "우리끼리 스케줄"에도 등록합니다.
import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const HI = ["코르디아 용산","더파크사이드 서울","상지카일룸 밤섬 석경","더파크사이드 스위트","에테르노 용산","르엘 어퍼하우스","에테르노 압구정","포제스 한강","보스크 남산","라브르27","세레노 삼성","아페르 파크","더 갤러리832","브라이튼 N40","앙사나 레지던스 여의도"];
const LO = ["목동 윤슬 자이","의정부역 펠리스타워 양우내안애","옥정중앙역 디에트르","더샵 퍼스트월드 서울","향남역 그로브 스위첸","힐스테이트 송파더그리드","제일풍경채 포에듀","상동역 롯데캐슬 시그니처","아크메르 동탄","더샵 분당하이스트","회천 대광로제비앙 모아엘가","덕계역 지웰 엘리움","구리 센트레빌 인더포레 단지내상가","왕십리역 어반홈스","파크로쉬 서울원","중화역 라온프라이빗 센트로","평택 고덕 우미린 더 프리미어","부천역 에피트 어바닉","이천 휴먼빌 클래스원","산곡역 자이힐스테이트&하늘채","한강 푸르지오 리버프론트","더샵 여주역더퍼스트","경기광주역 롯데캐슬 시그니처 2단지","고촌센트럴자이","호반써밋 에디션 위례","화성 향남 롯데캐슬 시그니처","의정부역 센트럴 아이파크 2단지"];
const nz = (s: string) => String(s || "").replace(/[\s\-·()]/g, "").toLowerCase();
function matchSite(raw: string) {
  const r = nz(raw);
  if (!r) return { site: "", grade: "" };
  for (const [list, g] of [[HI, "하이엔드"], [LO, "일반"]] as const) {
    for (const n of list) { const k = nz(n); if (r.includes(k) || k.includes(r)) return { site: n, grade: g }; }
  }
  return { site: String(raw).trim(), grade: "" };
}
// "12월 5일 15시" → { date: "2026-12-05", time: "15:00" }
function parseWhen(s: string) {
  const m = /(\d{1,2})\s*월\s*(\d{1,2})\s*일(?:\s*(\d{1,2})\s*시(?:\s*(\d{1,2})\s*분)?)?/.exec(String(s || ""));
  if (!m) return { date: null as string | null, time: "" };
  const now = new Date(Date.now() + 9 * 3600e3); // 한국시간
  let y = now.getUTCFullYear();
  const mo = +m[1], d = +m[2];
  if (mo < now.getUTCMonth() + 1 - 2) y++; // 두 달 넘게 지난 달이면 내년 예약
  const pad = (n: number) => String(n).padStart(2, "0");
  return { date: y + "-" + pad(mo) + "-" + pad(d), time: m[3] ? pad(+m[3]) + ":" + pad(m[4] ? +m[4] : 0) : "" };
}
const fmtPhone = (v: string) => String(v || "").replace(/\D/g, "").replace(/^(\d{3})(\d{3,4})(\d{4})$/, "$1-$2-$3");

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
  L.push("SUMMARY:" + esc("🏠 " + c.name + " 님 방문" + (c.site ? " · " + c.site : "")), "DESCRIPTION:" + esc(["연락처 " + c.phone, "홈페이지 방문예약", c.last_memo].filter(Boolean).join("\n")));
  if (c.site) L.push("LOCATION:" + esc(c.site + " 견본주택"));
  L.push("END:VEVENT", "END:VCALENDAR");
  return L.join("\r\n") + "\r\n";
}

// ---------- 요청 처리 ----------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const raw = await req.text();
    if (raw.length > 20000) return json({ error: "too large" }, 413);
    const f = JSON.parse(raw) as Record<string, string>;
    const name = String(f["이름"] ?? "").trim().slice(0, 40);
    const phone = fmtPhone(f["휴대폰번호"] ?? f["연락처"] ?? "");
    if (!name || !/^01\d-\d{3,4}-\d{4}$/.test(phone)) return json({ error: "이름·연락처 확인" }, 400);
    if (f.botcheck) return json({ ok: true });

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SB_SECRET_KEY")!);
    const { data: owner } = await admin.from("profiles").select("id").eq("role", "owner").eq("approved", true).limit(1).single();
    if (!owner) return json({ error: "no owner" }, 500);

    const type = String(f["신청유형"] ?? "").trim();
    const visit = type.includes("방문");
    const when = visit ? parseWhen(f["방문희망일시"] ?? "") : { date: null, time: "" };
    const { site, grade } = matchSite(f["현장"] ?? f.from_name ?? "");
    const birth = String(f["생년월일"] ?? "").replace(/\D/g, "").slice(-6);
    const memo = ["[홈페이지 " + (type || "신청") + "]", f["관심평형"] && f["관심평형"] !== "-" ? "관심평형 " + f["관심평형"] : "",
      f["방문희망일시"] ? "방문희망 " + f["방문희망일시"] : "", f["방문목적"] ? "목적 " + f["방문목적"] : "",
      f["문의사항"] && f["문의사항"] !== "-" ? "문의 " + f["문의사항"] : ""].filter(Boolean).join(" · ").slice(0, 500);

    // 같은 번호가 10분 안에 또 들어오면 중복으로 보고 건너뜀
    const since = new Date(Date.now() - 10 * 60e3).toISOString();
    const { data: dup } = await admin.from("customers").select("id").eq("phone", phone).gte("created_at", since).limit(1);
    if (dup && dup.length) return json({ ok: true, duplicate: true });

    const row = {
      owner_id: owner.id, created_by: owner.id, name, phone, grade, site, birth, addr: String(f["거주지역"] ?? "").trim().slice(0, 60),
      stage: visit && when.date ? "방문예약" : "관심고객", visit_date: visit ? when.date : null, visit_time: visit ? when.time : "",
      heat: "", last_memo: memo, todo: "홈페이지 신청 · 배정해 주세요", todo_at: new Date().toISOString(),
    };
    const { data: c, error } = await admin.from("customers").insert(row).select("*").single();
    if (error) return json({ error: error.message }, 500);
    await admin.from("notes").insert({ customer_id: c.id, kind: "memo", body: memo + (f["페이지"] ? " · " + f["페이지"] : ""), author_id: owner.id });

    // 대표 + 직원 전부 휴대폰 알림
    const whenTxt = c.visit_date ? (+c.visit_date.slice(5, 7)) + "/" + (+c.visit_date.slice(8, 10)) + (c.visit_time ? " " + c.visit_time : "") : "";
    const newPay = {
      title: "📥 새 " + (visit ? "방문예약" : "상담신청") + (site ? " · " + site : ""),
      body: [name, phone, whenTxt].filter(Boolean).join(" · "),
      url: "./",
    };
    for (const id of await teamIds(admin, [owner.id])) { try { await pushTo(admin, id, newPay); } catch (_) { /* 다음 */ } }

    // 네이버 우리끼리 스케줄
    if (c.stage === "방문예약" && c.visit_date && NID && NPW) {
      try {
        const cal = await calendarHref();
        if (cal) {
          const href = (cal.endsWith("/") ? cal : cal + "/") + c.id + ".ics";
          const put = await dav("PUT", abs(href), ics(c), "0", "text/calendar; charset=utf-8");
          await admin.from("customers").update(put.status < 300 ? { naver_href: href, naver_status: "ok" } : { naver_status: "fail" }).eq("id", c.id);
        }
      } catch (_) {
        await admin.from("customers").update({ naver_status: "fail" }).eq("id", c.id);
      }
    }
    return json({ ok: true });
  } catch (e) {
    return json({ error: String((e as Error)?.message ?? e) }, 500);
  }
});
