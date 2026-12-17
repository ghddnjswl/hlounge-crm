// 고객 배정 등 알림을 담당자 휴대폰으로 보내는 기능 (외부 부품 없이 직접 암호화해서 보냄)
// Supabase → Edge Functions → 함수 이름: notify
import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

// ---------- Web Push (RFC 8291 aes128gcm + RFC 8292 VAPID) ----------
const te = new TextEncoder();
const b64uEnc = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64uDec = (s: string) => {
  const p = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  return Uint8Array.from(atob(p), (c) => c.charCodeAt(0));
};
const cat = (...a: Uint8Array[]) => {
  const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0));
  let i = 0;
  for (const x of a) { o.set(x, i); i += x.length; }
  return o;
};
async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, len: number) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
async function vapidHeader(endpoint: string, pubB64: string, privB64: string, subject: string) {
  const aud = new URL(endpoint).origin;
  const h = b64uEnc(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const p = b64uEnc(te.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const pub = b64uDec(pubB64);
  const key = await crypto.subtle.importKey("jwk",
    { kty: "EC", crv: "P-256", x: b64uEnc(pub.slice(1, 33)), y: b64uEnc(pub.slice(33, 65)), d: privB64, ext: true },
    { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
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
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}
async function sendPush(sub: { endpoint: string; keys: { p256dh: string; auth: string } }, payload: unknown, pub: string, priv: string, subject: string) {
  const body = await encryptPayload(sub, JSON.stringify(payload));
  const r = await fetch(sub.endpoint, {
    method: "POST",
    headers: {
      Authorization: await vapidHeader(sub.endpoint, pub, priv, subject),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: "86400",
      Urgency: "high",
    },
    body,
  });
  return { status: r.status, text: r.ok ? "" : (await r.text()).slice(0, 200) };
}

// ---------- 요청 처리 ----------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const svc = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SB_SECRET_KEY")!;
    const admin = createClient(url, svc);

    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = await admin.auth.getUser(token);
    if (!u?.user) return json({ error: "login" }, 401);
    const { data: me } = await admin.from("profiles").select("id,name,approved,role").eq("id", u.user.id).single();
    if (!me?.approved) return json({ error: "not approved" }, 403);

    const pub = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
    const priv = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
    if (!pub || !priv) return json({ error: "VAPID 키가 설정되지 않았어요" }, 500);
    const subject = "mailto:" + (Deno.env.get("VAPID_EMAIL") ?? "admin@example.com");

    const { kind, customer_id } = await req.json();
    let targets: string[] = [me.id];
    let payload = { title: "🔔 알림이 켜졌어요", body: "이제 고객 배정 알림을 이 휴대폰으로 받아요.", url: "./" };

    if (kind === "assign") {
      const { data: c } = await admin.from("customers").select("*").eq("id", customer_id).single();
      if (!c) return json({ error: "customer" }, 404);
      // 배정 알림은 담당자 + 모든 직원(대표 제외)에게 같이 보냄
      const { data: team } = await admin.from("profiles").select("id,name,role").eq("approved", true);
      const ownerName = (team ?? []).find((p: { id: string }) => p.id === c.owner_id)?.name ?? "";
      targets = [...new Set([c.owner_id, ...(team ?? []).filter((p: { role: string }) => p.role !== "owner").map((p: { id: string }) => p.id)])];
      // 직원이 배정했으면 대표에게도 알림
      if (me.role !== "owner") for (const p of team ?? []) if ((p as { role: string }).role === "owner") targets.push((p as { id: string }).id);
      targets = [...new Set(targets)];
      payload = {
        title: "📌 " + (me.name || "대표") + "님이 " + (ownerName ? ownerName + "님께 " : "") + "고객을 배정했어요",
        body: [c.name, c.phone, c.site].filter(Boolean).join(" · ") + (c.todo ? "\n요청: " + c.todo : ""),
        url: "./",
      };
    }

    const { data: subs } = await admin.from("push_subs").select("id,sub").in("user_id", targets);
    let sent = 0;
    const errors: string[] = [];
    for (const s of subs ?? []) {
      try {
        const r = await sendPush(s.sub, payload, pub, priv, subject);
        if (r.status >= 200 && r.status < 300) sent++;
        else {
          errors.push(r.status + " " + r.text);
          if (r.status === 404 || r.status === 410) await admin.from("push_subs").delete().eq("id", s.id);
        }
      } catch (e) {
        errors.push(String((e as Error)?.message ?? e).slice(0, 200));
      }
    }
    if (errors.length) console.error("push errors", errors);
    return json({ sent, devices: subs?.length ?? 0, errors: errors.length ? errors : undefined });
  } catch (e) {
    return json({ error: String((e as Error)?.message ?? e) }, 500);
  }
});
