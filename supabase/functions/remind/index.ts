// 콜 알림: 5분마다 깨어나서, 시간이 된 "다시 전화할 날"을 담당자 휴대폰으로 알려 줌
// 통화 메모를 남기거나 날짜를 바꿀 때까지 30분마다 다시 알림 (최대 3번)
// + 매일 아침 8시 50분쯤 "오늘 콜 N명 · 방문 M명" 요약
// Supabase → Edge Functions → 함수 이름: remind  (Verify JWT 끄기)
// 누가 불러도 '시간이 된 알림'만 한 번씩 보내므로 따로 비밀번호가 필요 없어요.
import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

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


// ---------- 요청 처리 ----------
Deno.serve(async () => {
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SB_SECRET_KEY")!);
    const kst = new Date(Date.now() + 9 * 3600e3);
    const pad = (n: number) => String(n).padStart(2, "0");
    const today = kst.getUTCFullYear() + "-" + pad(kst.getUTCMonth() + 1) + "-" + pad(kst.getUTCDate());
    const nowMin = kst.getUTCHours() * 60 + kst.getUTCMinutes();
    let sent = 0;

    // 1) 시간이 된 콜 (10분 전부터). 시간 없는 콜은 그날 오전 9시에.
    const MAX = 3, GAP_MIN = 30;
    const { data: due } = await admin.from("customers").select("id,owner_id,name,phone,site,call_date,call_time,last_memo,call_notified_at,call_alerts")
      .lte("call_date", today).lt("call_alerts", MAX).limit(300);
    for (const c of due ?? []) {
      const n = c.call_alerts ?? 0;
      let ready: boolean;
      if (n === 0) {
        ready = c.call_date < today;
        if (c.call_date === today) {
          const t = c.call_time ? (+c.call_time.slice(0, 2)) * 60 + (+c.call_time.slice(3, 5)) : 9 * 60;
          ready = nowMin >= t - 10;
        }
      } else {
        ready = !c.call_notified_at || Date.now() - new Date(c.call_notified_at).getTime() >= GAP_MIN * 60e3;
      }
      if (!ready) continue;
      // 밤 10시 ~ 아침 8시에는 다시 울리지 않음
      if (n > 0 && (nowMin >= 22 * 60 || nowMin < 8 * 60)) continue;
      const late = c.call_date < today;
      const title = n === 0
        ? (late ? "⏰ 놓친 콜 · " : "📞 콜 할 시간 · ") + c.name + (c.call_time && !late ? " (" + c.call_time + ")" : "")
        : "⏰ 아직 콜 안 함 · " + c.name + " (" + (n + 1) + "/" + MAX + ")";
      const callPay = { title, body: [c.phone, c.site, c.last_memo].filter(Boolean).join(" · ").slice(0, 120), url: "./" };
      for (const id of await teamIds(admin, [c.owner_id])) { try { sent += await pushTo(admin, id, callPay); } catch (_) { /* 다음 */ } }
      await admin.from("customers").update({ call_notified_at: new Date().toISOString(), call_alerts: n + 1 }).eq("id", c.id);
    }

    // 2) 아침 요약 (8:45 ~ 9:30 사이 첫 실행에 한 번)
    if (nowMin >= 8 * 60 + 45 && nowMin <= 9 * 60 + 30) {
      const { data: staff } = await admin.from("profiles").select("id").eq("approved", true);
      for (const p of staff ?? []) {
        const { error } = await admin.from("digest_log").insert({ day: today, user_id: p.id });
        if (error) continue; // 오늘 이미 보냄
        const { data: cs } = await admin.from("customers").select("call_date,visit_date,stage,todo").eq("owner_id", p.id);
        const calls = (cs ?? []).filter((c) => c.call_date && c.call_date <= today).length;
        const visits = (cs ?? []).filter((c) => c.stage === "방문예약" && c.visit_date === today).length;
        const req = (cs ?? []).filter((c) => c.todo).length;
        if (!calls && !visits && !req) continue;
        sent += await pushTo(admin, p.id, {
          title: "☀️ 오늘 할 일",
          body: ["콜 " + calls + "명", "방문 " + visits + "명", req ? "요청 " + req + "건" : ""].filter(Boolean).join(" · "),
          url: "./",
        });
      }
    }
    return json({ ok: true, sent });
  } catch (e) {
    return json({ error: String((e as Error)?.message ?? e) }, 500);
  }
});
