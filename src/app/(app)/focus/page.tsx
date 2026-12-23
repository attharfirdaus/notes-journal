import type { Metadata } from "next";
import { requireProfile } from "@/lib/auth";
import { getActivity } from "@/lib/home-data";
import { petMood, petStage } from "@/lib/pet";
import { createClient } from "@/lib/supabase/server";
import { todayInTz } from "@/lib/time";
import { PageHeader } from "@/components/ui";
import { FindsShelf } from "./finds-shelf";
import { FocusTimer } from "./focus-timer";

export const metadata: Metadata = { title: "Focus" };

export default async function FocusPage() {
  const supabase = await createClient();
  const [profile, activity, { data, error }] = await Promise.all([
    requireProfile(),
    getActivity(),
    supabase
      .from("focus_sessions")
      .select("found_item,started_at,duration_min")
      .not("found_item", "is", null)
      .order("started_at", { ascending: false }),
  ]);
  if (error) throw new Error(error.message);
  const found = data.map((s) => ({
    key: s.found_item as string,
    date: todayInTz(profile.timezone, new Date(s.started_at)),
    minutes: s.duration_min as number,
  }));

  return (
    <div>
      <PageHeader title="Focus" icon="ui-focus" />
      <FocusTimer
        focusToday={activity.focus_today}
        petName={profile.pet_name}
        stage={petStage(activity.total_active_days).stage}
        mood={petMood(activity)}
      />
      <FindsShelf found={found} petName={profile.pet_name} />
    </div>
  );
}
