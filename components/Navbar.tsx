import Link from "next/link";

const navItems = [
  { href: "/report", label: "Report Issue" },
  { href: "/my", label: "My Reports" },
  { href: "/public", label: "Public Dashboard" },
  { href: "/admin", label: "Admin" },
];

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/20 text-cyan-200">
            <span className="text-lg font-semibold">CL</span>
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-200">Citizen Loop</p>
            <p className="text-xs text-slate-400">Urban Sustainability & Civic Engagement</p>
          </div>
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-slate-200 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="transition hover:text-cyan-200"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/report"
          className="rounded-full bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
        >
          Report Now
        </Link>
      </div>
    </header>
  );
}