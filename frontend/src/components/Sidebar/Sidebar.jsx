import { NavLink } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { Logo } from "@/components/Common/Logo";
import { Tooltip } from "@/components/ui/tooltip";
import { NAV_SECTIONS } from "@/utils/constants";
import { cn } from "@/utils/cn";

function NavItem({ item, collapsed, onNavigate }) {
  const link = (
    <NavLink
      to={item.path}
      end={item.path === "/"}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          "group relative flex h-8 items-center gap-2.5 rounded border-2 px-3 text-[11px] font-bold uppercase tracking-wide transition-all",
          collapsed && "justify-center px-0 w-9",
          isActive
            ? "border-[var(--ink)] bg-[var(--gold)] text-[#1a1a1a] shadow-[var(--shadow-ink-sm)]"
            : "border-transparent text-[var(--muted-foreground)] hover:border-[var(--border-light)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]",
        )
      }
    >
      <item.icon className="size-[15px] shrink-0" />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </NavLink>
  );
  return collapsed ? <Tooltip content={item.label} side="right">{link}</Tooltip> : link;
}

function SidebarBody({ collapsed, onToggle, onNavigate, mobile }) {
  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-12 items-center border-b-[3px] border-[var(--border)] px-3", collapsed ? "justify-center" : "justify-between")}>
        <Logo collapsed={collapsed} />
        {mobile ? (
          <button onClick={onNavigate} className="ink-btn grid size-6 place-items-center bg-[var(--muted)]" aria-label="Close menu">
            <X className="size-3" />
          </button>
        ) : !collapsed && (
          <button onClick={onToggle} className="ink-btn grid size-6 place-items-center bg-[var(--muted)]" aria-label="Collapse sidebar">
            <PanelLeftClose className="size-3" />
          </button>
        )}
      </div>
      <nav className="scrollbar-thin flex-1 space-y-4 overflow-y-auto px-2 pb-4 pt-2" aria-label="Main">
        {NAV_SECTIONS.map((section) => (
          <div key={section.label}>
            {!collapsed && (
              <p className="mb-1 px-2 text-[9px] font-black uppercase tracking-widest text-[var(--subtle)]">{section.label}</p>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavItem key={item.path} item={item} collapsed={collapsed} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="p-2">
        {collapsed && (
          <Tooltip content="Expand sidebar" side="right">
            <button onClick={onToggle} className="ink-btn mx-auto grid size-8 place-items-center bg-[var(--muted)]" aria-label="Expand sidebar">
              <PanelLeftOpen className="size-3.5" />
            </button>
          </Tooltip>
        )}
      </div>
    </div>
  );
}

export function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  return (
    <>
      <aside className={cn(
        "fixed inset-y-0 left-0 z-30 hidden border-r-[3px] border-[var(--border)] bg-[var(--surface)] transition-[width] duration-300 ease-out lg:block",
        collapsed ? "w-[60px]" : "w-[230px]",
      )}>
        <SidebarBody collapsed={collapsed} onToggle={onToggle} />
      </aside>
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/60 lg:hidden"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={onMobileClose} />
            <motion.aside className="fixed inset-y-0 left-0 z-50 w-[240px] border-r-[3px] border-[var(--border)] bg-[var(--surface)] lg:hidden"
              initial={{ x: -260 }} animate={{ x: 0 }} exit={{ x: -260 }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }}>
              <SidebarBody collapsed={false} mobile onNavigate={onMobileClose} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
