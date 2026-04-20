export type PitchScoreInputs = {
  ig_followers: number | null;
  ig_last_post_at: string | null;
  runs_ads: boolean | null;
};

export function pitchScore(b: PitchScoreInputs): number {
  const followers = Math.min(Math.floor((b.ig_followers ?? 0) / 100), 400);
  let recency = 0;
  if (b.ig_last_post_at) {
    const days = (Date.now() - new Date(b.ig_last_post_at).getTime()) / (1000 * 60 * 60 * 24);
    if (days < 7) recency = 300;
    else if (days < 30) recency = 150;
    else if (days < 90) recency = 50;
  }
  const ads = b.runs_ads ? 300 : 0;
  return followers + recency + ads;
}

export function scoreTier(score: number): { label: string; color: string } {
  if (score >= 700) return { label: "hot", color: "bg-red-500/15 text-red-400 border-red-500/30" };
  if (score >= 450) return { label: "warm", color: "bg-amber-500/15 text-amber-400 border-amber-500/30" };
  if (score >= 200) return { label: "cool", color: "bg-sky-500/15 text-sky-400 border-sky-500/30" };
  return { label: "cold", color: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30" };
}
