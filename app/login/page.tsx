import { login } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; sent?: string; error?: string }>;
}) {
  const params = await searchParams;

  return (
    <main className="min-h-screen flex items-center justify-center p-8">
      <div className="w-full max-w-sm space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Sign in</h1>
          <p className="text-sm opacity-70 mt-1">
            Enter your email and we&apos;ll send you a magic link.
          </p>
        </div>

        {params.sent ? (
          <div className="rounded-md border border-green-600/40 bg-green-600/10 p-4 text-sm">
            Check your email for a sign-in link.
          </div>
        ) : (
          <form action={login} className="space-y-4">
            <input type="hidden" name="next" value={params.next ?? "/dashboard"} />
            <label className="block text-sm">
              Email
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                className="mt-1 w-full rounded-md border border-black/20 px-3 py-2 bg-transparent dark:border-white/20"
              />
            </label>
            <button
              type="submit"
              className="w-full rounded-md bg-black text-white py-2 dark:bg-white dark:text-black"
            >
              Send magic link
            </button>
            {params.error ? (
              <p className="text-sm text-red-600">{params.error}</p>
            ) : null}
          </form>
        )}
      </div>
    </main>
  );
}
