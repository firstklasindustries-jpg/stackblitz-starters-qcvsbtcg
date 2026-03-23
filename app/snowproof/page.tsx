"use client";

import React, { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

type FormState = {
  name: string;
  company: string;
  email: string;
  phone: string;
  drivers: string;
  sites: string;
  pain: string;
  honeypot: string; // bot-fälla (dold)
};

function isEmail(x: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
}

function toIntOrNull(x: string) {
  const t = (x ?? "").trim();
  if (!t) return null;
  const n = Number(t);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.floor(n));
}

let _supabase: SupabaseClient | null = null;
function getSupabaseClient() {
  if (_supabase) return _supabase;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anon) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY"
    );
  }

  _supabase = createClient(url, anon, {
    auth: { persistSession: false },
  });
  return _supabase;
}

export default function SnowProofLanding() {
  const router = useRouter();
  const sp = useSearchParams();

  const utm = useMemo(() => {
    return {
      utm_source: sp.get("utm_source") ?? "",
      utm_medium: sp.get("utm_medium") ?? "",
      utm_campaign: sp.get("utm_campaign") ?? "",
    };
  }, [sp]);

  const [form, setForm] = useState<FormState>({
    name: "",
    company: "",
    email: "",
    phone: "",
    drivers: "",
    sites: "",
    pain: "",
    honeypot: "",
  });

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);

    try {
      // Bot-fälla: om bot fyller i -> låtsas OK
      if (form.honeypot?.trim()) {
        router.push("/snowproof/thanks");
        return;
      }

      const email = form.email.trim().toLowerCase();
      if (!email || !isEmail(email)) {
        setErr("Skriv en giltig e-postadress.");
        setLoading(false);
        return;
      }

      const drivers = toIntOrNull(form.drivers);
      const sites = toIntOrNull(form.sites);

      const supabase = getSupabaseClient();

      const { error } = await supabase.from("snowproof_leads").insert({
        name: form.name.trim() || null,
        company: form.company.trim() || null,
        email,
        phone: form.phone.trim() || null,
        drivers,
        sites,
        pain: form.pain.trim() || null,
        source: "snowproof",
        utm_source: utm.utm_source || null,
        utm_medium: utm.utm_medium || null,
        utm_campaign: utm.utm_campaign || null,
        honeypot: null,
      });

      if (error) {
        // Vanliga fel: RLS-policy saknas, fel tabellnamn, etc.
        setErr("DB error: " + error.message);
        setLoading(false);
        return;
      }

      router.push("/snowproof/thanks");
    } catch (e: any) {
      setErr(e?.message ?? "Något gick fel.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <div className="mb-10">
          <div className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/80">
            Søker 3 pilotkunder i Tromsø • 50% rabatt “for life”
          </div>

          <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">
            SnowProof.
            <span className="block text-white/70">
              Bevis på utfört brøyte-/strøjobb på 10 sek.
            </span>
          </h1>

          <p className="mt-4 max-w-2xl text-lg text-white/70">
            Start/Stop → GPS + tid + (valfritt) foto → PDF-rapport + fakturaunderlag.
            Mindre tjafs. Snabbare faktura. Tryggare avtal.
          </p>

          <ul className="mt-6 grid gap-3 sm:grid-cols-3">
            <li className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-sm font-medium">Mindre “ni var ikke her”</div>
              <div className="mt-1 text-sm text-white/70">
                Logg med tid + spår per oppdrag.
              </div>
            </li>
            <li className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-sm font-medium">Raskere faktura</div>
              <div className="mt-1 text-sm text-white/70">
                Oppdrag → fakturarader.
              </div>
            </li>
            <li className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="text-sm font-medium">Kundportal</div>
              <div className="mt-1 text-sm text-white/70">
                Borettslag/BRF ser utført arbeid.
              </div>
            </li>
          </ul>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
            <h2 className="text-xl font-semibold">Boka demo / bli pilot</h2>
            <p className="mt-2 text-sm text-white/70">
              Lämna kontakt så ringer jag upp. Demo tar 3 minuter.
            </p>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              {/* Honeypot (dold) */}
              <div className="hidden">
                <label className="text-sm">Website</label>
                <input
                  value={form.honeypot}
                  onChange={(e) => setForm({ ...form, honeypot: e.target.value })}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-sm text-white/80">Namn</label>
                  <input
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 outline-none"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ola Nordmann"
                  />
                </div>
                <div>
                  <label className="text-sm text-white/80">Företag</label>
                  <input
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 outline-none"
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    placeholder="Nord Brøyting AS"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-sm text-white/80">E-post *</label>
                  <input
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 outline-none"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="ola@nord.no"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm text-white/80">Telefon</label>
                  <input
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 outline-none"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+47 ..."
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-sm text-white/80">Antall sjåfører</label>
                  <input
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 outline-none"
                    value={form.drivers}
                    onChange={(e) => setForm({ ...form, drivers: e.target.value })}
                    placeholder="3"
                    inputMode="numeric"
                  />
                </div>
                <div>
                  <label className="text-sm text-white/80">Antall områder (sites)</label>
                  <input
                    className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 outline-none"
                    value={form.sites}
                    onChange={(e) => setForm({ ...form, sites: e.target.value })}
                    placeholder="12"
                    inputMode="numeric"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm text-white/80">Største problem i dag?</label>
                <textarea
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 outline-none"
                  value={form.pain}
                  onChange={(e) => setForm({ ...form, pain: e.target.value })}
                  placeholder="f.eks. klager, dokumentasjon, faktura, rute..."
                  rows={4}
                />
              </div>

              {err && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
                  {err}
                </div>
              )}

              <button
                disabled={loading}
                className="w-full rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-black disabled:opacity-60"
              >
                {loading ? "Sender..." : "Bli pilot / Boka demo"}
              </button>

              <p className="text-xs text-white/50">
                Ingen spam. Kun oppfølging for pilot/demo.
              </p>
            </form>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
            <h3 className="text-lg font-semibold">Hva du får (pilot)</h3>
            <ol className="mt-3 space-y-3 text-sm text-white/75">
              <li>
                <b>1)</b> Start/Stop oppdrag på mobilen
              </li>
              <li>
                <b>2)</b> GPS + tid under jobb
              </li>
              <li>
                <b>3)</b> Foto før/etter (valfritt)
              </li>
              <li>
                <b>4)</b> PDF-rapport automatisk
              </li>
              <li>
                <b>5)</b> Eksport til faktura
              </li>
            </ol>

            <div className="mt-6 rounded-2xl border border-white/10 bg-black/30 p-4">
              <div className="text-sm font-medium">Demo på 3 min</div>
              <div className="mt-1 text-sm text-white/70">
                Jag visar exakt: start → stopp → rapport → fakturarad.
              </div>
            </div>

            <div className="mt-6 text-xs text-white/50">
              Tips: dela länken med <b>utm_source=call</b> när du ringer, så ser du
              vilka leads som kom från calls.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}