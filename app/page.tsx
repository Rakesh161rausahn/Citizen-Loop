import Link from "next/link";

const steps = [
  {
    title: "Report",
    copy: "Citizens capture issues with geo + photo evidence in seconds.",
  },
  {
    title: "Resolve",
    copy: "Operations teams assign departments, SLAs, and SDG impact.",
  },
  {
    title: "Share",
    copy: "Public dashboards show outcomes, timelines, and trust metrics.",
  },
];

const highlights = [
  "Unified issue lifecycle with SDG mapping.",
  "Geo-tagged evidence and transparent status timelines.",
  "Public analytics to boost accountability and trust.",
];

export default function Home() {
  return (
    <div>
      <section className="section-shell">
        <div className="mx-auto w-full max-w-6xl px-6 py-16">
          <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-6">
              <p className="text-xs uppercase tracking-[0.5em] text-cyan-200">
                Citizen Loop
              </p>
              <h1 className="text-4xl font-semibold text-slate-100 md:text-5xl">
                Unified Urban Sustainability & Civic Engagement Platform
              </h1>
              <p className="text-lg text-slate-300">
                One place for residents to report issues, for city teams to
                manage resolution, and for the public to see measurable SDG
                impact.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link
                  href="/report"
                  className="rounded-full bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950"
                >
                  Report an Issue
                </Link>
                <Link
                  href="/public"
                  className="rounded-full border border-white/20 px-5 py-3 text-sm text-slate-100"
                >
                  View Public Dashboard
                </Link>
              </div>
              <div className="grid gap-3 text-sm text-slate-300">
                {highlights.map((item) => (
                  <div key={item} className="flex items-start gap-2">
                    <span className="mt-1 h-2 w-2 rounded-full bg-cyan-200" />
                    <p>{item}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="glass grid gap-4 rounded-3xl p-6">
              <p className="text-sm uppercase tracking-[0.4em] text-slate-400">
                Live Snapshot
              </p>
              <div className="grid gap-3">
                <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                  <p className="text-xs text-slate-400">Resolution rate</p>
                  <p className="text-2xl font-semibold text-emerald-300">78%</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                  <p className="text-xs text-slate-400">Avg. resolution</p>
                  <p className="text-2xl font-semibold text-cyan-200">4.6 days</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                  <p className="text-xs text-slate-400">SDGs tracked</p>
                  <p className="text-2xl font-semibold text-amber-200">6 goals</p>
                </div>
              </div>
              <Link
                href="/admin"
                className="rounded-2xl border border-dashed border-cyan-400/40 px-4 py-3 text-center text-sm text-cyan-200"
              >
                Admins manage issues, SLAs, and impact.
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 py-16">
        <div className="grid gap-8 lg:grid-cols-3">
          {steps.map((step) => (
            <div key={step.title} className="glass rounded-3xl p-6">
              <p className="text-sm text-cyan-200">{step.title}</p>
              <p className="mt-3 text-lg font-semibold text-slate-100">
                {step.title} smarter
              </p>
              <p className="mt-2 text-sm text-slate-300">{step.copy}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid-pattern border-t border-white/10">
        <div className="mx-auto w-full max-w-6xl px-6 py-16">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
                Built for transparency
              </p>
              <h2 className="mt-3 text-3xl font-semibold text-slate-100">
                Open data, real accountability.
              </h2>
              <p className="mt-3 text-sm text-slate-300">
                Citizen Loop brings residents, city teams, and SDG targets into a
                shared loop. Every update flows into public analytics so people
                can see what gets resolved, how fast, and what impact is being
                made.
              </p>
            </div>
            <div className="glass rounded-3xl p-6">
              <p className="text-sm text-slate-200">Ready to jump in?</p>
              <p className="mt-2 text-sm text-slate-400">
                Start reporting or explore the transparency dashboard.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href="/report"
                  className="rounded-full bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950"
                >
                  Report issue
                </Link>
                <Link
                  href="/public"
                  className="rounded-full border border-white/20 px-4 py-2 text-sm text-slate-100"
                >
                  Public analytics
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}