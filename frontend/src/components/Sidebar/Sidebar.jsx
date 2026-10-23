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
          "group relative flex h-9 items-center gap-3 rounded-[10px] px-3 text-[13.5px] font-medium transition-colors",
          collapsed && "justify-center px-0",
          isActive ? "text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="sidebar-active"
              className="absolute inset-0 rounded-[10px] bg-primary-soft"
              transition={{ type: "spring", stiffness: 520, damping: 40 }}
            />
          )}
          <item.icon className="relative size-[18px] shrink-0" />
          {!collapsed && <span className="relative truncate">{item.label}</span>}
        </>
      )}
    </NavLink>
  );
  return collapsed ? <Tooltip content={item.label} side="right">{link}</Tooltip> : link;
}


function SidebarBody({ collapsed, onToggle, onNavigate, mobile }) {
  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-16 items-center px-4", collapsed ? "justify-center" : "justify-between")}>
        <Logo collapsed={collapsed} />
        {mobile ? (
          <button onClick={onNavigate} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted" aria-label="Close menu"><X className="size-4" /></button>
        ) : !collapsed && (
          <button onClick={onToggle} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Collapse sidebar">
            <PanelLeftClose className="size-4" />
          </button>
        )}
      </div>
      <nav className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-3 pb-4 pt-2" aria-label="Main">
        {NAV_SECTIONS.map((section) => (
          <div key={section.label}>
            {!collapsed && <p className="mb-1.5 px-3 text-xs font-medium text-subtle">{section.label}</p>}
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavItem key={item.path} item={item} collapsed={collapsed} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="p-3">
        {collapsed && (
          <Tooltip content="Expand sidebar" side="right">
            <button onClick={onToggle} className="mx-auto grid size-9 place-items-center rounded-[10px] text-muted-foreground hover:bg-muted" aria-label="Expand sidebar">
              <PanelLeftOpen className="size-4" />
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
      <aside
        className={cn(
          "glass fixed inset-y-0 left-0 z-30 hidden border-r border-border transition-[width] duration-300 ease-out lg:block",
          collapsed ? "w-[72px]" : "w-[264px]",
        )}
      >
        <SidebarBody collapsed={collapsed} onToggle={onToggle} />
      </aside>
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-slate-950/30 lg:hidden"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={onMobileClose}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 w-[280px] border-r border-border bg-surface lg:hidden"
              initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }}
            >
              <SidebarBody collapsed={false} mobile onNavigate={onMobileClose} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
