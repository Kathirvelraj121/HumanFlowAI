import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Activity, ArrowRight, Clock, FileText, Flame, Sparkles, Type } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/Statistics/StatCard";
import { ActivityChart } from "@/components/Statistics/ActivityChart";
import { ToolCard } from "@/components/Cards/ToolCard";
import { DocumentRow } from "@/components/Cards/DocumentRow";
import { EmptyState } from "@/components/Common/EmptyState";
import { dashboardService, settingsService } from "@/services/ai";
import { queryKeys } from "@/hooks/queryKeys";
import { TINTS, TOOL_BY_KEY, TOOLS } from "@/utils/constants";
import { formatCompact, formatMinutes, formatNumber, greeting, percent, textStats, timeAgo } from "@/utils/format";
import { cn } from "@/utils/cn";

const TEXT_TOOLS = TOOLS.filter((t) => t.key !== "citation");

/** The dashboard's opening move: paste once, then pick what to do with it. */
function Composer() {
  const [text, setText] = useState("");
  const navigate = useNavigate();
  const words = textStats(text).words;
  return (
    <Card className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-64 rounded-full bg-accent/10 blur-3xl" />
      <CardContent className="relative p-6">
        <label htmlFor="composer" className="text-[15px] font-semibold">What are you working on?</label>
        <p className="mt-0.5 text-[13px] text-muted-foreground">Paste a draft, then choose a tool. Your text goes with you.</p>
        <textarea
          id="composer"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type your text here…"
          className="scrollbar-thin mt-4 h-36 w-full resize-none rounded-[14px] border border-border bg-background/60 p-4 text-[15px] leading-relaxed outline-none transition-[border,box-shadow] placeholder:text-subtle focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/10"
        />
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {TEXT_TOOLS.map((tool) => (
            <button
              key={tool.key}
              disabled={!words}
              onClick={() => navigate(tool.path, { state: { text } })}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-surface px-3.5 text-[13px] font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary disabled:pointer-events-none disabled:opacity-45"
            >
              <tool.icon className="size-4" />
              {tool.label}
            </button>
          ))}
          <span className="tabular ml-auto text-xs text-muted-foreground">{words ? `${formatNumber(words)} words` : ""}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function UsageByTool({ data, loading }) {
  const max = Math.max(1, ...(data ?? []).map((d) => d.count));
  return (
    <Card>
      <CardHeader><div><CardTitle>Tools you use</CardTitle><CardDescription>Runs per tool, all time</CardDescription></div></CardHeader>
      <CardContent className="space-y-3.5">
        {loading
          ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-6" />)
          : data.map((d) => {
              const tool = TOOL_BY_KEY[d.tool];
              return (
                <div key={d.tool} className="flex items-center gap-3">
                  <span className={cn("grid size-7 shrink-0 place-items-center rounded-[9px]", TINTS[tool.tint])}><tool.icon className="size-3.5" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between text-[12.5px]">
                      <span className="truncate font-medium">{tool.label}</span>
                      <span className="tabular text-muted-foreground">{d.count}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                      <div className="h-full rounded-full bg-brand-gradient" style={{ width: `${(d.count / max) * 100}%`, opacity: d.count ? 1 : 0 }} />
                    </div>
                  </div>
                </div>
              );
            })}
      </CardContent>
    </Card>
  );
}

function RecentActivity({ items, loading }) {
  return (
    <Card>
      <CardHeader><div><CardTitle>Recent activity</CardTitle><CardDescription>Your latest runs</CardDescription></div></CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-4">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-9" />)}</div>
        ) : !items?.length ? (
          <EmptyState icon={Activity} title="Nothing yet" description="Runs from any tool show up here." className="py-6" />
        ) : (
          <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[13px] before:top-2 before:w-px before:bg-border">
            {items.map((a) => {
              const tool = TOOL_BY_KEY[a.tool];
              return (
                <li key={a.id} className="relative flex gap-3">
                  <span className={cn("relative z-10 grid size-[27px] shrink-0 place-items-center rounded-full ring-4 ring-surface", TINTS[tool.tint])}><tool.icon className="size-3.5" /></span>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-[13px] leading-snug text-foreground">{a.description}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{a.title}, {timeAgo(a.created_at)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const stats = useQuery({ queryKey: queryKeys.stats(14), queryFn: () => dashboardService.stats(14) });
  const recent = useQuery({ queryKey: queryKeys.recent, queryFn: () => dashboardService.recent(6) });
  const activity = useQuery({ queryKey: queryKeys.activity, queryFn: () => dashboardService.activity(7) });
  const profile = useQuery({ queryKey: queryKeys.profile, queryFn: settingsService.getProfile });
  const s = stats.data;
  const firstName = profile.data?.name?.split(" ")[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight">{greeting()}{firstName ? `, ${firstName}` : ""}</h1>
          <p className="mt-1 text-[13.5px] text-muted-foreground">
            {s?.streak_days ? `You've written ${s.streak_days} ${s.streak_days === 1 ? "day" : "days"} in a row. Keep it going.` : "Pick up where you left off, or start something new."}
          </p>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2"><Composer /></div>
        <Card>
          <CardHeader><div><CardTitle>Quick actions</CardTitle><CardDescription>Open a tool with a blank page</CardDescription></div></CardHeader>
          <CardContent className="grid grid-cols-1 gap-0.5 px-3.5 pt-3 sm:grid-cols-2 xl:grid-cols-1">
            {TOOLS.map((tool) => <ToolCard key={tool.key} tool={tool} compact />)}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={FileText} label="Documents" tint="primary" loading={stats.isLoading}
          value={formatNumber(s?.total_documents)} detail={`${formatNumber(s?.documents_this_week)} this week`} />
        <StatCard icon={Type} label="Words processed" tint="accent" loading={stats.isLoading}
          value={formatCompact(s?.total_words)} detail={`${formatCompact(s?.words_this_week)} this week`} />
        <StatCard icon={Sparkles} label="Average human score" tint="success" loading={stats.isLoading}
          value={s?.avg_human_score != null ? percent(s.avg_human_score) : "—"} detail="From Humanizer and AI Detector runs" />
        <StatCard icon={Clock} label="Time saved" tint="warning" loading={stats.isLoading}
          value={formatMinutes(s?.time_saved_minutes)} detail={s?.streak_days ? <span className="inline-flex items-center gap-1"><Flame className="size-3 text-warning" />{s.streak_days}-day streak</span> : "Estimated vs. editing by hand"} />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div><CardTitle>Words processed</CardTitle><CardDescription>Last 14 days</CardDescription></div>
            <span className="tabular text-sm font-medium">{formatNumber(s?.daily?.reduce((a, d) => a + d.words, 0))} words</span>
          </CardHeader>
          <CardContent className="pt-2">{stats.isLoading ? <Skeleton className="h-[272px]" /> : <ActivityChart data={s?.daily} />}</CardContent>
        </Card>
        <UsageByTool data={s?.by_tool} loading={stats.isLoading} />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div><CardTitle>Recent documents</CardTitle><CardDescription>Saved automatically from every tool</CardDescription></div>
            <Button variant="ghost" size="sm" asChild><Link to="/history">View all <ArrowRight /></Link></Button>
          </CardHeader>
          <CardContent className="px-3 pt-3">
            {recent.isLoading ? (
              <div className="space-y-2 px-3">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>
            ) : !recent.data?.length ? (
              <EmptyState icon={FileText} title="No documents yet" description="Paste some text above and run any tool. Results are saved here." />
            ) : (
              recent.data.map((doc) => <DocumentRow key={doc.id} doc={doc} onOpen={() => navigate(`/history?open=${doc.id}`)} />)
            )}
          </CardContent>
        </Card>
        <RecentActivity items={activity.data} loading={activity.isLoading} />
      </div>
    </div>
  );
}
