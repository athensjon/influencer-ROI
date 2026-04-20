import { createClient } from "@/lib/supabase/server";
import { formatNumber, formatRelative } from "@/lib/format";
import { createPost, deletePost } from "./actions";

type PostRow = {
  id: string;
  platform: string;
  url: string | null;
  caption: string | null;
  posted_at: string | null;
  views: number | null;
  likes: number | null;
  saves: number | null;
  link_clicks: number | null;
  dm_mentions: number | null;
  business_id: string | null;
  businesses: { name: string } | null;
};

type BusinessOption = { id: string; name: string };

export default async function PostsPage() {
  const supabase = await createClient();

  const [{ data: rawPosts }, { data: rawBiz }] = await Promise.all([
    supabase
      .from("posts")
      .select(
        "id, platform, url, caption, posted_at, views, likes, saves, link_clicks, dm_mentions, business_id, businesses(name)",
      )
      .order("posted_at", { ascending: false, nullsFirst: false })
      .limit(100),
    supabase.from("businesses").select("id, name").order("name"),
  ]);

  const posts = (rawPosts ?? []) as unknown as PostRow[];
  const businesses = (rawBiz ?? []) as BusinessOption[];

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Posts</h1>
        <p className="opacity-70 text-sm">
          Log each post and tag the business it covered. Metrics roll up into a
          per-business impact score.
        </p>
      </div>

      <form
        action={createPost}
        className="rounded-lg border border-black/10 dark:border-white/10 p-4 grid gap-3 sm:grid-cols-3"
      >
        <Field label="Business">
          <select
            name="business_id"
            className="input"
            required
            defaultValue=""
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
          {businesses.length === 0 && (
            <span className="text-xs opacity-60">
              Track a business from Discover first.
            </span>
          )}
        </Field>
        <Field label="Platform">
          <select name="platform" className="input" defaultValue="instagram">
            <option value="instagram">Instagram</option>
            <option value="tiktok">TikTok</option>
            <option value="youtube">YouTube</option>
            <option value="other">Other</option>
          </select>
        </Field>
        <Field label="Posted at">
          <input type="date" name="posted_at" className="input" />
        </Field>
        <Field label="URL" className="sm:col-span-2">
          <input type="url" name="url" placeholder="https://..." className="input" />
        </Field>
        <Field label="Caption" className="sm:col-span-3">
          <input type="text" name="caption" className="input" />
        </Field>

        <Metric label="Views" name="views" />
        <Metric label="Likes" name="likes" />
        <Metric label="Comments" name="comments" />
        <Metric label="Saves" name="saves" />
        <Metric label="Link clicks" name="link_clicks" />
        <Metric label="DM mentions" name="dm_mentions" />

        <div className="sm:col-span-3 flex justify-end">
          <button className="rounded bg-foreground text-background px-4 py-2 text-sm hover:opacity-90">
            Log post
          </button>
        </div>
      </form>

      <div className="rounded-lg border border-black/10 dark:border-white/10 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-black/5 dark:bg-white/5 text-left text-xs uppercase opacity-70">
            <tr>
              <th className="p-3">When</th>
              <th className="p-3">Business</th>
              <th className="p-3">Platform</th>
              <th className="p-3">Views</th>
              <th className="p-3">Saves</th>
              <th className="p-3">Clicks</th>
              <th className="p-3">DMs</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {posts.map((p) => (
              <tr key={p.id} className="border-t border-black/5 dark:border-white/5">
                <td className="p-3 opacity-80">{formatRelative(p.posted_at)}</td>
                <td className="p-3">
                  {p.businesses?.name ?? <span className="opacity-50">—</span>}
                </td>
                <td className="p-3 opacity-80">{p.platform}</td>
                <td className="p-3">{formatNumber(p.views)}</td>
                <td className="p-3">{formatNumber(p.saves)}</td>
                <td className="p-3">{formatNumber(p.link_clicks)}</td>
                <td className="p-3">{formatNumber(p.dm_mentions)}</td>
                <td className="p-3 text-right">
                  <form action={deletePost}>
                    <input type="hidden" name="id" value={p.id} />
                    <button className="text-xs opacity-60 hover:opacity-100 underline">
                      Delete
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {posts.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center opacity-60">
                  No posts logged yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1 text-xs ${className}`}>
      <span className="opacity-70 uppercase tracking-wide">{label}</span>
      {children}
    </label>
  );
}

function Metric({ label, name }: { label: string; name: string }) {
  return (
    <Field label={label}>
      <input type="number" name={name} min={0} defaultValue={0} className="input" />
    </Field>
  );
}
