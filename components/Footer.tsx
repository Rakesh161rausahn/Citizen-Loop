export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-slate-950">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-6 py-8 text-sm text-slate-400 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-slate-200">Citizen Loop</p>
          <p>Unified Urban Sustainability & Civic Engagement Platform</p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs">
          <span className="rounded-full border border-white/10 px-3 py-1">SDG-aligned</span>
          <span className="rounded-full border border-white/10 px-3 py-1">Transparent operations</span>
          <span className="rounded-full border border-white/10 px-3 py-1">Public accountability</span>
        </div>
      </div>
    </footer>
  );
}