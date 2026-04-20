export type PitchContext = {
  creatorName: string;
  creatorHandle: string | null;
  businessName: string;
  category: string | null;
  postCount: number;
  views: number;
  saves: number;
  linkClicks: number;
  dmMentions: number;
  impactScore: number;
  lastPostAt: string | null;
};

export type Template = {
  id: string;
  name: string;
  blurb: string;
  subject: (c: PitchContext) => string;
  body: (c: PitchContext) => string;
};

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function hasData(c: PitchContext): boolean {
  return c.postCount > 0;
}

export const TEMPLATES: Template[] = [
  {
    id: "warm-receipt",
    name: "Warm receipt",
    blurb: "You've already posted about them — lead with the numbers you drove.",
    subject: (c) => `Organic content I made for ${c.businessName} → ${fmt(c.views)} views`,
    body: (c) => {
      const hi = `Hey ${c.businessName} team,`;
      const intro = `I'm ${c.creatorName}${
        c.creatorHandle ? ` (@${c.creatorHandle})` : ""
      }, a Toronto creator. I've organically posted about you ${c.postCount} time${
        c.postCount === 1 ? "" : "s"
      } — no ask, just loved the spot.`;
      const stats = hasData(c)
        ? `Here's what that content has driven so far:\n• ${fmt(
            c.views,
          )} views\n• ${fmt(c.saves)} saves\n• ${fmt(
            c.linkClicks,
          )} link clicks${c.dmMentions ? `\n• ${fmt(c.dmMentions)} DMs mentioning you` : ""}`
        : "";
      const ask = `I'd love to turn this into something more deliberate — one Reel + three Stories in exchange for a tasting / gift card / flat fee. Happy to send a short deck with past work.`;
      return [hi, intro, stats, ask, `— ${c.creatorName}`]
        .filter(Boolean)
        .join("\n\n");
    },
  },
  {
    id: "cold-intro",
    name: "Cold intro",
    blurb: "Haven't posted yet — lead with fit and a concrete offer.",
    subject: (c) =>
      `Quick collab idea for ${c.businessName}${c.category ? ` — ${c.category} content` : ""}`,
    body: (c) => {
      const hi = `Hi ${c.businessName} team,`;
      const intro = `I'm ${c.creatorName}${
        c.creatorHandle ? ` (@${c.creatorHandle})` : ""
      }, a Toronto-local creator covering ${c.category ?? "local spots"}. My audience is largely within 10km of downtown.`;
      const proof = hasData(c)
        ? `Recent post for a similar spot drove ${fmt(c.views)} views and ${fmt(
            c.saves,
          )} saves in a week.`
        : "Happy to share a short deck with recent performance.";
      const offer = `Proposing: 1 Reel + 3 Stories featuring your space. Trial run — comp'd meal/session, no fee. If the numbers land, we talk about a paid monthly.`;
      return [hi, intro, proof, offer, `— ${c.creatorName}`].join("\n\n");
    },
  },
  {
    id: "renewal",
    name: "Renewal / upsell",
    blurb: "After a first post did well — pitch a recurring deal.",
    subject: (c) =>
      `Recap: ${fmt(c.impactScore)} impact points for ${c.businessName} — let's make it monthly`,
    body: (c) => {
      const hi = `Hey ${c.businessName} team,`;
      const recap = hasData(c)
        ? `Quick recap of the content I've put out for you (${c.postCount} post${
            c.postCount === 1 ? "" : "s"
          }):\n• ${fmt(c.views)} views\n• ${fmt(c.saves)} saves → intent signal\n• ${fmt(
            c.linkClicks,
          )} link clicks → direct traffic\n• ${fmt(
            c.dmMentions,
          )} DM mentions → asked-about-you moments`
        : "Quick recap of the content I've put out for you.";
      const ask = `I'd like to formalize this as a monthly: 2 Reels + 6 Stories for a flat fee. Locks in consistency and I'd plan content around your promo calendar. Can I send over a one-pager?`;
      return [hi, recap, ask, `— ${c.creatorName}`].join("\n\n");
    },
  },
];
