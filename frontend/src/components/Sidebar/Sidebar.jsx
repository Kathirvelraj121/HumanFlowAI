import { NavLink } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import { Home, LogIn, X } from "lucide-react";
import { Logo } from "@/components/Common/Logo";
import { NAV_SECTIONS } from "@/utils/constants";
import { cn } from "@/utils/cn";

function MobileNavItem({ item, onNavigate, end = false }) {
  return (
    <NavLink
      to={item.path}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 rounded-lg border px-3 py-2.5 font-mono text-xs uppercase tracking-[0.12em] transition-all",
          isActive
            ? "border-amber-400/60 bg-amber-500/15 text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.18)]"
            : "border-transparent text-zinc-400 hover:border-white/10 hover:bg-white/[0.04] hover:text-white",
        )
      }
    >
      <item.icon className="size-4 shrink-0" />
      <span className="truncate">{item.label}</span>
    </NavLink>
  );
}

/**
 * Obsidian HUD mobile navigation drawer.
 * On desktop, navigation lives in the sleek framed top HUD bar.
 */
export function Sidebar({ mobileOpen, onMobileClose }) {
  return (
    <AnimatePresence>
      {mobileOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onMobileClose}
          />
          <motion.aside
            className="fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col border-r border-white/15 bg-[#08090e]/98 shadow-[0_0_60px_rgba(0,0,0,0.9)] lg:hidden"
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: "spring", stiffness: 360, damping: 36 }}
          >
            <div className="flex h-12 items-center justify-between border-b border-white/12 px-4">
              <Logo />
              <button
                type="button"
                onClick={onMobileClose}
                className="grid size-7 place-items-center rounded border border-white/15 bg-white/[0.04] text-zinc-300 hover:border-amber-400/50 hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="size-3.5" />
              </button>
            </div>

            <nav className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Mobile navigation">
              <div className="space-y-1">
                <p className="mb-1.5 px-2 font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
                  Overview
                </p>
                <MobileNavItem
                  item={{ label: "Showcase Realm", path: "/", icon: Home }}
                  end
                  onNavigate={onMobileClose}
                />
                <MobileNavItem
                  item={{ label: "Sign In", path: "/login", icon: LogIn }}
                  onNavigate={onMobileClose}
                />
              </div>

              {NAV_SECTIONS.map((section) => (
                <div key={section.label} className="space-y-1">
                  <p className="mb-1.5 px-2 font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
                    {section.label}
                  </p>
                  {section.items.map((item) => (
                    <MobileNavItem key={item.path} item={item} onNavigate={onMobileClose} />
                  ))}
                </div>
              ))}
            </nav>

            <div className="border-t border-white/10 px-4 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
              HumanFlow AI • Local Studio
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
