import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SessionProvider } from "@/hooks/useSession";
import { ThemeProvider } from "@/hooks/useTheme";
import { ToastProvider } from "@/components/Toast";
import { AppShell } from "@/components/AppShell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Belt-and-suspenders: the proxy already gates this, but never render
  // protected UI without a verified user.
  if (!user) redirect("/login");

  return (
    <ThemeProvider>
      <SessionProvider user={user}>
        <ToastProvider>
          <AppShell>{children}</AppShell>
        </ToastProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
