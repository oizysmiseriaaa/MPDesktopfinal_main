import { PageTransitionFallback } from "@/components/page-transition-fallback";

export default function Loading() {
  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6" aria-busy="true">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="h-8 w-52 animate-pulse rounded-xl bg-slate-200" />
          <div className="flex items-center gap-3">
            <div className="h-10 w-24 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-10 w-10 animate-pulse rounded-full bg-slate-200" />
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[260px_1fr]">
          <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-5 h-5 w-24 animate-pulse rounded bg-slate-200" />
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3"
                >
                  <div className="h-5 w-5 animate-pulse rounded-md bg-slate-200" />
                  <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
                </div>
              ))}
            </div>
          </aside>

          <main className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="space-y-2">
                <div className="h-7 w-48 animate-pulse rounded-lg bg-slate-200" />
                <div className="h-4 w-64 animate-pulse rounded bg-slate-200" />
              </div>
              <div className="h-11 w-36 animate-pulse rounded-xl bg-slate-200" />
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="mb-3 h-4 w-20 animate-pulse rounded bg-slate-200" />
                  <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-200" />
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="mb-4 h-5 w-32 animate-pulse rounded bg-slate-200" />
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, rowIndex) => (
                  <div key={rowIndex} className="grid gap-3 md:grid-cols-4">
                    <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
                    <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
                    <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
                    <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
                  </div>
                ))}
              </div>
            </div>
          </main>
        </div>
      </div>

      <div className="sr-only">Loading page...</div>
    </div>
  );
}
