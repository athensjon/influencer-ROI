import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/format";
import { createDeal, deleteDeal } from "./actions";
import { StatusSelect } from "./status-select";

const COLUMNS: { key: DealStatus; label: string }[] = [
  { key: "pitched", label: "Pitched" },
  { key: "negotiating", label: "Negotiating" },
  { key: "active", label: "Active" },
  { key: "completed", label: "Completed" },
  { key: "lost", label: "Lost" },
];

type DealStatus = "pitched" | "negotiating" | "active" | "completed" | "lost";

type DealRow = {
  id: string;
  title: string;
  status: DealStatus;
  fee_cents: number | null;
  currency: string | null;
  deliverables: string | null;
  business_id: string | null;
  businesses: { name: string } | null;
};

type BusinessOption = { id: string; name: string };

export default async function DealsPage({
  searchParams,
}: {
  searchParams: Promise<{ business_id?: string }>;
}) {
  const supabase = await createClient();
  const { business_id: preselect } = await searchParams;

  const [{ data: rawDeals }, { data: rawBiz }] = await Promise.all([
    supabase
      .from("deals")
      .select(
        "id, title, status, fee_cents, currency, deliverables, business_id, businesses(name)",
      )
      .order("created_at", { ascending: false }),
    supabase.from("businesses").select("id, name").order("name"),
  ]);

  const deals = (rawDeals ?? []) as unknown as DealRow[];
  const businesses = (rawBiz ?? []) as BusinessOption[];

  const byStatus = new Map<DealStatus, DealRow[]>(COLUMNS.map((c) => [c.key, []]));
  for (const d of deals) {
    byStatus.get(d.status)?.push(d);
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Deals</h1>
        <p className="opacity-70 text-sm">
          Pipeline of pitches and paid partnerships. Move cards through stages as
          you hear back.
        </p>
      </div>

      <form
        action={createDeal}
        className="rounded-lg border border-black/10 dark:border-white/10 p-4 grid gap-3 sm:grid-cols-4"
      >
        <label className="flex flex-col gap-1 text-xs sm:col-span-1">
          <span className="opacity-70 uppercase tracking-wide">Business</span>
          <select
            name="business_id"
            className="input"
            required
            defaultValue={preselect ?? ""}
          >
            <option value="" disabled>
              Pick a tracked business
            </option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs sm:col-span-2">
          <span className="opacity-70 uppercase tracking-wide">Title</span>
          <input name="title" required className="input" placeholder="Summer patio feature" />
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span className="opacity-70 uppercase tracking-wide">Fee (CAD)</span>
          <input type="number" name="fee" min={0} step="0.01" defaultValue={0} className="input" />
        </label>
        <label className="flex flex-col gap-1 text-xs sm:col-span-4">
          <span className="opacity-70 uppercase tracking-wide">Deliverables</span>
          <input name="deliverables" className="input" placeholder="1 Reel + 3 Stories" />
        </label>
        <div className="sm:col-span-4 flex justify-end">
          <button className="btn">Create deal</button>
        </div>
      </form>

      <div className="grid gap-3 grid-cols-1 md:grid-cols-5">
        {COLUMNS.map((col) => {
          const items = byStatus.get(col.key) ?? [];
          return (
            <div
              key={col.key}
              className="rounded-lg border border-black/10 dark:border-white/10 p-3 bg-black/[0.02] dark:bg-white/[0.02] flex flex-col gap-2 min-h-[160px]"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wide">
                  {col.label}
                </span>
                <span className="opacity-60">{items.length}</span>
              </div>
              {items.map((d) => (
                <div
                  key={d.id}
                  className="rounded border border-black/10 dark:border-white/10 bg-background p-3 text-sm space-y-2"
                >
                  <div className="font-medium leading-tight">{d.title}</div>
                  <div className="text-xs opacity-70">
                    {d.businesses?.name ?? "—"}
                  </div>
                  {d.deliverables && (
                    <div className="text-xs opacity-60">{d.deliverables}</div>
                  )}
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">
                      {formatCurrency(d.fee_cents, d.currency ?? "CAD")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <StatusSelect id={d.id} status={d.status} />
                    <Link
                      href={`/pitch?business_id=${d.business_id ?? ""}`}
                      className="text-xs underline opacity-70 hover:opacity-100"
                    >
                      Pitch
                    </Link>
                    <form action={deleteDeal}>
                      <input type="hidden" name="id" value={d.id} />
                      <button className="text-xs opacity-60 hover:opacity-100">✕</button>
                    </form>
                  </div>
                </div>
              ))}
              {items.length === 0 && (
                <div className="text-xs opacity-40 text-center py-4">empty</div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
