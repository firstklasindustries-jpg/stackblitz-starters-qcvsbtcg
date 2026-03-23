import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

function supabaseAdmin() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url) throw new Error("Missing SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL)");
  if (!key) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");

  return createClient(url, key, { auth: { persistSession: false } });
}

function getIp(req: Request) {
  const xf = req.headers.get("x-forwarded-for");
  if (xf) return xf.split(",")[0].trim();
  return req.headers.get("x-real-ip");
}

function isEmail(x: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
}

function toIntOrNull(x: any) {
  if (x === "" || x === null || x === undefined) return null;
  const n = Number(x);
  if (!Number.isFinite(n)) return null;
  if (n < 0) return 0;
  return Math.floor(n);
}

export async function GET() {
  return NextResponse.json({ ok: true, route: "snowproof/lead" });
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({} as any));

    // Botfälla (dold input)
    const honeypot = String(body.honeypot ?? "").trim();
    if (honeypot) return NextResponse.json({ ok: true });

    const name = String(body.name ?? "").trim();
    const company = String(body.company ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").trim();
    const drivers = toIntOrNull(body.drivers);
    const sites = toIntOrNull(body.sites);
    const pain = String(body.pain ?? "").trim();

    const utm_source = String(body.utm_source ?? "").trim();
    const utm_medium = String(body.utm_medium ?? "").trim();
    const utm_campaign = String(body.utm_campaign ?? "").trim();

    if (!email || !isEmail(email)) {
      return NextResponse.json({ ok: false, error: "Ogiltig e-post" }, { status: 400 });
    }

    // Längd-guard (skydd mot spam)
    if (name.length > 120 || company.length > 200 || phone.length > 80 || pain.length > 1000) {
      return NextResponse.json({ ok: false, error: "För lång text" }, { status: 400 });
    }

    const ip = getIp(req);
    const user_agent = req.headers.get("user-agent");

    const supabase = supabaseAdmin();

    // Enkel rate limit: max 5 posts / 10 min per IP
    if (ip) {
      const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const { count } = await supabase
        .from("snowproof_leads")
        .select("id", { count: "exact", head: true })
        .eq("ip", ip)
        .gte("created_at", since);

      if ((count ?? 0) >= 5) {
        return NextResponse.json(
          { ok: false, error: "För många försök. Vänta lite." },
          { status: 429 }
        );
      }
    }

    const { error } = await supabase.from("snowproof_leads").insert({
      name: name || null,
      company: company || null,
      email,
      phone: phone || null,
      drivers,
      sites,
      pain: pain || null,
      source: "snowproof",
      utm_source: utm_source || null,
      utm_medium: utm_medium || null,
      utm_campaign: utm_campaign || null,
      ip: ip || null,
      user_agent: user_agent || null,
      honeypot: null,
    });

    if (error) {
      return NextResponse.json({ ok: false, error: "DB error: " + error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message ?? "Serverfel" }, { status: 500 });
  }
}
