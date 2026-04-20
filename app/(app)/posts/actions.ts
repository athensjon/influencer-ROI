"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function toInt(v: FormDataEntryValue | null): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

export async function createPost(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const business_id = String(formData.get("business_id") ?? "") || null;
  const platform = String(formData.get("platform") ?? "instagram") as
    | "instagram"
    | "tiktok"
    | "youtube"
    | "other";
  const url = String(formData.get("url") ?? "").trim() || null;
  const caption = String(formData.get("caption") ?? "").trim() || null;
  const posted_at_raw = String(formData.get("posted_at") ?? "").trim();
  const posted_at = posted_at_raw ? new Date(posted_at_raw).toISOString() : null;

  await supabase.from("posts").insert({
    owner_id: user.id,
    business_id,
    platform,
    url,
    caption,
    posted_at,
    views: toInt(formData.get("views")),
    likes: toInt(formData.get("likes")),
    comments: toInt(formData.get("comments")),
    saves: toInt(formData.get("saves")),
    link_clicks: toInt(formData.get("link_clicks")),
    dm_mentions: toInt(formData.get("dm_mentions")),
  });

  revalidatePath("/posts");
  revalidatePath("/dashboard");
}

export async function deletePost(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  await supabase.from("posts").delete().eq("id", id).eq("owner_id", user.id);
  revalidatePath("/posts");
  revalidatePath("/dashboard");
}
