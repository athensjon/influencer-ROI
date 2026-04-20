import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { TEMPLATES, type PitchContext } from "@/lib/pitch";
import { CopyButton } from "./copy-button";

type BusinessOption = {
  id: string;
  name: string;
  category: string | null;
};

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

type Profile = { handle: string | null; display_name: string | null };

export default async function PitchPage({
  searchParams,
}: {
  searchParams: Promise<{ business_id?: string; template?: string }>;
}) {
  const supabase = await createClient();
  const { business_id, template } = await searchParams;

  const [{ data: rawBiz }, { data: profileRaw }] = await Promise.all([
    supabase.from("businesses").select("id, name, category").order("name"),
    supabase.from("profiles").select("handle, display_name").maybeSingle(),
  ]);

  const businesses = (rawBiz ?? []) as BusinessOption[];
  const profile = (profileRaw ?? { handle: null, display_name: null }) as Profile;

  const selectedId = business_id ?? businesses[0]?.id ?? null;
  const selected = selectedId ? businesses.find((b) => b.id === selectedId) : null;

  let impact: ImpactRow | null = null;
  if (selectedId) {
    const { data } = await supabase
      .from("business_impact")
      .select("*")
      .eq("business_id", selectedId)
      .maybeSingle();
    impact = (data ?? null) as ImpactRow | null;
  }

  const context: PitchContext | null = selected
    ? {
        creatorName: profile.display_name ?? "a local creator",
        creatorHandle: profile.handle,
        businessName: selected.name,
        category: selected.category,
        postCount: impact?.post_count ?? 0,
        views: impact?.total_views ?? 0,
        saves: impact?.total_saves ?? 0,
        linkClicks: impact?.total_link_clicks ?? 0,
        dmMentions: impact?.total_dm_mentions ?? 0,
        impactScore: impact?.impact_score ?? 0,
        lastPostAt: impact?.last_post_at ?? null,
      }
    : null;

  const activeTemplate =
    TEMPLATES.find((t) => t.id === template) ?? TEMPLATES[0];

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Pitch</h1>
        <p className="opacity-70 text-sm">
          Templates auto-fill your numbers for the selected business. Copy, tweak,
          send.
        </p>
      </div>

      {businesses.length === 0 ? (
        <div className="rounded-lg border border-dashed border-black/20 dark:border-white/20 p-8 text-center text-sm opacity-70">
          Track a business on{" "}
          <Link href="/discover" className="underline">
            Discover
          </Link>{" "}
          first.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 text-xs">
            {businesses.map((b) => (
              <Link
                key={b.id}
                href={`/pitch?business_id=${b.id}${template ? `&template=${template}` : ""}`}
                className={`rounded-full border px-3 py-1 ${
                  b.id === selectedId
                    ? "border-foreground bg-foreground text-background"
                    : "border-black/10 dark:border-white/10 opacity-70 hover:opacity-100"
                }`}
              >
                {b.name}
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            {TEMPLATES.map((t) => (
              <Link
                key={t.id}
                href={`/pitch?business_id=${selectedId ?? ""}&template=${t.id}`}
                className={`rounded border px-3 py-2 ${
                  t.id === activeTemplate.id
                    ? "border-foreground"
                    : "border-black/10 dark:border-white/10 opacity-70 hover:opacity-100"
                }`}
              >
                <div className="font-semibold">{t.name}</div>
                <div className="opacity-70 mt-0.5">{t.blurb}</div>
              </Link>
            ))}
          </div>

          {context && (
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-lg border border-black/10 dark:border-white/10 p-4 space-y-2 text-sm">
                <div className="text-xs uppercase opacity-60 tracking-wide">
                  Your numbers for {context.businessName}
                </div>
                <Row k="Posts" v={context.postCount} />
                <Row k="Views" v={context.views} />
                <Row k="Saves" v={context.saves} />
                <Row k="Link clicks" v={context.linkClicks} />
                <Row k="DM mentions" v={context.dmMentions} />
                <Row k="Impact" v={context.impactScore} bold />
                {context.postCount === 0 && (
                  <div className="text-xs opacity-60 pt-2 border-t border-black/5 dark:border-white/5">
                    No posts yet for this business. The cold-intro template works
                    best.
                  </div>
                )}
              </div>

              <div className="md:col-span-2 rounded-lg border border-black/10 dark:border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs uppercase opacity-60 tracking-wide">
                    Subject
                  </div>
                  <CopyButton text={activeTemplate.subject(context)} />
                </div>
                <div className="rounded border border-black/10 dark:border-white/10 p-2 text-sm bg-black/[0.02] dark:bg-white/[0.02]">
                  {activeTemplate.subject(context)}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="text-xs uppercase opacity-60 tracking-wide">
                    Body
                  </div>
                  <CopyButton text={activeTemplate.body(context)} />
                </div>
                <pre className="rounded border border-black/10 dark:border-white/10 p-3 text-sm whitespace-pre-wrap font-sans bg-black/[0.02] dark:bg-white/[0.02]">
                  {activeTemplate.body(context)}
                </pre>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function Row({ k, v, bold }: { k: string; v: number; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="opacity-70">{k}</span>
      <span className={bold ? "font-semibold" : ""}>{v.toLocaleString()}</span>
    </div>
  );
}
