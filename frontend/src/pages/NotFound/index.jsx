import { Link } from "react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToolCard } from "@/components/Cards/ToolCard";
import { TOOLS } from "@/utils/constants";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl py-16 text-center">
      <p className="text-gradient text-[88px] font-bold leading-none tracking-[-0.05em]">404</p>
      <h1 className="mt-4 text-[22px] font-semibold">This page doesn't exist</h1>
      <p className="mt-2 text-[14px] text-muted-foreground">The link may be broken, or the page was moved. Pick a tool instead, or go back to the dashboard.</p>
      <Button className="mt-6" asChild><Link to="/"><ArrowLeft /> Back to dashboard</Link></Button>
      <div className="mt-10 grid gap-2 text-left sm:grid-cols-2">
        {TOOLS.slice(0, 6).map((t) => <ToolCard key={t.key} tool={t} />)}
      </div>
    </div>
  );
}
