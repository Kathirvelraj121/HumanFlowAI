import { useState } from "react";
import { useLocation } from "react-router";
import { Menu, Monitor, Moon, Search, Sun } from "lucide-react";
import { CommandMenu } from "@/components/Common/CommandMenu";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip } from "@/components/ui/tooltip";
import { useSettings } from "@/context/SettingsContext";
import { useHealth } from "@/hooks/useHealth";
import { useHotkey } from "@/hooks/useHotkey";
import { NAV_SECTIONS } from "@/utils/constants";
import { cn } from "@/utils/cn";

const ALL_ITEMS = NAV_SECTIONS.flatMap((s) => s.items);

function ServerStatus() {
  const { data, isError } = useHealth();
  if (isError) {
    return (
      <Tooltip content="Start the backend: uvicorn main:app --port 8000">
        <span className="hidden items-center gap-1.5 rounded border-2 border-[var(--ink)] bg-[var(--danger-soft)] px-2.5 py-1 text-[10px] font-black uppercase text-[var(--danger)] shadow-[var(--shadow-ink-sm)] sm:inline-flex">
          <span className="size-1.5 rounded-full bg-[var(--danger)]" /> Offline
        </span>
      </Tooltip>
    );
  }
  if (!data) return null;
  const online = data.status === "ok";
  const tip = online ? "API and database are online." : `API status: ${data.status}.`;
  return (
    <Tooltip content={tip}>
      <div className="hidden items-center gap-1.5 rounded border-2 border-[var(--ink)] bg-[var(--muted)] px-2.5 py-1 shadow-[var(--shadow-ink-sm)] sm:flex">
        <span className={cn("size-2 rounded-full border border-[var(--ink)]", online ? "bg-[var(--success)]" : "bg-[var(--warning)]")} />
        <span className="text-[10px] font-black uppercase text-[var(--foreground)]">
          {online ? "Online" : "Degraded"}
        </span>
      </div>
    </Tooltip>
  );
}



function ThemeMenu() {
  const { settings, update } = useSettings();
  const Icon = settings.theme === "dark" ? Moon : settings.theme === "system" ? Monitor : Sun;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="ink-btn grid size-7 place-items-center bg-[var(--muted)] text-[var(--foreground)]" aria-label="Theme">
          <Icon className="size-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-32 rounded border-2 border-[var(--ink)] bg-[var(--surface)] shadow-[var(--shadow-ink)]">
        {[["light", "Light", Sun], ["dark", "Dark", Moon], ["system", "System", Monitor]].map(([value, label, I]) => (
          <DropdownMenuItem key={value} onSelect={() => update({ theme: value })}
            className={cn("text-[11px] font-bold uppercase", settings.theme === value ? "text-[var(--primary)]" : "")}>
            <I className="size-3.5" /> {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Navbar({ onOpenMobile }) {
  const [cmdOpen, setCmdOpen] = useState(false);
  const { pathname } = useLocation();
  useHotkey("k", () => setCmdOpen((o) => !o));
  const current = ALL_ITEMS.find((i) => (i.path === "/" ? pathname === "/" : pathname.startsWith(i.path)));

  return (
    <header className="glass sticky top-0 z-20 flex h-12 items-center gap-2 px-3 sm:px-4">
      {/* Mobile menu */}
      <button onClick={onOpenMobile} className="ink-btn grid size-7 place-items-center bg-[var(--muted)] lg:hidden" aria-label="Open menu">
        <Menu className="size-3.5" />
      </button>

      {/* Current tool label */}
      {current && (
        <div className="hidden items-center md:flex">
          <span className="rounded border-2 border-[var(--ink)] bg-[var(--gold)] px-2 py-1 text-[9px] font-black uppercase tracking-wide text-[#1a1a1a] shadow-[var(--shadow-ink-sm)]">
            {current.label}
          </span>
        </div>
      )}

      {/* Search */}
      <button
        onClick={() => setCmdOpen(true)}
        className="mx-auto flex h-7 w-full max-w-xs items-center gap-2 rounded border-2 border-[var(--ink)] bg-[var(--surface)] px-2.5 text-[11px] font-semibold text-[var(--muted-foreground)] shadow-[var(--shadow-ink-sm)] hover:bg-[var(--muted)]"
      >
        <Search className="size-3 shrink-0" />
        <span className="flex-1 text-left">Jump to a page…</span>
      </button>

      <div className="flex items-center gap-1.5">
        <ServerStatus />
        <ThemeMenu />
      </div>

      <CommandMenu open={cmdOpen} onOpenChange={setCmdOpen} />
    </header>
  );
}
