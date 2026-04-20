"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const STATUSES = ["pitched", "negotiating", "active", "completed", "lost"] as const;
type DealStatus = (typeof STATUSES)[number];

export async function createDeal(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const business_id = String(formData.get("business_id") ?? "") || null;
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const feeDollars = Number(formData.get("fee") ?? 0);
  const fee_cents =
    Number.isFinite(feeDollars) && feeDollars >= 0 ? Math.round(feeDollars * 100) : 0;
  const deliverables = String(formData.get("deliverables") ?? "").trim() || null;

  await supabase.from("deals").insert({
    owner_id: user.id,
    business_id,
    title,
    status: "pitched",
    fee_cents,
    currency: "CAD",
    deliverables,
  });
  revalidatePath("/deals");
  revalidatePath("/dashboard");
}

export async function setDealStatus(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as DealStatus;
  if (!id || !STATUSES.includes(status)) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase
    .from("deals")
    .update({ status })
    .eq("id", id)
    .eq("owner_id", user.id);
  revalidatePath("/deals");
  revalidatePath("/dashboard");
}

export async function deleteDeal(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  await supabase.from("deals").delete().eq("id", id).eq("owner_id", user.id);
  revalidatePath("/deals");
  revalidatePath("/dashboard");
}
