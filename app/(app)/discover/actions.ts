"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function trackBusiness(formData: FormData) {
  const discoveryId = String(formData.get("discovery_id") ?? "");
  if (!discoveryId) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: seed, error: seedErr } = await supabase
    .from("discovery_businesses")
    .select("*")
    .eq("id", discoveryId)
    .single();
  if (seedErr || !seed) return;

  const { data: existing } = await supabase
    .from("businesses")
    .select("id")
    .eq("owner_id", user.id)
    .eq("discovery_id", discoveryId)
    .maybeSingle();
  if (existing) {
    revalidatePath("/discover");
    return;
  }

  await supabase.from("businesses").insert({
    owner_id: user.id,
    discovery_id: seed.id,
    name: seed.name,
    category: seed.category,
    website: seed.website,
    instagram: seed.instagram,
    address: seed.address,
    city: seed.city,
    google_place_id: seed.google_place_id,
    ig_followers: seed.ig_followers,
    ig_last_post_at: seed.ig_last_post_at,
    runs_ads: seed.runs_ads,
  });

  revalidatePath("/discover");
  revalidatePath("/deals");
  revalidatePath("/dashboard");
}

export async function untrackBusiness(formData: FormData) {
  const businessId = String(formData.get("business_id") ?? "");
  if (!businessId) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase
    .from("businesses")
    .delete()
    .eq("id", businessId)
    .eq("owner_id", user.id);

  revalidatePath("/discover");
  revalidatePath("/deals");
  revalidatePath("/dashboard");
}
