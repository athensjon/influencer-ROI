import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatNumber, formatRelative } from "@/lib/format";
import { pitchScore, scoreTier } from "@/lib/score";
import { trackBusiness, untrackBusiness } from "./actions";

type DiscoveryRow = {
  id: string;
  name: string;
  category: string | null;
  address: string | null;
  instagram: string | null;
  ig_followers: number | null;
  ig_last_post_at: string | null;
  runs_ads: boolean | null;
};

type TrackedRow = { id: string; discovery_id: string | null };

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const supabase = await createClient();
  const { category } = await searchParams;

  let query = supabase
    .from("discovery_businesses")
    .select("id, name, category, address, instagram, ig_followers, ig_last_post_at, runs_ads")
    .eq("city", "Toronto");
  if (category) query = query.eq("category", category);

  const { data: raw } = await query;
  const rows = (raw ?? []) as DiscoveryRow[];

  const { data: mine } = await supabase
    .from("businesses")
    .select("id, discovery_id");
  const tracked = new Map<string, string>(
    ((mine ?? []) as TrackedRow[])
      .filter((b) => b.discovery_id)
      .map((b) => [b.discovery_id as string, b.id]),
  );

  const ranked = rows
    .map((r) => ({ ...r, score: pitchScore(r) }))
    .sort((a, b) => b.score - a.score);

  const categories = Array.from(
    new Set(rows.map((r) => r.category).filter((c): c is string => !!c)),
  ).sort();

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Discover</h1>
        <p className="opacity-70 text-sm">
          Toronto businesses ranked by IG presence, recency, and ad activity.
          Hotter = likelier to pay.
        </p>
      </div>

      <div className="flex gap-2 text-xs flex-wrap">
        <FilterChip href="/discover" active={!category}>All</FilterChip>
        {categories.map((c) => (
          <FilterChip key={c} href={`/discover?category=${c}`} active={category === c}>
            {c}
          </FilterChip>
        ))}
      </div>

      <div className="rounded-lg border border-black/10 dark:border-white/10 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-black/5 dark:bg-white/5 text-left text-xs uppercase opacity-70">
            <tr>
              <th className="p-3">Business</th>
              <th className="p-3">Category</th>
              <th className="p-3">Followers</th>
              <th className="p-3">Last post</th>
              <th className="p-3">Ads</th>
              <th className="p-3">Score</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((r) => {
              const tier = scoreTier(r.score);
              const trackedId = tracked.get(r.id);
              return (
                <tr key={r.id} className="border-t border-black/5 dark:border-white/5">
                  <td className="p-3">
                    <div className="font-medium">{r.name}</div>
                    {r.instagram && (
                      <a
                        href={`https://instagram.com/${r.instagram}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs opacity-60 hover:opacity-100"
                      >
                        @{r.instagram}
                      </a>
                    )}
                  </td>
                  <td className="p-3 opacity-80">{r.category ?? "—"}</td>
                  <td className="p-3">{formatNumber(r.ig_followers)}</td>
                  <td className="p-3 opacity-80">{formatRelative(r.ig_last_post_at)}</td>
                  <td className="p-3 opacity-80">{r.runs_ads ? "yes" : "no"}</td>
                  <td className="p-3">
                    <span className={`inline-flex items-center gap-2 rounded-full border px-2 py-0.5 text-xs ${tier.color}`}>
                      <span className="font-semibold">{r.score}</span>
                      <span className="uppercase tracking-wide">{tier.label}</span>
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    {trackedId ? (
                      <div className="flex gap-2 justify-end">
                        <Link
                          href={`/deals?business_id=${trackedId}`}
                          className="text-xs underline opacity-80 hover:opacity-100"
                        >
                          Pitch
                        </Link>
                        <form action={untrackBusiness}>
                          <input type="hidden" name="business_id" value={trackedId} />
                          <button className="text-xs opacity-60 hover:opacity-100 underline">
                            Untrack
                          </button>
                        </form>
                      </div>
                    ) : (
                      <form action={trackBusiness}>
                        <input type="hidden" name="discovery_id" value={r.id} />
                        <button className="rounded bg-foreground text-background text-xs px-3 py-1.5 hover:opacity-90">
                          Track
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
            {ranked.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center opacity-60">
                  No businesses match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FilterChip({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-3 py-1 ${
        active
          ? "border-foreground bg-foreground text-background"
          : "border-black/10 dark:border-white/10 opacity-70 hover:opacity-100"
      }`}
    >
      {children}
    </Link>
  );
}
