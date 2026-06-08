"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/cases", label: "Cases" },
  { href: "/metrics", label: "Metrics" },
];

const platformBadges = [
  "Gemini Agent",
  "Elastic MCP",
  "Live Risk Engine",
  "Human Approval",
  "Audit Safe",
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="nav-glass">
      <div className="header-scanline" />
      <div className="relative flex min-h-[92px] w-full flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8 2xl:px-10">
        <Link href="/dashboard" className="group flex min-w-0 items-center gap-4">
          <BrandLogo />
          <div className="min-w-0">
            <div className="truncate text-xl font-black text-white md:text-2xl">
              <span className="gradient-text">FraudOps Sentinel</span>
            </div>
            <div className="mt-1 hidden text-xs font-semibold uppercase tracking-[0.18em] text-slate-400 sm:block">
              Agentic fraud operations command center
            </div>
            <div className="mt-2 hidden flex-wrap gap-2 xl:flex">
              <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2.5 py-1 text-[11px] font-bold text-emerald-100">
                Gemini + Elastic MCP
              </span>
              <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2.5 py-1 text-[11px] font-bold text-cyan-100">
                Human-approved workflows
              </span>
              <span className="rounded-full border border-violet-300/20 bg-violet-300/10 px-2.5 py-1 text-[11px] font-bold text-violet-100">
                Audit-safe actions
              </span>
            </div>
          </div>
        </Link>

        <div className="hidden flex-1 justify-center px-4 2xl:flex">
          <div className="flex flex-wrap justify-center gap-2">
            {platformBadges.map((badge) => (
              <span key={badge} className="header-pill">
                <span className="header-pill-dot" />
                {badge}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:justify-end">
          <nav aria-label="Primary navigation" className="flex items-center gap-2 text-sm">
            {links.map((link) => {
              const active =
                pathname === link.href || pathname.startsWith(`${link.href}/`);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`group relative rounded-full border px-4 py-2 font-black text-slate-300 transition hover:border-cyan-300/25 hover:bg-cyan-300/10 hover:text-cyan-100 ${
                    active ? "nav-link-active" : "border-slate-700/60 bg-slate-950/45"
                  }`}
                >
                  <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-current opacity-60 shadow-[0_0_10px_currentColor]" />
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 rounded-2xl border border-emerald-300/15 bg-slate-950/55 px-3 py-2 shadow-lg shadow-emerald-950/10 backdrop-blur-xl">
            <div className="h-2.5 w-2.5 rounded-full bg-emerald-300 shadow-[0_0_14px_rgba(110,231,183,0.95)]" />
            <div>
              <div className="text-[11px] font-black uppercase tracking-wide text-emerald-200">
                Live Ops
              </div>
              <div className="text-[11px] font-semibold text-slate-400">
                Agent Online · Risk Engine Active
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
