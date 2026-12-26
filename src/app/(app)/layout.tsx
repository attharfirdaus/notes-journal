import { requireProfile } from "@/lib/auth";
import { AppNav } from "@/components/app-nav";
import { PageTransition } from "@/components/page-motion";
import { PrefsProvider } from "@/components/prefs";
import { VibeBackground } from "@/components/vibe-background";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const profile = await requireProfile();
  return (
    <PrefsProvider
      value={{
        timezone: profile.timezone,
        petName: profile.pet_name,
        displayName: profile.display_name,
        soundEffects: profile.sound_effects,
        reduceMotion: profile.reduce_motion,
      }}
    >
      <VibeBackground vibe={profile.vibe} />
      <div className="relative z-10 flex min-h-dvh">
        <AppNav />
        <main className="mx-auto w-full min-w-0 max-w-5xl flex-1 px-4 pb-32 pt-[calc(4.5rem+env(safe-area-inset-top))] sm:px-6 md:pb-12 md:pt-8">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
    </PrefsProvider>
  );
}
