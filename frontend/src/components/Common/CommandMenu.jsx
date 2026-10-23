import { Command } from "cmdk";
import { useNavigate } from "react-router";
import { Search } from "lucide-react";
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
      <DialogContent hideClose className="top-[22%] max-w-xl translate-y-0 overflow-hidden p-0 data-[state=open]:animate-none">
        <DialogTitle className="sr-only">Go to a page or tool</DialogTitle>
        <Command loop className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground">
          <div className="flex items-center gap-2.5 border-b border-border px-4">
            <Search className="size-4 text-muted-foreground" />
            <Command.Input autoFocus placeholder="Search tools and pages…" className="h-12 flex-1 bg-transparent text-[15px] outline-none placeholder:text-subtle" />
          </div>
          <Command.List className="scrollbar-thin max-h-80 overflow-y-auto p-2">
            <Command.Empty className="py-8 text-center text-sm text-muted-foreground">No matching page.</Command.Empty>
            {NAV_SECTIONS.map((section) => (
              <Command.Group key={section.label} heading={section.label}>
                {section.items.map((item) => {
                  const tool = TOOLS.find((t) => t.path === item.path);
                  return (
                    <Command.Item
                      key={item.path}
                      value={`${item.label} ${tool?.blurb ?? ""}`}
                      onSelect={() => go(item.path)}
                      className="flex cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm data-[selected=true]:bg-primary-soft data-[selected=true]:text-primary"
                    >
                      <item.icon className="size-4 opacity-70" />
                      <span className="font-medium">{item.label}</span>
                      {tool && <span className="truncate text-xs text-muted-foreground">{tool.blurb}</span>}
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
