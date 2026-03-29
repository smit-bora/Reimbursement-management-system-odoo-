"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Country = { name: string; currency: string };

export default function SignupPage() {
  const router = useRouter();
  const [countries, setCountries] = useState<Country[]>([]);
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "", country: "", currency: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("https://restcountries.com/v3.1/all?fields=name,currencies")
      .then(r => r.json())
      .then((data: any[]) => {
        const list = data
          .filter(c => c.currencies && Object.keys(c.currencies).length > 0)
          .map(c => ({ name: c.name.common, currency: Object.keys(c.currencies)[0] }))
          .sort((a, b) => a.name.localeCompare(b.name));
        setCountries(list);
      });
  }, []);

  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const name = e.target.value;
    const found = countries.find(c => c.name === name);
    setForm(f => ({ ...f, country: name, currency: found?.currency || "" }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) { setError("Passwords don't match"); return; }
    if (!form.country) { setError("Please select a country"); return; }
    setLoading(true);
    setError("");
    const res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: form.name, email: form.email, password: form.password, country: form.country, currency: form.currency }),
    });
    const data = await res.json();
    setLoading(false);
    if (data.error) { setError(data.error); return; }
    router.push("/login");
  };

  return (
    <div className="min-h-screen flex bg-[#f6f7fb]">
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-[#0f1117] p-12">
        <span className="font-syne text-2xl font-bold text-white tracking-tight">Reimburse</span>
        <div>
          <h1 className="font-syne text-5xl font-bold text-white leading-tight mb-4">
            Set up your company workspace.
          </h1>
          <p className="text-gray-400 text-lg">One admin. One company. Full control over who approves what.</p>
        </div>
        <p className="text-gray-600 text-sm">Takes less than 2 minutes.</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <h2 className="font-syne text-3xl font-bold text-gray-900">Create your company</h2>
            <p className="text-gray-500 mt-1 text-sm">You'll be set as the admin automatically</p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl mb-5">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { label: "Full Name", key: "name", type: "text", placeholder: "Jane Smith" },
              { label: "Email", key: "email", type: "email", placeholder: "you@company.com" },
              { label: "Password", key: "password", type: "password", placeholder: "••••••••" },
              { label: "Confirm Password", key: "confirmPassword", type: "password", placeholder: "••••••••" },
            ].map(({ label, key, type, placeholder }) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">{label}</label>
                <input
                  type={type}
                  className="w-full border border-[#e8eaf0] bg-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#4f6ef7] transition"
                  placeholder={placeholder}
                  value={(form as any)[key]}
                  onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                  required
                />
              </div>
            ))}

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Country</label>
              <select
                className="w-full border border-[#e8eaf0] bg-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#4f6ef7] transition"
                value={form.country}
                onChange={handleCountryChange}
                required
              >
                <option value="">{countries.length === 0 ? "Loading..." : "Select your country"}</option>
                {countries.map(c => (
                  <option key={c.name} value={c.name}>{c.name} ({c.currency})</option>
                ))}
              </select>
              {form.currency && (
                <p className="text-xs text-[#4f6ef7] font-medium mt-1.5">
                  Base currency: <strong>{form.currency}</strong>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#4f6ef7] hover:bg-[#3d5ce5] disabled:opacity-50 text-white rounded-xl py-3 text-sm font-semibold transition-all shadow-sm mt-2"
            >
              {loading ? "Creating..." : "Create Company & Sign Up"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-400">
            Already have an account?{" "}
            <Link href="/login" className="text-[#4f6ef7] font-semibold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}