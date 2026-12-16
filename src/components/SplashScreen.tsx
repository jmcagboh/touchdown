interface SplashScreenProps {
  airportCode: string;
  airportName: string;
  onContinue: () => void;
}

export function SplashScreen({
  airportCode,
  airportName,
  onContinue,
}: SplashScreenProps) {
  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#06182c] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-[#0f766e]/25 blur-3xl" />
        <div className="absolute -right-32 top-20 h-[30rem] w-[30rem] rounded-full bg-[#d49a3a]/15 blur-3xl" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#04101f] to-transparent" />
        <div className="absolute inset-0 opacity-[0.08] [background-image:linear-gradient(rgba(255,255,255,.25)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.25)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_75%)]" />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-6 sm:px-8 md:px-10 md:py-8">
        <header className="flex items-center gap-3">
          <img
            src="/touchdown-icon.svg"
            alt=""
            width={48}
            height={48}
            className="h-12 w-12 rounded-2xl shadow-lg shadow-black/20"
          />
          <div>
            <p className="font-headline text-xl font-bold tracking-tight">Touchdown</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/55">
              Suivi de vol
            </p>
          </div>
        </header>

        <div className="grid flex-1 items-center gap-12 py-12 md:grid-cols-[1.05fr_.95fr] md:gap-8 md:py-14">
          <section className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#c2e9df] shadow-lg shadow-black/10 backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-[#f4bd63] shadow-[0_0_14px_#f4bd63]" />
              Né au Togo · prêt pour le monde
            </span>

            <h1 className="mt-7 font-headline text-[clamp(2.8rem,8vw,5.5rem)] font-bold leading-[0.98] tracking-[-0.055em]">
              L’arrivée approche.
              <span className="mt-2 block bg-gradient-to-r from-[#f4c778] via-[#f8e6bf] to-white bg-clip-text text-transparent">
                Partez au bon moment.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-[16px] leading-7 text-white/70 sm:text-[18px]">
              Suivez le vol de vos proches et sachez quand partir pour les accueillir, à Lomé ou dans
              n’importe quel aéroport.
            </p>

            <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onContinue}
                className="group inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-[#f4bd63] px-7 text-[15px] font-bold text-[#13263a] shadow-xl shadow-[#f4bd63]/20 transition hover:-translate-y-0.5 hover:bg-[#ffd58d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#06182c]"
              >
                Commencer le suivi
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[20px] transition-transform group-hover:translate-x-1"
                >
                  arrow_forward
                </span>
              </button>
              <span className="text-[12px] text-white/50">
                Départ conseillé selon l’ETA, le trajet et votre marge.
              </span>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-5 text-[12px] text-white/60">
              <span className="inline-flex items-center gap-2">
                <span className="material-symbols-outlined text-[17px] text-[#a6d9c9]">
                  location_on
                </span>
                {airportName} ({airportCode})
              </span>
              <span className="hidden h-1 w-1 rounded-full bg-white/35 sm:block" />
              <span>Recherche internationale par code IATA</span>
            </div>
          </section>

          <section
            aria-label="Aperçu du suivi de vol"
            className="relative mx-auto w-full max-w-[470px]"
          >
            <div
              aria-hidden="true"
              className="absolute -inset-8 rounded-full bg-gradient-to-br from-[#4ba58e]/20 via-transparent to-[#f4bd63]/20 blur-2xl"
            />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-white/[0.07] p-5 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-7">
              <div
                aria-hidden="true"
                className="absolute -right-20 -top-24 h-64 w-64 rounded-full border border-white/10"
              />
              <div
                aria-hidden="true"
                className="absolute -right-12 -top-16 h-48 w-48 rounded-full border border-white/10"
              />

              <div className="relative flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.19em] text-white/45">
                    Aperçu · données simulées
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold tracking-wide">SIM 101</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#b8e3d3]/10 px-3 py-1.5 text-[10px] font-semibold text-[#b8e3d3]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#7ad2af]" />
                  En approche
                </span>
              </div>

              <div className="relative mt-9 flex items-center justify-between">
                <div>
                  <p className="font-headline text-3xl font-bold tracking-tight">ACC</p>
                  <p className="mt-1 text-[11px] text-white/45">Accra</p>
                </div>
                <div className="mx-4 flex flex-1 items-center">
                  <div className="h-px flex-1 bg-gradient-to-r from-white/15 via-[#f4bd63]/70 to-white/15" />
                  <span className="mx-2 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-[#f4bd63]">
                    <span className="material-symbols-outlined rotate-90 text-[21px]">flight</span>
                  </span>
                  <div className="h-px flex-1 bg-gradient-to-r from-white/15 via-[#f4bd63]/70 to-white/15" />
                </div>
                <div className="text-right">
                  <p className="font-headline text-3xl font-bold tracking-tight">LFW</p>
                  <p className="mt-1 text-[11px] text-white/45">Lomé</p>
                </div>
              </div>

              <div className="relative mt-8 rounded-2xl border border-white/10 bg-[#07182a]/70 p-4">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45">
                      Atterrissage estimé
                    </p>
                    <p className="mt-1 font-mono text-3xl font-semibold tabular-nums">14:55</p>
                  </div>
                  <span className="rounded-full bg-[#f4bd63]/15 px-3 py-1.5 text-[11px] font-semibold text-[#f4d293]">
                    +12 min
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="text-[11px] text-white/50">Départ conseillé</span>
                  <span className="font-mono text-[14px] font-semibold text-[#f4bd63]">14:05</span>
                </div>
              </div>

              <div className="relative mt-5 flex items-center gap-2 text-[11px] text-white/45">
                <span className="material-symbols-outlined text-[16px] text-[#a6d9c9]">
                  schedule
                </span>
                Votre trajet et votre marge sont pris en compte.
              </div>
            </div>
            <p className="relative mt-4 text-center text-[10px] uppercase tracking-[0.18em] text-white/35">
              Un exemple visuel · pas un vol réel
            </p>
          </section>
        </div>

        <footer className="flex flex-col gap-2 border-t border-white/10 pt-4 text-[10px] uppercase tracking-[0.16em] text-white/35 sm:flex-row sm:items-center sm:justify-between">
          <span>Lomé · Togo</span>
          <span>Un accueil plus serein, où que vous soyez.</span>
        </footer>
      </div>
    </main>
  );
}
