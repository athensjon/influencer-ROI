import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatNumber, formatRelative } from "@/lib/format";

type ImpactRow = {
  business_id: string;
  post_count: number;
  total_views: number;
  total_saves: number;
  total_link_clicks: number;
  total_dm_mentions: number;
  impact_score: number;
  last_post_at: string | null;
};

type BusinessRow = { id: string; name: string; category: string | null };

type DealAgg = { active: number; pitched: number; fee_cents: number };

export default async function DashboardPage() {
  const supabase = await createClient();

  const [
    { data: impactRaw },
    { data: bizRaw },
    { data: dealsRaw },
    { count: postsCount },
  ] = await Promise.all([
    supabase.from("business_impact").select("*"),
    supabase.from("businesses").select("id, name, category"),
    supabase.from("deals").select("status, fee_cents, business_id"),
    supabase.from("posts").select("*", { count: "exact", head: true }),
  ]);

  const impact = (impactRaw ?? []) as ImpactRow[];
  const businesses = (bizRaw ?? []) as BusinessRow[];
  const deals = (dealsRaw ?? []) as {
    status: string;
    fee_cents: number | null;
    business_id: string | null;
  }[];

  const bizMap = new Map(businesses.map((b) => [b.id, b]));
  const ranked = [...impact].sort((a, b) => b.impact_score - a.impact_score);

  const totals = impact.reduce(
    (acc, r) => {
      acc.views += r.total_views;
      acc.saves += r.total_saves;
      acc.clicks += r.total_link_clicks;
      acc.dms += r.total_dm_mentions;
      acc.score += r.impact_score;
      return acc;
    },
    { views: 0, saves: 0, clicks: 0, dms: 0, score: 0 },
  );

  const dealAgg: DealAgg = deals.reduce(
    (acc, d) => {
      if (d.status === "active" || d.status === "completed") acc.active += 1;
      if (d.status === "pitched" || d.status === "negotiating") acc.pitched += 1;
      if (d.status === "active" || d.status === "completed") {
        acc.fee_cents += d.fee_cents ?? 0;
      }
      return acc;
    },
    { active: 0, pitched: 0, fee_cents: 0 },
  );

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="opacity-70 text-sm">
          Your measurable impact, per business. Use it to pitch better deals.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Stat label="Posts" value={formatNumber(postsCount ?? 0)} />
        <Stat label="Businesses tracked" value={String(businesses.length)} />
        <Stat label="Active deals" value={String(dealAgg.active)} />
        <Stat label="In pipeline" value={String(dealAgg.pitched)} />
        <Stat label="Booked" value={formatCurrency(dealAgg.fee_cents)} />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Stat label="Total views" value={formatNumber(totals.views)} muted />
        <Stat label="Saves" value={formatNumber(totals.saves)} muted />
        <Stat label="Link clicks" value={formatNumber(totals.clicks)} muted />
        <Stat label="DM mentions" value={formatNumber(totals.dms)} muted />
        <Stat label="Impact score" value={formatNumber(totals.score)} muted />
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Per-business impact</h2>
          <Link href="/discover" className="text-sm underline opacity-70 hover:opacity-100">
            Find more targets →
          </Link>
        </div>
        {ranked.length === 0 ? (
          <div className="rounded-lg border border-dashed border-black/20 dark:border-white/20 p-8 text-center text-sm opacity-60">
            Log a post tagged to a business to start seeing impact.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {ranked.map((r) => {
              const b = bizMap.get(r.business_id);
              return (
                <div
                  key={r.business_id}
                  className="rounded-lg border border-black/10 dark:border-white/10 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-medium">{b?.name ?? "Unknown"}</div>
                      <div className="text-xs opacity-60">{b?.category ?? ""}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold">
                        {formatNumber(r.impact_score)}
                      </div>
                      <div className="text-[10px] uppercase tracking-wide opacity-60">
                        impact
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-xs">
                    <Mini label="Posts" value={String(r.post_count)} />
                    <Mini label="Views" value={formatNumber(r.total_views)} />
                    <Mini label="Saves" value={formatNumber(r.total_saves)} />
                    <Mini label="Clicks" value={formatNumber(r.total_link_clicks)} />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="opacity-60">
                      last: {formatRelative(r.last_post_at)}
                    </span>
                    <Link
                      href={`/pitch?business_id=${r.business_id}`}
                      className="underline opacity-80 hover:opacity-100"
                    >
                      Draft pitch →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

function Stat({
  label,
  value,
  muted,
}: {
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border border-black/10 dark:border-white/10 p-4 ${
        muted ? "bg-black/[0.02] dark:bg-white/[0.02]" : ""
      }`}
    >
      <div className="text-[10px] uppercase opacity-60 tracking-wide">{label}</div>
      <div className="text-xl font-semibold mt-1">{value}</div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="opacity-60 text-[10px] uppercase tracking-wide">{label}</div>
      <div className="font-semibold">{value}</div>
    </div>
  );
}
