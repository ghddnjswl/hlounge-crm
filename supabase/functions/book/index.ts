// 고객 전용 방문예약 링크 (book.html)가 부르는 기능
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
  L.push("SUMMARY:" + esc("🏠 " + c.name + " 님 방문" + (c.site ? " · " + c.site : "")), "DESCRIPTION:" + esc(["연락처 " + c.phone, "고객이 예약 링크로 직접 예약", c.last_memo].filter(Boolean).join("\n")));
  if (c.site) L.push("LOCATION:" + esc(c.site + " 견본주택"));
  L.push("END:VEVENT", "END:VCALENDAR");
  return L.join("\r\n") + "\r\n";
}

// ---------- 요청 처리 ----------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SB_SECRET_KEY")!);
    const u = new URL(req.url);
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const t = String(body.t ?? u.searchParams.get("t") ?? "").trim();
    if (!/^[0-9a-f]{8}([0-9a-f]{8})?$/.test(t)) return json({ error: "링크가 올바르지 않아요" }, 404);
    // 짧은 링크(앞 8자리)도 받음 · 겹치는 고객이 있으면 열지 않음
    const { data: rows } = t.length === 16
      ? await admin.from("customers").select("*").eq("book_token", t).limit(1)
      : await admin.from("customers").select("*").like("book_token", t + "%").limit(2);
    const c = rows && rows.length === 1 ? rows[0] : null;
    if (!c) return json({ error: "링크가 만료되었거나 없는 예약이에요" }, 404);
    const { data: o } = await admin.from("profiles").select("name,phone").eq("id", c.owner_id).maybeSingle();
    const { data: si } = c.site ? await admin.from("site_info").select("mh_addr").eq("site", c.site).maybeSingle() : { data: null };
    const nm = !c.name || /이름\s*미상/.test(c.name) ? "" : c.name;
    const today = todayKST();
    const info = {
      name: nm, site: c.site || "", staff: o?.name || "", staff_phone: o?.phone || "", addr: si?.mh_addr || "",
      visit_date: c.stage === "방문예약" && c.visit_date && c.visit_date >= today ? c.visit_date : "",
      visit_time: c.stage === "방문예약" ? c.visit_time || "" : "", today, until: addDays(today, 45), from_h: SLOT_FROM, to_h: SLOT_TO,
    };
    if (req.method === "GET") return json(info);
    if (req.method !== "POST") return json({ error: "method" }, 405);

    const date = String(body.date ?? ""), time = String(body.time ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today || date > info.until) return json({ error: "날짜를 다시 골라 주세요" }, 400);
    if (!okTime(time)) return json({ error: "시간을 다시 골라 주세요" }, 400);
    if (date === today) { const now = new Date(Date.now() + 9 * 3600e3); const [h, m] = time.split(":").map(Number); if (h * 60 + m < now.getUTCHours() * 60 + now.getUTCMinutes() + 30) return json({ error: "지금부터 30분 이후 시간으로 골라 주세요" }, 400); }
    if (c.booked_by_link_at && Date.now() - new Date(c.booked_by_link_at).getTime() < 20e3) return json({ error: "잠시 후 다시 시도해 주세요" }, 429);
    const changed = !!info.visit_date;
    if (info.visit_date === date && info.visit_time === time) return json({ ok: true, ...info });

    const nowIso = new Date().toISOString();
    const memo = (changed ? "🔗 고객이 예약 링크로 일정 변경 " + kDate(info.visit_date) + (info.visit_time ? " " + info.visit_time : "") + " → " : "🔗 고객이 예약 링크로 방문예약 ") + kDate(date) + " " + time;
    const { data: up, error } = await admin.from("customers").update({
      stage: "방문예약", visit_date: date, visit_time: time, visited_at: null, updated_at: nowIso, booked_by_link_at: nowIso, last_memo: memo,
    }).eq("id", c.id).select("*").single();
    if (error) return json({ error: "저장하지 못했어요. 담당자에게 연락 부탁드려요" }, 500);
    await admin.from("notes").insert({ customer_id: c.id, kind: "vplan", body: memo, author_id: c.owner_id });

    // 담당자 + 대표 알림
    const payload = { title: "📅 " + (changed ? "예약 변경" : "방문예약") + " · " + (c.name || "고객") + (c.site ? " · " + c.site : ""), body: kDate(date) + " " + time + " · 고객이 링크로 " + (changed ? "변경" : "예약") + "했어요", url: "./" };
    const { data: own } = await admin.from("profiles").select("id").eq("role", "owner").eq("approved", true);
    const ids = new Set([c.owner_id, ...(own ?? []).map((x: { id: string }) => x.id)]);
    for (const id of ids) { try { await pushTo(admin, id, payload); } catch (_) { /* 다음 */ } }

    // 네이버 우리끼리 캘린더
    if (NID && NPW) {
      try {
        let href = up.naver_href;
        if (!href) { const cal = await calendarHref(); if (cal) href = (cal.endsWith("/") ? cal : cal + "/") + c.id + ".ics"; }
        if (href) {
          const put = await dav("PUT", abs(href), ics(up), "0", "text/calendar; charset=utf-8");
          await admin.from("customers").update(put.status < 300 ? { naver_href: href, naver_status: "ok" } : { naver_status: "fail" }).eq("id", c.id);
        }
      } catch (_) { await admin.from("customers").update({ naver_status: "fail" }).eq("id", c.id); }
    }
    return json({ ok: true, ...info, visit_date: date, visit_time: time });
  } catch (e) {
    return json({ error: String((e as Error)?.message ?? e) }, 500);
  }
});
