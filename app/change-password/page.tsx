"use client";
import { useState } from "react";
import Navbar from "@/components/Navbar";
import Card from "@/components/ui/Card";

export default function ChangePasswordPage() {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) { setError("Passwords don't match"); return; }
    setLoading(true); setError(""); setSuccess(false);
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: form.currentPassword, newPassword: form.newPassword }),
    });
    const data = await res.json();
    setLoading(false);
    if (data.error) { setError(data.error); return; }
    setSuccess(true);
    setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
  };

  const inputClass = "w-full border border-[#e8eaf0] bg-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#4f6ef7] transition";
  const labelClass = "block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5";

  return (
    <div className="min-h-screen bg-[#f6f7fb]">
      <Navbar />
      <div className="max-w-md mx-auto p-6 pt-12">
        <h1 className="font-syne text-2xl font-bold text-gray-900 mb-2">Change Password</h1>
        <p className="text-sm text-gray-500 mb-6">Update your account password below.</p>

        <Card className="p-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl mb-4">{error}</div>
          )}
          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 text-sm p-3 rounded-xl mb-4">
              Password changed successfully.
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={labelClass}>Current Password</label>
              <input type="password" className={inputClass} value={form.currentPassword}
                onChange={e => setForm(f => ({ ...f, currentPassword: e.target.value }))} required />
            </div>
            <div>
              <label className={labelClass}>New Password</label>
              <input type="password" className={inputClass} value={form.newPassword}
                onChange={e => setForm(f => ({ ...f, newPassword: e.target.value }))} required />
            </div>
            <div>
              <label className={labelClass}>Confirm New Password</label>
              <input type="password" className={inputClass} value={form.confirmPassword}
                onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))} required />
            </div>
            <button type="submit" disabled={loading}
              className="w-full bg-[#4f6ef7] hover:bg-[#3d5ce5] disabled:opacity-50 text-white rounded-xl py-2.5 text-sm font-semibold transition mt-2">
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}