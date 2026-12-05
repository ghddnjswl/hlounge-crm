// 고객 배정 등 알림을 담당자 휴대폰으로 보내는 기능
// Supabase → Edge Functions → 함수 이름: notify
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const svc = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SB_SECRET_KEY")!;
    const admin = createClient(url, svc);

    // 로그인한 승인된 팀원만
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = await admin.auth.getUser(token);
    if (!u?.user) return json({ error: "login" }, 401);
    const { data: me } = await admin.from("profiles").select("id,name,approved,role").eq("id", u.user.id).single();
    if (!me?.approved) return json({ error: "not approved" }, 403);

    const pub = Deno.env.get("VAPID_PUBLIC_KEY");
    const priv = Deno.env.get("VAPID_PRIVATE_KEY");
    if (!pub || !priv) return json({ error: "VAPID 키가 설정되지 않았어요" }, 500);
    webpush.setVapidDetails("mailto:" + (Deno.env.get("VAPID_EMAIL") ?? "admin@example.com"), pub, priv);

    const { kind, customer_id } = await req.json();
    let target = me.id;
    let payload = { title: "🔔 알림이 켜졌어요", body: "이제 고객 배정 알림을 이 휴대폰으로 받아요.", url: "./" };

    if (kind === "assign") {
      const { data: c } = await admin.from("customers").select("*").eq("id", customer_id).single();
      if (!c) return json({ error: "customer" }, 404);
      target = c.owner_id;
      payload = {
        title: "📌 " + (me.name || "대표") + "님이 고객을 배정했어요",
        body: [c.name, c.phone, c.site].filter(Boolean).join(" · ") + (c.todo ? "\n요청: " + c.todo : ""),
        url: "./",
      };
    }

    const { data: subs } = await admin.from("push_subs").select("id,sub").eq("user_id", target);
    let sent = 0;
    const errors: string[] = [];
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification(s.sub, JSON.stringify(payload), { TTL: 60 * 60 * 24 });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        console.error("push fail", code, (e as Error)?.message, (e as { body?: string }).body);
        errors.push(String(code ?? "") + " " + String((e as Error)?.message ?? e).slice(0, 160));
        if (code === 404 || code === 410) await admin.from("push_subs").delete().eq("id", s.id);
      }
    }
    return json({ sent, devices: subs?.length ?? 0, errors: errors.length ? errors : undefined });
  } catch (e) {
    return json({ error: String((e as Error)?.message ?? e) }, 500);
  }
});
