import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, FileText, Target, Type, User } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/Common/PageHeader";
import { Field } from "@/components/Common/Field";
import { StatCard } from "@/components/Statistics/StatCard";
import { Spinner } from "@/components/Loader/Loader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { queryKeys } from "@/hooks/queryKeys";
import { dashboardService, settingsService } from "@/services/ai";
import { TOOL_BY_KEY } from "@/utils/constants";
import { formatCompact, formatDate, formatNumber } from "@/utils/format";
import { cn } from "@/utils/cn";

const COLORS = ["#2563EB", "#7C3AED", "#0891B2", "#059669", "#D97706", "#DB2777", "#475569"];

export default function Profile() {
  const qc = useQueryClient();
  const { data: profile, isLoading } = useQuery({ queryKey: queryKeys.profile, queryFn: settingsService.getProfile });
  const { data: stats } = useQuery({ queryKey: queryKeys.stats(14), queryFn: () => dashboardService.stats(14) });
  const [form, setForm] = useState(null);
  useEffect(() => {
    if (profile && !form) setForm({ name: profile.name, email: profile.email, role: profile.role, bio: profile.bio, avatar_color: profile.avatar_color, words_goal: profile.words_goal });
  }, [profile, form]);

  const save = useMutation({
    mutationFn: settingsService.saveProfile,
    onSuccess: (p) => { qc.setQueryData(queryKeys.profile, p); toast.success("Profile saved"); },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading || !form) return <div className="space-y-5"><Skeleton className="h-12 w-72" /><Skeleton className="h-96" /></div>;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const dirty = Object.keys(form).some((k) => String(form[k]) !== String(profile[k]));
  const initials = (form.name || "W").split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  const goalPct = Math.min(100, Math.round((profile.words_this_month / profile.words_goal) * 100));
  const favoriteTool = stats?.by_tool?.reduce((a, b) => (b.count > (a?.count ?? 0) ? b : a), null);

  return (
    <div className="max-w-5xl">
      <PageHeader icon={User} title="Profile" description="How you appear in this workspace, and your writing goal." />
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><div><CardTitle>About you</CardTitle><CardDescription>Shown in the top bar and on the dashboard.</CardDescription></div></CardHeader>
          <CardContent>
            <form className="space-y-5" onSubmit={(e) => {
              e.preventDefault();
              if (!form.name.trim()) return toast.error("Add your name first.");
              save.mutate({ ...form, name: form.name.trim(), words_goal: Number(form.words_goal) || 10000 });
            }}>
              <div className="flex items-center gap-5">
                <span className="grid size-16 shrink-0 place-items-center rounded-full text-xl font-semibold text-white shadow-soft" style={{ background: form.avatar_color }}>{initials}</span>
                <div>
                  <p className="text-[13px] font-medium">Avatar colour</p>
                  <div className="mt-2 flex gap-2">
                    {COLORS.map((c) => (
                      <button key={c} type="button" onClick={() => setForm((f) => ({ ...f, avatar_color: c }))} aria-label={`Colour ${c}`} aria-pressed={form.avatar_color === c}
                        className={cn("grid size-7 place-items-center rounded-full ring-offset-2 ring-offset-surface transition", form.avatar_color === c && "ring-2 ring-foreground/30")} style={{ background: c }}>
                        {form.avatar_color === c && <Check className="size-3.5 text-white" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name" htmlFor="p-name"><Input id="p-name" value={form.name} onChange={set("name")} required /></Field>
                <Field label="Email" htmlFor="p-email" hint="Optional. Only used for display."><Input id="p-email" type="email" value={form.email} onChange={set("email")} /></Field>
                <Field label="Role" htmlFor="p-role"><Input id="p-role" value={form.role} onChange={set("role")} placeholder="e.g. Content strategist" /></Field>
                <Field label="Monthly word goal" htmlFor="p-goal"><Input id="p-goal" type="number" min={100} step={500} value={form.words_goal} onChange={set("words_goal")} /></Field>
              </div>
              <Field label="Bio" htmlFor="p-bio"><Textarea id="p-bio" value={form.bio} onChange={set("bio")} rows={3} maxLength={1000} placeholder="What do you write?" /></Field>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" disabled={!dirty} onClick={() => setForm(null)}>Discard changes</Button>
                <Button type="submit" disabled={!dirty || save.isPending}>{save.isPending && <Spinner />} Save profile</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader><div><CardTitle>Monthly goal</CardTitle><CardDescription>Words processed in the last 30 days</CardDescription></div></CardHeader>
            <CardContent>
              <p className="tabular text-[28px] font-semibold tracking-[-0.03em]">{formatCompact(profile.words_this_month)} <span className="text-base font-medium text-muted-foreground">/ {formatCompact(profile.words_goal)}</span></p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-brand-gradient" style={{ width: `${goalPct}%` }} /></div>
              <p className="mt-2 text-xs text-muted-foreground">{goalPct >= 100 ? "Goal reached. Nice work." : `${formatNumber(profile.words_goal - profile.words_this_month)} words to go`}</p>
            </CardContent>
          </Card>
          <StatCard icon={FileText} label="Documents" value={formatNumber(profile.documents_total)} detail={`Writing here since ${formatDate(profile.created_at)}`} />
          <StatCard icon={Type} tint="accent" label="Total words" value={formatCompact(stats?.total_words)} detail={favoriteTool?.count ? `Most used: ${TOOL_BY_KEY[favoriteTool.tool].label}` : "Run a tool to get started"} />
          <StatCard icon={Target} tint="success" label="Current streak" value={`${stats?.streak_days ?? 0} ${stats?.streak_days === 1 ? "day" : "days"}`} detail="Days in a row with at least one run" />
        </div>
      </div>
    </div>
  );
}
