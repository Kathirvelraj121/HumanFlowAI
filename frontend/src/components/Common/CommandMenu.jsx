import { Command } from "cmdk";
import { useNavigate } from "react-router";
import { Home, Search } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { NAV_SECTIONS, TOOLS } from "@/utils/constants";

export function CommandMenu({ open, onOpenChange }) {
  const navigate = useNavigate();
  const go = (path) => {
    onOpenChange(false);
    navigate(path);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent hideClose className="top-[20%] max-w-xl translate-y-0 overflow-hidden border-white/20 bg-[#0a0b10]/98 p-0 data-[state=open]:animate-none">
        <DialogTitle className="sr-only">Go to a page or tool</DialogTitle>
        <Command loop className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.16em] [&_[cmdk-group-heading]]:text-zinc-500">
          <div className="flex items-center gap-2.5 border-b border-white/10 px-4">
            <Search className="size-4 text-amber-400" />
            <Command.Input autoFocus placeholder="Jump to a tool or command…" className="h-12 flex-1 bg-transparent font-mono text-sm text-white outline-none placeholder:text-zinc-500" />
            <kbd className="rounded border border-white/15 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">ESC</kbd>
          </div>
          <Command.List className="scrollbar-thin max-h-80 overflow-y-auto p-2">
            <Command.Empty className="py-8 text-center font-mono text-xs text-zinc-500">No matching command.</Command.Empty>
            <Command.Group heading="Realm">
              <Command.Item
                value="Home Showcase Overview Landing"
                onSelect={() => go("/")}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 font-mono text-xs text-zinc-200 data-[selected=true]:bg-amber-500/18 data-[selected=true]:text-amber-200"
              >
                <Home className="size-4 opacity-75" />
                <span className="font-semibold uppercase tracking-wider">Showcase Home</span>
                <span className="truncate text-[11px] text-zinc-500">Interactive 3D realm & writing arsenal</span>
              </Command.Item>
            </Command.Group>
            {NAV_SECTIONS.map((section) => (
              <Command.Group key={section.label} heading={section.label}>
                {section.items.map((item) => {
                  const tool = TOOLS.find((t) => t.path === item.path);
                  return (
                    <Command.Item
                      key={item.path}
                      value={`${item.label} ${tool?.blurb ?? ""}`}
                      onSelect={() => go(item.path)}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 font-mono text-xs text-zinc-200 data-[selected=true]:bg-amber-500/18 data-[selected=true]:text-amber-200"
                    >
                      <item.icon className="size-4 opacity-75" />
                      <span className="font-semibold uppercase tracking-wider">{item.label}</span>
                      {tool && <span className="truncate text-[11px] text-zinc-500">{tool.blurb}</span>}
                    </Command.Item>
                  );
                })}
              </Command.Group>
            ))}
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
