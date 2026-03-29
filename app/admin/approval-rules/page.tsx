"use client";
import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";

type User = { id: string; name: string; role: string };
type RuleApprover = { userId: string; sequence: number; isRequired: boolean; user: { name: string } };
type Rule = {
  id: string;
  description: string;
  userId: string;
  isManagerApprover: boolean;
  isSequential: boolean;
  minApprovalPercentage: number | null;
  approvers: RuleApprover[];
};

export default function ApprovalRulesPage() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    userId: "",
    description: "",
    isManagerApprover: false,
    isSequential: false,
    minApprovalPercentage: "",
    approvers: [] as { userId: string; sequence: number; isRequired: boolean }[],
  });

  const fetchAll = async () => {
    const [rulesRes, usersRes] = await Promise.all([
      fetch("/api/admin/approval-rules"),
      fetch("/api/admin/users"),
    ]);
    setRules(await rulesRes.json());
    setUsers(await usersRes.json());
  };

  useEffect(() => { fetchAll(); }, []);

  const addApprover = () => {
    setForm(f => ({
      ...f,
      approvers: [...f.approvers, { userId: "", sequence: f.approvers.length + 1, isRequired: false }],
    }));
  };

  const updateApprover = (index: number, field: string, value: any) => {
    setForm(f => ({
      ...f,
      approvers: f.approvers.map((a, i) => i === index ? { ...a, [field]: value } : a),
    }));
  };

  const removeApprover = (index: number) => {
    setForm(f => ({
      ...f,
      approvers: f.approvers.filter((_, i) => i !== index).map((a, i) => ({ ...a, sequence: i + 1 })),
    }));
  };

  const handleCreate = async () => {
    const res = await fetch("/api/admin/approval-rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        minApprovalPercentage: form.minApprovalPercentage ? parseFloat(form.minApprovalPercentage) : null,
      }),
    });
    if (res.ok) {
      setShowForm(false);
      setForm({ userId: "", description: "", isManagerApprover: false, isSequential: false, minApprovalPercentage: "", approvers: [] });
      fetchAll();
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/admin/approval-rules/${id}`, { method: "DELETE" });
    fetchAll();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-5xl mx-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-xl font-bold">Approval Rules</h1>
          <button
            onClick={() => setShowForm(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            + New Rule
          </button>
        </div>

        {/* Create form */}
        {showForm && (
          <div className="bg-white rounded-xl border p-6 mb-6">
            <h2 className="font-semibold mb-4">New Approval Rule</h2>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">User this rule applies to</label>
                <select className="w-full border rounded-lg p-2 text-sm"
                  value={form.userId}
                  onChange={e => setForm(f => ({ ...f, userId: e.target.value }))}>
                  <option value="">Select user</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Description</label>
                <input className="w-full border rounded-lg p-2 text-sm"
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Min Approval %</label>
                <input type="number" className="w-full border rounded-lg p-2 text-sm"
                  placeholder="e.g. 60"
                  value={form.minApprovalPercentage}
                  onChange={e => setForm(f => ({ ...f, minApprovalPercentage: e.target.value }))} />
              </div>
              <div className="flex flex-col gap-2 justify-end">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={form.isManagerApprover}
                    onChange={e => setForm(f => ({ ...f, isManagerApprover: e.target.checked }))} />
                  Manager approves first
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={form.isSequential}
                    onChange={e => setForm(f => ({ ...f, isSequential: e.target.checked }))} />
                  Sequential approval
                </label>
              </div>
            </div>

            {/* Approvers list */}
            <div className="mb-4">
              <div className="flex justify-between items-center mb-2">
                <p className="text-sm font-medium">Approvers</p>
                <button onClick={addApprover}
                  className="text-blue-600 text-xs underline">+ Add Approver</button>
              </div>
              {form.approvers.map((a, i) => (
                <div key={i} className="flex items-center gap-3 mb-2">
                  <span className="text-xs text-gray-400 w-4">{i + 1}</span>
                  <select className="flex-1 border rounded-lg p-2 text-sm"
                    value={a.userId}
                    onChange={e => updateApprover(i, "userId", e.target.value)}>
                    <option value="">Select approver</option>
                    {users.filter(u => u.role === "MANAGER" || u.role === "ADMIN")
                      .map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                  <label className="flex items-center gap-1 text-xs whitespace-nowrap">
                    <input type="checkbox" checked={a.isRequired}
                      onChange={e => updateApprover(i, "isRequired", e.target.checked)} />
                    Required
                  </label>
                  <button onClick={() => removeApprover(i)}
                    className="text-red-400 text-xs hover:text-red-600">✕</button>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <button onClick={handleCreate}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium">
                Save Rule
              </button>
              <button onClick={() => setShowForm(false)}
                className="border px-4 py-2 rounded-lg text-sm text-gray-600">
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Rules list */}
        <div className="space-y-4">
          {rules.map(rule => {
            const user = users.find(u => u.id === rule.userId);
            return (
              <div key={rule.id} className="bg-white rounded-xl border p-5">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-semibold">{rule.description}</p>
                    <p className="text-sm text-gray-500">For: {user?.name || rule.userId}</p>
                  </div>
                  <button onClick={() => handleDelete(rule.id)}
                    className="text-red-400 text-xs hover:text-red-600">Delete</button>
                </div>
                <div className="flex gap-4 text-xs text-gray-500 mb-3">
                  {rule.isManagerApprover && <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded">Manager First</span>}
                  {rule.isSequential && <span className="bg-purple-50 text-purple-600 px-2 py-1 rounded">Sequential</span>}
                  {rule.minApprovalPercentage && (
                    <span className="bg-orange-50 text-orange-600 px-2 py-1 rounded">
                      Min {rule.minApprovalPercentage}% approval
                    </span>
                  )}
                </div>
                {rule.approvers.length > 0 && (
                  <div className="border-t pt-3">
                    <p className="text-xs text-gray-400 mb-2">Approvers in order:</p>
                    <div className="flex gap-2 flex-wrap">
                      {rule.approvers.map((a, i) => (
                        <div key={i} className="flex items-center gap-1 bg-gray-50 border rounded px-2 py-1 text-xs">
                          <span className="text-gray-400">{a.sequence}.</span>
                          <span>{a.user.name}</span>
                          {a.isRequired && <span className="text-green-600 font-bold">★</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {rules.length === 0 && (
            <div className="bg-white rounded-xl border p-8 text-center text-gray-400">
              No approval rules yet. Create one to define how expenses get approved.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}