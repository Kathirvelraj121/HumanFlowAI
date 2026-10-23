import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/Loader/Loader";
import { fileService } from "@/services/ai";
import { EXPORT_FORMATS } from "@/utils/constants";

export function ExportMenu({ content, title = "HumanWrite document", disabled, label = false }) {
  const [busy, setBusy] = useState(false);
  const run = async (format) => {
    setBusy(true);
    try {
      const name = await fileService.export({ content, title, format });
      toast.success(`Downloaded ${name}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={label ? "secondary" : "ghost"} size={label ? "sm" : "icon-sm"} disabled={disabled || !content || busy} aria-label="Download">
          {busy ? <Spinner /> : <Download />}
          {label && "Download"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel>Download as</DropdownMenuLabel>
        {EXPORT_FORMATS.map((f) => (
          <DropdownMenuItem key={f.value} onSelect={() => run(f.value)}>
            <span className="flex-1">{f.label}</span>
            <span className="text-xs text-muted-foreground">{f.ext}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
