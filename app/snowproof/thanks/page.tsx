export default function Thanks() {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-2xl px-6 py-20">
        <h1 className="text-3xl font-semibold">Takk! 👊</h1>
        <p className="mt-3 text-white/70">
          Jeg tar kontakt innen 24 timer for å booke en 3-minutters demo.
        </p>

        <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="text-sm font-medium">Vil du fremskynde?</div>
          <p className="mt-2 text-sm text-white/70">
            Svar på e-posten du nettopp sendte inn med: <b>“Når passer demo?”</b>
          </p>
        </div>

        <a
          href="/snowproof"
          className="mt-8 inline-flex rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm"
        >
          Tilbake
        </a>
      </div>
    </div>
  );
}