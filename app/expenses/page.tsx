"use client";
import { useEffect, useState, useRef } from "react";
import Navbar from "@/components/Navbar";
import Badge from "@/components/ui/Badge";
import StatCard from "@/components/ui/StatCard";
import { useSession } from "next-auth/react";

type Expense = {
  id: string;
  description: string;
  category: string;
  date: string;
  paidBy: string;
  remarks?: string;
  amount: number;
  currency: string;
  convertedAmount: number;
  status: string;
  submittedBy: { name: string };
  approvals: {
    id: string;
    sequence: number;
    status: string;
    comment?: string;
    decidedAt?: string;
    approverId: string;
    approver: { name: string };
  }[];
};

const CATEGORIES = ["Food", "Travel", "Accommodation", "Office Supplies", "Entertainment", "Medical", "Other"];
const EMPTY_FORM = { description: "", category: "Food", date: "", paidBy: "", remarks: "", amount: "", currency: "USD" };

export default function ExpensesPage() {
  const { data: session } = useSession();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [selected, setSelected] = useState<Expense | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [currencies, setCurrencies] = useState<string[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrError, setOcrError] = useState("");
  const [companyCurrency, setCompanyCurrency] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const fetchExpenses = async () => {
    const res = await fetch("/api/expenses");
    const data = await res.json();
    setExpenses(Array.isArray(data) ? data : []);
  };

  const fetchCompany = async () => {
    const res = await fetch("/api/company");
    const data = await res.json();
    setCompanyCurrency(data.currency || "");
  };

  useEffect(() => {
    fetchExpenses();
    fetchCompany();
    fetch("https://restcountries.com/v3.1/all?fields=currencies")
      .then(r => r.json())
      .then((data: any[]) => {
        const codes = [...new Set(data.flatMap((c: any) => Object.keys(c.currencies || {})))].sort() as string[];
        setCurrencies(codes);
      });
  }, []);

  const handleOCR = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrLoading(true);
    setOcrError("");
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/expenses/ocr", { method: "POST", body: fd });
    const data = await res.json();
    setOcrLoading(false);
    if (data.error) { setOcrError("Could not read receipt. Please fill in manually."); return; }
    setForm({
      description: data.description || "",
      category: CATEGORIES.includes(data.category) ? data.category : "Other",
      date: data.date || "",
      paidBy: data.paidBy || "",
      remarks: data.remarks || "",
      amount: data.amount ? String(data.amount) : "",
      currency: data.currency || "USD",
    });
    setShowForm(true);
  };

  const handleCreate = async () => {
  if (!form.description || !form.amount || !form.date) return;
  const res = await fetch("/api/expenses", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...form, amount: parseFloat(form.amount) }),
  });
  const data = await res.json();
  if (data.id) {
    if (data.conversionError) {
      setOcrError(
        `Warning: could not convert ${form.currency} to ${data.companyCurrency}. Stored as original amount — admin can correct this.`
      );
    }
    setShowForm(false);
    setForm(EMPTY_FORM);
    fetchExpenses();
  }
};

  const handleSubmit = async (id: string) => {
    await fetch(`/api/expenses/${id}/submit`, { method: "POST" });
    fetchExpenses();
    setSelected(null);
  };

  // Fix 2: correct stats using convertedAmount
  const approvedExpenses = expenses.filter(e => e.status === "APPROVED");
  const pendingExpenses = expenses.filter(e => e.status === "PENDING");
  const approvedTotal = approvedExpenses.reduce((sum, e) => sum + (e.convertedAmount || 0), 0);
  const pendingTotal = pendingExpenses.reduce((sum, e) => sum + (e.convertedAmount || 0), 0);

  const inputClass = "w-full border border-[#e8eaf0] bg-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#4f6ef7] transition";
  const labelClass = "block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5";

  return (
    <div className="min-h-screen bg-[#f6f7fb]">
      <Navbar />
      <div className="max-w-6xl mx-auto p-6">

        {/* Fix 2: stats show count + converted total */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <StatCard label="Total Expenses" value={expenses.length} color="default" />
          <StatCard
            label="Approved"
            value={approvedExpenses.length}
            sub={`${approvedTotal.toFixed(2)} ${companyCurrency}`}
            color="green"
          />
          <StatCard
            label="Pending Approval"
            value={pendingExpenses.length}
            sub={`${pendingTotal.toFixed(2)} ${companyCurrency}`}
            color="yellow"
          />
          <StatCard
            label="Rejected"
            value={expenses.filter(e => e.status === "REJECTED").length}
            color="red"
          />
        </div>

        <div className="flex justify-between items-center mb-5">
          <h1 className="font-syne text-2xl font-bold text-gray-900">My Expenses</h1>
          <div className="flex gap-2">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleOCR} />
            <button
              onClick={() => fileRef.current?.click()}
              disabled={ocrLoading}
              className="flex items-center gap-2 border border-[#e8eaf0] bg-white hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-xl text-sm font-medium transition disabled:opacity-50"
            >
              {ocrLoading ? "Reading receipt..." : "Upload Receipt"}
            </button>
            <button
              onClick={() => { setForm(EMPTY_FORM); setShowForm(true); }}
              className="bg-[#4f6ef7] hover:bg-[#3d5ce5] text-white px-4 py-2 rounded-xl text-sm font-semibold transition shadow-sm"
            >
              + New Expense
            </button>
          </div>
        </div>

        {ocrError && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl mb-4">{ocrError}</div>
        )}

        {showForm && (
          <div className="bg-white border border-[#e8eaf0] rounded-2xl p-6 mb-6 shadow-sm">
            <h2 className="font-syne text-lg font-bold text-gray-900 mb-5">New Expense</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Description</label>
                <input className={inputClass} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div>
                <label className={labelClass}>Category</label>
                <select className={inputClass} value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClass}>Date</label>
                <input type="date" className={inputClass} value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
              </div>
              <div>
                <label className={labelClass}>Paid By</label>
                <input className={inputClass} value={form.paidBy} onChange={e => setForm(f => ({ ...f, paidBy: e.target.value }))} />
              </div>
              <div>
                <label className={labelClass}>Amount</label>
                <div className="flex gap-2">
                  <select className="border border-[#e8eaf0] bg-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#4f6ef7] w-24"
                    value={form.currency} onChange={e => setForm(f => ({ ...f, currency: e.target.value }))}>
                    {currencies.map(c => <option key={c}>{c}</option>)}
                  </select>
                  <input type="number" className={inputClass} placeholder="0.00" value={form.amount}
                    onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className={labelClass}>Remarks</label>
                <input className={inputClass} value={form.remarks} onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))} />
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={handleCreate}
                className="bg-[#4f6ef7] hover:bg-[#3d5ce5] text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition">
                Save as Draft
              </button>
              <button onClick={() => setShowForm(false)}
                className="border border-[#e8eaf0] text-gray-600 hover:bg-gray-50 px-5 py-2.5 rounded-xl text-sm transition">
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="bg-white border border-[#e8eaf0] rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#e8eaf0] bg-[#f6f7fb]">
                {["Description", "Date", "Category", "Paid By", "Amount", "Status"].map(h => (
                  <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {expenses.map((exp, i) => (
                <tr
                  key={exp.id}
                  onClick={() => setSelected(exp)}
                  className={`border-b border-[#e8eaf0] last:border-0 cursor-pointer hover:bg-[#eef1fe] transition-colors ${i % 2 === 1 ? "bg-[#fafafa]" : ""}`}
                >
                  <td className="px-5 py-4 font-medium text-gray-900">{exp.description}</td>
                  <td className="px-5 py-4 text-gray-500">{new Date(exp.date).toLocaleDateString()}</td>
                  <td className="px-5 py-4">
                    <span className="bg-[#eef1fe] text-[#4f6ef7] text-xs px-2.5 py-1 rounded-lg font-medium">{exp.category}</span>
                  </td>
                  <td className="px-5 py-4 text-gray-500">{exp.paidBy}</td>
                  <td className="px-5 py-4">
                    <span className="font-semibold text-gray-900">{exp.amount}</span>
                    <span className="text-gray-400 text-xs ml-1">{exp.currency}</span>
                  </td>
                  <td className="px-5 py-4"><Badge status={exp.status} /></td>
                </tr>
              ))}
              {expenses.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-12 text-center text-gray-400">No expenses yet. Create one or upload a receipt.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Detail modal */}
        {selected && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-[#e8eaf0]">
              <div className="px-6 py-5 border-b border-[#e8eaf0] flex justify-between items-start">
                <div>
                  <h2 className="font-syne text-lg font-bold text-gray-900">{selected.description}</h2>
                  <p className="text-xs text-gray-400 mt-0.5">Draft → Waiting Approval → Approved</p>
                </div>
                <Badge status={selected.status} />
              </div>
              <div className="px-6 py-5">
                <div className="grid grid-cols-2 gap-4 text-sm mb-6">
                  {[
                    ["Category", selected.category],
                    ["Date", new Date(selected.date).toLocaleDateString()],
                    ["Amount", `${selected.amount} ${selected.currency}`],
                    ["Converted", `${selected.convertedAmount?.toFixed(2)} ${companyCurrency}`],
                    ["Paid By", selected.paidBy],
                    ["Remarks", selected.remarks || "—"],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <p className="text-xs text-gray-400 mb-0.5 uppercase tracking-wide font-semibold">{k}</p>
                      <p className="font-medium text-gray-900">{v}</p>
                    </div>
                  ))}
                </div>

                {selected.approvals.length > 0 && (
                  <div className="border-t border-[#e8eaf0] pt-4 mb-5">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">Approval History</p>
                    <div className="space-y-2">
                      {selected.approvals.map(a => (
                        <div key={a.id} className="flex items-center justify-between bg-[#f6f7fb] rounded-xl px-4 py-2.5">
                          <span className="font-semibold text-sm text-gray-800">{a.approver.name}</span>
                          <Badge status={a.status} />
                          <span className="text-xs text-gray-400">
                            {a.decidedAt ? new Date(a.decidedAt).toLocaleString() : "Awaiting"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  {selected.status === "DRAFT" && (
                    <button onClick={() => handleSubmit(selected.id)}
                      className="bg-[#4f6ef7] hover:bg-[#3d5ce5] text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition">
                      Submit for Approval
                    </button>
                  )}
                  <button onClick={() => setSelected(null)}
                    className="border border-[#e8eaf0] text-gray-600 hover:bg-gray-50 px-5 py-2.5 rounded-xl text-sm transition">
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}