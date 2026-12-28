// 방문예약을 네이버 공유 캘린더("우리끼리 스케줄")에 자동으로 넣고, 바뀌면 고치고, 취소되면 지우는 기능
// Supabase → Edge Functions → 함수 이름: naver-cal
// 필요한 비밀값(Secrets): NAVER_ID, NAVER_APP_PW, (선택) NAVER_CAL_NAME
import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const BASE = "https://caldav.calendar.naver.com";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const ID = Deno.env.get("NAVER_ID") ?? "";
const PW = Deno.env.get("NAVER_APP_PW") ?? "";
const CAL_NAME = Deno.env.get("NAVER_CAL_NAME") ?? "우리끼리";
const AUTH = "Basic " + btoa(unescape(encodeURIComponent(ID + ":" + PW)));

const abs = (href: string) => (href.startsWith("http") ? href : BASE + href);
const dec = (s: string) =>
  s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim();
const tag = (xml: string, name: string) => {
  const m = new RegExp("<(?:[\\w-]+:)?" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?" + name + ">", "i").exec(xml);
  return m ? m[1] : "";
};
const hrefIn = (xml: string) => dec(tag(xml, "href"));

async function dav(method: string, url: string, body?: string, depth = "0", ctype = "application/xml; charset=utf-8") {
  const r = await fetch(url, {
    method,
    headers: { Authorization: AUTH, "Content-Type": ctype, Depth: depth },
    body,
    redirect: "follow",
  });
  return { status: r.status, text: await r.text(), r };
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
  try { for (const c of await calendars()) { const x = c.href.endsWith("/") ? c.href : c.href + "/"; if (!colls.includes(x)) colls.push(x); } } catch (_) { /* 그대로 */ }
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

async function calendars() {
  const p1 = `<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:current-user-principal/></d:prop></d:propfind>`;
  let res = await dav("PROPFIND", BASE + "/", p1);
  if (res.status === 401) throw new Error("네이버 아이디나 앱 비밀번호가 맞지 않아요");
  let principal = hrefIn(tag(res.text, "current-user-principal"));
  if (!principal) {
    res = await dav("PROPFIND", BASE + "/.well-known/caldav", p1);
    principal = hrefIn(tag(res.text, "current-user-principal"));
  }
  if (!principal) throw new Error("네이버 캘린더 계정을 찾지 못했어요 (" + res.status + ")");
  const p2 = `<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav"><d:prop><c:calendar-home-set/></d:prop></d:propfind>`;
  const r2 = await dav("PROPFIND", abs(principal), p2);
  const home = hrefIn(tag(r2.text, "calendar-home-set"));
  if (!home) throw new Error("네이버 캘린더 목록 위치를 찾지 못했어요 (" + r2.status + ")");
  const p3 = `<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav"><d:prop><d:displayname/><d:resourcetype/></d:prop></d:propfind>`;
  const r3 = await dav("PROPFIND", abs(home), p3, "1");
  const out: { name: string; href: string }[] = [];
  for (const m of r3.text.matchAll(/<(?:[\w-]+:)?response[\s>][\s\S]*?<\/(?:[\w-]+:)?response>/gi)) {
    const block = m[0];
    if (!/calendar\s*\/?>/i.test(tag(block, "resourcetype")) && !/<(?:[\w-]+:)?calendar\b/i.test(block)) continue;
    out.push({ name: dec(tag(block, "displayname")), href: hrefIn(block) });
  }
  return out;
}

const pad = (n: number) => String(n).padStart(2, "0");
const esc = (s: string) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
function utc(d: Date) {
  return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + "00Z";
}
function ics(c: Record<string, string>, owner: string) {
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//hlounge-crm//KO", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    "UID:" + c.id + "@hlounge-crm", "DTSTAMP:" + utc(new Date())];
  const [y, m, d] = c.visit_date.split("-").map(Number);
  if (c.visit_time) {
    const [hh, mm] = c.visit_time.split(":").map(Number);
    const start = new Date(Date.UTC(y, m - 1, d, hh - 9, mm)); // 한국시간 → UTC
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    L.push("DTSTART:" + utc(start), "DTEND:" + utc(end));
    L.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc(c.name + " 님 방문 30분 전"), "TRIGGER:-PT30M", "END:VALARM");
  } else {
    const n = new Date(Date.UTC(y, m - 1, d + 1));
    L.push("DTSTART;VALUE=DATE:" + c.visit_date.replace(/-/g, ""),
      "DTEND;VALUE=DATE:" + n.getUTCFullYear() + pad(n.getUTCMonth() + 1) + pad(n.getUTCDate()));
  }
  const done = !!c.visited_at && c.stage !== "방문예약";
  const title = (done ? "✅ " : "🏠 ") + c.name + (done ? " 님 방문완료" : " 님 방문") + (c.site ? " · " + c.site : "");
  const desc = [c.phone && "연락처 " + c.phone, c.grade && "분류 " + c.grade, c.heat && "감도 " + c.heat, owner && "담당 " + owner,
    c.last_memo && "메모 " + c.last_memo].filter(Boolean).join("\n");
  L.push("SUMMARY:" + esc(title), "DESCRIPTION:" + esc(desc), c.site ? "LOCATION:" + esc(c.site + " 견본주택") : "", "END:VEVENT", "END:VCALENDAR");
  return L.filter(Boolean).join("\r\n") + "\r\n";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    if (!ID || !PW) return json({ error: "네이버 아이디/앱 비밀번호가 설정되지 않았어요" }, 500);
    const url = Deno.env.get("SUPABASE_URL")!;
    const svc = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SB_SECRET_KEY")!;
    const admin = createClient(url, svc);
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = await admin.auth.getUser(token);
    if (!u?.user) return json({ error: "login" }, 401);
    const { data: me } = await admin.from("profiles").select("approved").eq("id", u.user.id).single();
    if (!me?.approved) return json({ error: "not approved" }, 403);

    const { action, customer_id } = await req.json();
    if (action === "list") return json({ calendars: await calendars() });

    // 네이버 캘린더에서 직접 바꾼 방문 일정 → 고객관리에 반영 (양방향)
    if (action === "pull") {
      const cals = await calendars();
      const cal = cals.find((x) => x.name.replace(/\s/g, "").includes(CAL_NAME.replace(/\s/g, "")));
      if (!cal) return json({ error: "calendar" }, 404);
      const coll = cal.href.endsWith("/") ? cal.href : cal.href + "/";
      const pf = await dav("PROPFIND", abs(coll), `<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:getetag/></d:prop></d:propfind>`, "1");
      const items = [...pf.text.matchAll(/<(?:[\w-]+:)?response[\s>][\s\S]*?<\/(?:[\w-]+:)?response>/gi)].map((m) => hrefIn(m[0])).filter((x) => x && !x.endsWith("/")).slice(0, 1500);
      const unfold = (s: string) => dec(s).replace(/\r?\n[ \t]/g, "");
      const p2 = (n: number) => String(n).padStart(2, "0");
      type Ev = { href: string; date: string; time: string; mod: number; dup?: boolean };
      const evs = new Map<string, Ev>();
      for (let i = 0; i < items.length; i += 15) {
        await Promise.all(items.slice(i, i + 15).map(async (h) => {
          try {
            const g = await dav("GET", abs(h));
            if (g.status >= 300) return;
            const d = unfold(g.text);
            const um = d.match(/UID:([0-9a-f-]{36})@hlounge-crm/i);
            if (!um) return;
            const sm = d.match(/DTSTART([^:\r\n]*):(\d{8})(?:T(\d{2})(\d{2})\d{0,2}(Z?))?/);
            if (!sm) return;
            let date = sm[2].slice(0, 4) + "-" + sm[2].slice(4, 6) + "-" + sm[2].slice(6, 8), time = "";
            if (sm[3]) {
              if (sm[5] === "Z") { // UTC → 한국 시간
                const t = new Date(Date.UTC(+sm[2].slice(0, 4), +sm[2].slice(4, 6) - 1, +sm[2].slice(6, 8), +sm[3], +sm[4]) + 9 * 3600e3);
                date = t.getUTCFullYear() + "-" + p2(t.getUTCMonth() + 1) + "-" + p2(t.getUTCDate()); time = p2(t.getUTCHours()) + ":" + p2(t.getUTCMinutes());
              } else time = sm[3] + ":" + sm[4];
            }
            const lm = d.match(/LAST-MODIFIED:(\d{8})T(\d{6})Z/);
            const mod = lm ? Date.UTC(+lm[1].slice(0, 4), +lm[1].slice(4, 6) - 1, +lm[1].slice(6, 8), +lm[2].slice(0, 2), +lm[2].slice(2, 4), +lm[2].slice(4, 6)) : 0;
            const id = um[1].toLowerCase(), prev = evs.get(id);
            // 같은 고객 일정이 여러 개면(날짜가 다르면) 어느 게 맞는지 몰라서 건너뜀
            if (prev && (prev.date !== date || prev.time !== time) && !(mod && prev.mod && mod !== prev.mod)) { prev.dup = true; return; }
            if (!prev || mod > prev.mod) evs.set(id, { href: h, date, time, mod, dup: prev?.dup });
          } catch (_) { /* 다음 */ }
        }));
      }
      if (!evs.size) return json({ ok: true, changed: 0, seen: 0 });
      const { data: cs } = await admin.from("customers").select("id,name,stage,visit_date,visit_time,updated_at").in("id", [...evs.keys()]);
      let changed = 0;
      for (const c of cs ?? []) {
        const e = evs.get(c.id)!;
        if (c.stage !== "방문예약" || e.dup) continue;
        if ((c.visit_date || "") === e.date && (c.visit_time || "") === e.time) continue;
        const up = Date.parse(c.updated_at || "") || 0;
        if (Date.now() - up < 5 * 60e3) continue; // 방금 앱에서 바꾼 고객은 건드리지 않음
        if (e.mod && e.mod < up) continue; // 앱 쪽이 더 최근
        await admin.from("customers").update({ visit_date: e.date, visit_time: e.time, naver_href: e.href, naver_status: "ok" }).eq("id", c.id);
        await admin.from("notes").insert({ customer_id: c.id, kind: "memo", body: "📅 네이버 캘린더에서 일정 변경: " + (c.visit_date || "미정") + (c.visit_time ? " " + c.visit_time : "") + " → " + e.date + (e.time ? " " + e.time : "") });
        changed++;
      }
      return json({ ok: true, changed, seen: evs.size });
    }

    const { data: c } = await admin.from("customers").select("*").eq("id", customer_id).single();
    if (!c) return json({ error: "customer" }, 404);

    let href = c.naver_href;
    if (!href) {
      const cals = await calendars();
      const cal = cals.find((x) => x.name.replace(/\s/g, "").includes(CAL_NAME.replace(/\s/g, "")));
      if (!cal) return json({ error: "'" + CAL_NAME + "' 캘린더를 찾지 못했어요", calendars: cals.map((x) => x.name) }, 404);
      href = (cal.href.endsWith("/") ? cal.href : cal.href + "/") + c.id + ".ics";
    }

    // 취소·삭제·방문예약 아님 → 이 고객 일정을 모두 지움 (주소가 저장 안 된 일정도 찾아서)
    // 방문 완료한 고객은 캘린더에 그대로 남김 (✅ 방문완료로 표시)
    const done = !!c.visited_at && c.stage !== "방문예약";
    if (done && !c.visit_date) return json({ ok: true, kept: true });
    if (action === "delete" || (!done && (c.stage !== "방문예약" || !c.visit_date))) {
      const r = await clearUid(href, c.id + "@hlounge-crm", c.name, c.phone, true);
      await admin.from("customers").update({ naver_href: "", naver_status: "" }).eq("id", c.id);
      return json({ ok: true, removed: r.gone, found: r.found, res: r.res });
    }
    const { data: o } = await admin.from("profiles").select("name").eq("id", c.owner_id).single();
    await clearUid(href, c.id + "@hlounge-crm", c.name, c.phone, true);
    const put = await dav("PUT", abs(href), ics(c, o?.name ?? ""), "0", "text/calendar; charset=utf-8");
    if (put.status >= 300) {
      await admin.from("customers").update({ naver_status: "fail" }).eq("id", c.id);
      return json({ error: "네이버에 저장하지 못했어요 (" + put.status + ")", detail: put.text.slice(0, 300) }, 502);
    }
    await admin.from("customers").update({ naver_href: href, naver_status: "ok" }).eq("id", c.id);
    return json({ ok: true });
  } catch (e) {
    return json({ error: String((e as Error)?.message ?? e) }, 500);
  }
});
