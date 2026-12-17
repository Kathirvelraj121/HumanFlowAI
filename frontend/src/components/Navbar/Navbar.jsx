import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import { LogIn, LogOut, Menu, Search, User, Wifi, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { CommandMenu } from "@/components/Common/CommandMenu";
import { Logo } from "@/components/Common/Logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip } from "@/components/ui/tooltip";
import { useAuth } from "@/context/AuthContext";
import { useHealth } from "@/hooks/useHealth";
import { useHotkey } from "@/hooks/useHotkey";
import { TOOLS } from "@/utils/constants";
import { cn } from "@/utils/cn";

const SHORT_LABELS = {
  humanizer: "Humanizer",
  paraphraser: "Paraphraser",
  summarizer: "Summarizer",
  citation: "Citations",
  crossref_references: "References",
  doi_checker: "DOI Check",
};

function ServerBeacon() {
  const { data, isError } = useHealth();

  if (isError) {
    return (
      <Tooltip content="Backend offline — start FastAPI: uvicorn main:app --port 8000">
        <span className="grid size-12 place-items-center border-l border-white/12 text-red-400/80 transition-colors hover:bg-white/[0.04]">
          <span className="relative grid place-items-center">
            <WifiOff className="size-4" />
            <span className="absolute -right-1 -top-1 size-1.5 rounded-full bg-red-500" />
          </span>
        </span>
      </Tooltip>
    );
  }

  const online = data?.status === "ok";
  const tip = !data
    ? "Connecting to HumanFlow local API…"
    : online
      ? "Backend & NVIDIA NIM API pipeline online"
      : `API status: ${data.status}`;

  return (
    <Tooltip content={tip}>
      <span className="grid size-12 place-items-center border-l border-white/12 text-zinc-300 transition-colors hover:bg-white/[0.04]">
        <span className="relative grid place-items-center">
          <Wifi className={cn("size-4", online ? "text-emerald-400" : "text-amber-400")} />
          <span
            className={cn(
              "absolute -right-1 -top-1 size-1.5 rounded-full",
              online
                ? "bg-emerald-400 shadow-[0_0_8px_#10b981]"
                : "bg-amber-400 shadow-[0_0_8px_#f59e0b]",
            )}
          />
        </span>
      </span>
    </Tooltip>
  );
}

function AccountSlot() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  if (!isAuthenticated) {
    return (
      <NavLink
        to="/login"
        className={({ isActive }) =>
          cn(
            "flex items-center gap-1.5 border-l border-white/12 px-4 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
            isActive
              ? "bg-amber-500/18 text-amber-200"
              : "text-amber-300 hover:bg-amber-500/12 hover:text-amber-200",
          )
        }
      >
        <LogIn className="size-3.5" />
        <span className="hidden sm:inline">Login</span>
      </NavLink>
    );
  }

  const initials = (user.name || user.email || "U")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 border-l border-white/12 px-3.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-200 transition-colors hover:bg-white/[0.05] hover:text-amber-200"
          aria-label="Account menu"
        >
          <span className="grid size-6 place-items-center rounded border border-amber-400/50 bg-amber-500/15 font-display text-[10px] font-bold text-amber-300">
            {initials}
          </span>
          <span className="hidden max-w-24 truncate sm:inline">{user.name}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuLabel className="normal-case">
          <div className="font-mono text-xs font-semibold text-white">{user.name}</div>
          <div className="truncate font-mono text-[10px] text-zinc-400">{user.email}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate("/humanizer")}>
          <User className="size-3.5" />
          <span>Open Workspace</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            logout();
            toast.success("Signed out");
            navigate("/login");
          }}
        >
          <LogOut className="size-3.5" />
          <span>Sign Out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Navbar({ onOpenMobile }) {
  const [cmdOpen, setCmdOpen] = useState(false);
  useHotkey("k", () => setCmdOpen((o) => !o));

  return (
    <header className="sticky top-0 z-30 flex h-12 items-stretch justify-between border-b border-white/15 bg-[#06070b]/85 backdrop-blur-xl">
      {/* Left Brand Compartment */}
      <div className="flex items-stretch">
        <button
          type="button"
          onClick={onOpenMobile}
          className="grid w-12 place-items-center border-r border-white/12 text-zinc-300 hover:bg-white/[0.05] hover:text-white lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="size-4" />
        </button>

        <Link
          to="/"
          className="flex items-center border-r border-white/12 px-4 transition-colors hover:bg-white/[0.03] sm:px-6"
        >
          <Logo />
        </Link>
      </div>

      {/* Center Horizontal HUD Nav Links */}
      <nav aria-label="Primary" className="hidden items-stretch gap-1 px-4 lg:flex">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            cn(
              "relative flex items-center px-3 font-mono text-[11px] font-medium uppercase tracking-[0.14em] transition-colors",
              isActive ? "text-white" : "text-zinc-400 hover:text-white",
            )
          }
        >
          {({ isActive }) => (
            <>
              <span>Realm</span>
              {isActive && (
                <span className="absolute inset-x-2 bottom-0 h-[2px] bg-amber-400 shadow-[0_0_10px_#f59e0b]" />
              )}
            </>
          )}
        </NavLink>

        {TOOLS.map((tool) => (
          <NavLink
            key={tool.key}
            to={tool.path}
            className={({ isActive }) =>
              cn(
                "relative flex items-center px-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] transition-colors",
                isActive ? "text-amber-300" : "text-zinc-400 hover:text-white",
              )
            }
          >
            {({ isActive }) => (
              <>
                <span>{SHORT_LABELS[tool.key] || tool.label}</span>
                {isActive && (
                  <span className="absolute inset-x-2 bottom-0 h-[2px] bg-amber-400 shadow-[0_0_10px_#f59e0b]" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Right Icon & Account Compartments */}
      <div className="flex items-stretch">
        <AccountSlot />

        <Tooltip content="Command palette (Ctrl + K)">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="grid w-12 place-items-center border-l border-white/12 text-zinc-300 transition-colors hover:bg-white/[0.05] hover:text-amber-300"
            aria-label="Open command search"
          >
            <Search className="size-4" />
          </button>
        </Tooltip>

        <ServerBeacon />
      </div>

      <CommandMenu open={cmdOpen} onOpenChange={setCmdOpen} />
    </header>
  );
}
