import { Link } from "react-router";
import { ArrowLeft } from "lucide-react";
import { EmberButton } from "@/components/Hud/EmberButton";
import { ToolCard } from "@/components/Cards/ToolCard";
import { TOOLS } from "@/utils/constants";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl py-16 text-center">
      <p className="font-display text-[88px] font-black leading-none tracking-[0.08em] text-gradient">404</p>
      <h1 className="mt-4 font-display text-xl font-bold uppercase tracking-[0.14em] text-white">
        Sector Not Found
      </h1>
      <p className="mt-2 font-mono text-xs text-zinc-400">
        This coordinate does not exist in HumanFlow AI. Return to the realm or launch a tool directly.
      </p>
      <div className="mt-6 flex justify-center">
        <EmberButton to="/">
          <ArrowLeft className="size-3.5" /> Return to Realm
        </EmberButton>
      </div>
      <div className="mt-12 grid gap-3 text-left sm:grid-cols-2">
        {TOOLS.slice(0, 6).map((t) => <ToolCard key={t.key} tool={t} />)}
      </div>
    </div>
  );
}
