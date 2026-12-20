const serviceCards = [
  { number: '01', title: 'See the full picture', description: 'Bring incident status, severity, and ownership into one clear workspace.' },
  { number: '02', title: 'Move with confidence', description: 'Give responders a shared place to coordinate investigation and next steps.' },
  { number: '03', title: 'Learn from every event', description: 'Keep the timeline and decisions close to the incident they explain.' },
]

function App() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f4f5f2] text-slate-950">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-6 sm:px-10">
        <a href="#home" className="flex items-center gap-3" aria-label="IncidentDesk home">
          <span className="grid size-10 place-items-center rounded-xl bg-slate-950 text-sm font-bold text-white">ID</span>
          <span className="text-lg font-semibold tracking-tight">IncidentDesk</span>
        </a>
        <span className="hidden rounded-full border border-slate-300/80 px-4 py-2 text-xs font-medium uppercase tracking-[0.18em] text-slate-600 sm:block">
          Incident response, in sync
        </span>
      </header>

      <section id="home" className="mx-auto grid w-full max-w-7xl gap-12 px-6 pb-20 pt-14 sm:px-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-28 lg:pt-20">
        <div className="relative z-10">
          <p className="mb-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-800">
            <span className="size-2 rounded-full bg-emerald-500" /> Your incident command center
          </p>
          <h1 className="max-w-3xl text-5xl font-semibold leading-[1.04] tracking-[-0.055em] sm:text-6xl lg:text-7xl">
            When things break, <span className="text-emerald-700">move as one.</span>
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">
            IncidentDesk gives cloud teams a calm, shared view of active incidents, response work, and what comes next.
          </p>
          <a href="#capabilities" className="mt-9 inline-flex items-center gap-3 rounded-full bg-slate-950 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2">
            Explore the workspace <span aria-hidden="true">↗</span>
          </a>
          <p className="mt-5 text-xs font-medium uppercase tracking-[0.16em] text-slate-500">Built for clear decisions under pressure</p>
        </div>

        <div className="relative mx-auto w-full max-w-xl lg:justify-self-end">
          <div className="absolute -right-12 -top-12 size-56 rounded-full bg-emerald-200/60 blur-3xl" />
          <div className="relative rounded-[2rem] border border-white/80 bg-white/75 p-4 shadow-[0_30px_90px_-45px_rgba(15,23,42,0.35)] backdrop-blur sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Live operations</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight">Response overview</h2>
              </div>
              <span className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                <span className="size-2 rounded-full bg-emerald-500" /> All systems tracked
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 py-5">
              <div className="rounded-2xl bg-slate-950 p-5 text-white">
                <p className="text-xs text-slate-400">Open incidents</p><p className="mt-3 text-4xl font-semibold tracking-tight">—</p>
                <p className="mt-2 text-xs text-slate-400">Ready for live data</p>
              </div>
              <div className="rounded-2xl bg-[#e8eee8] p-5">
                <p className="text-xs text-slate-600">Response teams</p><p className="mt-3 text-4xl font-semibold tracking-tight">—</p>
                <p className="mt-2 text-xs text-slate-600">Workspace foundation</p>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm font-semibold">Response rhythm</p><span className="text-xs text-slate-500">Foundation preview</span>
              </div>
              <div className="flex h-24 items-end gap-2" aria-label="Decorative response timeline preview">
                {[38, 55, 43, 72, 51, 86, 64, 78, 48, 68, 92, 58, 74, 49, 82, 62, 88, 53, 70, 45].map((height, index) => (
                  <span key={index} className={`min-w-1 flex-1 rounded-t-sm ${index === 10 ? 'bg-emerald-600' : 'bg-slate-200'}`} style={{ height: `${height}%` }} />
                ))}
              </div>
              <div className="mt-3 flex justify-between text-[10px] font-medium uppercase tracking-wider text-slate-400">
                <span>Signal</span><span>Coordinate</span><span>Resolve</span>
              </div>
            </div>
          </div>
          <div className="absolute -bottom-7 -left-5 hidden rounded-2xl border border-white bg-white px-4 py-3 shadow-lg sm:block">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">One shared timeline</p>
            <p className="mt-1 text-sm font-semibold">Every decision has a place</p>
          </div>
        </div>
      </section>

      <section id="capabilities" className="border-t border-slate-200 bg-white/60">
        <div className="mx-auto max-w-7xl px-6 py-16 sm:px-10 lg:py-20">
          <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-800">A steady hand in the moment</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Built around the response.</h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-slate-600">A foundation for teams to understand the situation, coordinate their work, and capture what they learn.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {serviceCards.map((card) => (
              <article key={card.number} className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-7">
                <p className="text-xs font-semibold tracking-[0.18em] text-emerald-700">{card.number}</p>
                <h3 className="mt-8 text-xl font-semibold tracking-tight">{card.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{card.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-7 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-10">
        <span>IncidentDesk · Cloud incident management</span><span>Phase 1 · Project foundation</span>
      </footer>
    </main>
  )
}

export default App
