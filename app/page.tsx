import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 gap-6">
      <h1 className="text-4xl font-bold">Influencer ROI</h1>
      <p className="text-lg opacity-80 max-w-xl text-center">
        Track your posts, deals, and pitches. See which brand partnerships
        actually pay off.
      </p>
      <div className="flex gap-4">
        <Link
          href="/login"
          className="rounded-md bg-black text-white px-5 py-2 dark:bg-white dark:text-black"
        >
          Sign in
        </Link>
        <Link
          href="/dashboard"
          className="rounded-md border border-black/20 px-5 py-2 dark:border-white/20"
        >
          Dashboard
        </Link>
      </div>
    </main>
  );
}
