import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

/** Returns the user's profile row, creating a minimal one when it is missing. */
export async function ensureProfile(user: User) {
  const { data, error } = await supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle();
  if (error) throw error;
  if (data) return data;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const { data: created, error: insertError } = await supabase
    .from("profiles")
    .insert({
      user_id: user.id,
      full_name: typeof meta.full_name === "string" ? meta.full_name : "",
      company_name: typeof meta.company_name === "string" ? meta.company_name : "",
      mobile: typeof meta.mobile === "string" ? meta.mobile : "",
      email: (user.email ?? "").toLowerCase(),
      pin_enabled: false,
    })
    .select("*")
    .single();
  if (insertError) throw insertError;
  return created;
}

/** Saves a new PIN, then marks PIN login on only if the PIN was stored. */
export async function savePinAndEnable(user: User, pin: string) {
  await ensureProfile(user);
  const { error: pinError } = await supabase.rpc("set_user_pin", { user_uuid: user.id, new_pin: pin });
  if (pinError) throw pinError;
  await setPinEnabled(user.id, true);
}

export async function setPinEnabled(userId: string, enabled: boolean) {
  const { data, error } = await supabase
    .from("profiles")
    .update({ pin_enabled: enabled })
    .eq("user_id", userId)
    .select("id");
  if (error) throw error;
  if (!data || data.length === 0) throw new Error("Profile not found");
}
