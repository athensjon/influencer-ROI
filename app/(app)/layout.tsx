import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/login/actions";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/discover", label: "Discover" },
  { href: "/posts", label: "Posts" },
  { href: "/deals", label: "Deals" },
  { href: "/pitch", label: "Pitch" },
];

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-black/10 dark:border-white/10">
        <div className="mx-auto max-w-6xl flex items-center justify-between p-4">
          <Link href="/dashboard" className="font-semibold">
            Influencer ROI
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="opacity-80 hover:opacity-100">
                {item.label}
              </Link>
            ))}
            <span className="opacity-50">|</span>
            <span className="opacity-70 text-xs">{user.email}</span>
            <form action={logout}>
              <button type="submit" className="text-sm underline opacity-70 hover:opacity-100">
                Sign out
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl p-6 flex-1">{children}</main>
    </div>
  );
}
