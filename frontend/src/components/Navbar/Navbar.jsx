import { useState } from "react";
import { useLocation } from "react-router";
import { Menu, Monitor, Moon, Search, Sun } from "lucide-react";
import { CommandMenu } from "@/components/Common/CommandMenu";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip } from "@/components/ui/tooltip";
import { useSettings } from "@/context/SettingsContext";
import { useHealth } from "@/hooks/useHealth";
import { modKey, useHotkey } from "@/hooks/useHotkey";
import { NAV_SECTIONS } from "@/utils/constants";
import { cn } from "@/utils/cn";

const ALL_ITEMS = NAV_SECTIONS.flatMap((s) => s.items);

function ServerStatus() {
  const { data, isError } = useHealth();
  if (isError) {
    return (
      <Tooltip content="Start the backend: uvicorn main:app --port 8000">
        <span className="hidden items-center gap-2 rounded-full border border-danger/25 bg-danger-soft px-3 py-1 text-xs font-medium text-danger sm:inline-flex">
          <span className="size-1.5 rounded-full bg-danger" /> Server offline
        </span>
      </Tooltip>
    );
  }
  if (!data) return null;
  const loaded = data.models.filter((m) => m.loaded).length;
  const full = data.model_mode === "full";
  const label = full ? `${loaded} of ${data.models.length} models loaded` : "Lite engines";
  const tip = full
    ? `Models load on first use. Device: ${data.device}.`
    : "MODEL_MODE=lite: fast built-in algorithms. Set MODEL_MODE=full to use the Hugging Face models.";
  return (
    <Tooltip content={tip}>
      <span className="hidden items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted-foreground sm:inline-flex">
        <span className={cn("size-1.5 rounded-full", full ? "bg-success" : "bg-warning")} />
        {label}
      </span>
    </Tooltip>
  );
}

function ThemeMenu() {
  const { settings, update } = useSettings();
  const Icon = settings.theme === "dark" ? Moon : settings.theme === "system" ? Monitor : Sun;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Theme"><Icon /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-36">
        {[["light", "Light", Sun], ["dark", "Dark", Moon], ["system", "System", Monitor]].map(([value, label, I]) => (
          <DropdownMenuItem key={value} onSelect={() => update({ theme: value })} className={settings.theme === value ? "text-primary" : ""}>
            <I /> {label}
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
    <header className="glass sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border px-4 sm:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenMobile} aria-label="Open menu"><Menu /></Button>
      <p className="hidden text-sm font-medium text-foreground md:block">{current?.label ?? ""}</p>

      <button
        onClick={() => setCmdOpen(true)}
        className="mx-auto flex h-9 w-full max-w-md items-center gap-2.5 rounded-[12px] border border-border bg-surface/80 px-3 text-[13px] text-subtle shadow-[0_1px_2px_rgb(15_23_42/0.03)] transition-colors hover:border-primary/30 hover:text-muted-foreground"
      >
        <Search className="size-4" />
        <span className="flex-1 text-left">Jump to a tool or page</span>
        <kbd className="hidden rounded-md border border-border bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline">{modKey} K</kbd>
      </button>

      <div className="flex items-center gap-1.5">
        <ServerStatus />
        <ThemeMenu />
      </div>
      <CommandMenu open={cmdOpen} onOpenChange={setCmdOpen} />
    </header>
  );
}
