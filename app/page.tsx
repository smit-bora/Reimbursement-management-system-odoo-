export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-blue-50 text-slate-900">
      <div className="mx-auto max-w-6xl px-6 py-16 lg:px-8">
        <header className="mb-8 rounded-2xl border border-slate-200 bg-white p-8 shadow-md">
          <h1 className="text-4xl font-bold tracking-tight">Reimbursement App</h1>
          <p className="mt-2 text-sm text-slate-600">Centralized expense management for your team in a modern streamlined workspace.</p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2">
          <a href="/login" className="rounded-2xl border border-blue-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <h2 className="text-lg font-semibold text-slate-900">Sign In</h2>
            <p className="mt-1 text-sm text-slate-500">Access your account and manage expenses.</p>
          </a>
          <a href="/signup" className="rounded-2xl border border-blue-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <h2 className="text-lg font-semibold text-slate-900">Sign Up</h2>
            <p className="mt-1 text-sm text-slate-500">Get started by creating your company and admin account.</p>
          </a>
        </div>
      </div>
    </div>
  );
}
