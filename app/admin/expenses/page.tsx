"use client";
import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import Badge from "@/components/ui/Badge";
import StatCard from "@/components/ui/StatCard";

type Approval = {
  id: string;
  status: string;
  comment?: string;
  decidedAt?: string;
  approverId: string;
  approver: { name: string };
};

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
  approvals: Approval[];
};

export default function AdminExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [selected, setSelected] = useState<Expense | null>(null);
  const [companyCurrency, setCompanyCurrency] = useState("");

  useEffect(() => {
    fetch("/api/expenses")
      .then(r => r.json())
      .then(d => setExpenses(Array.isArray(d) ? d : []));
    fetch("/api/company")
      .then(r => r.json())
      .then(d => setCompanyCurrency(d.currency || ""));
  }, []);

  // Reading expense.status directly — this is the single source of truth
  const approved = expenses.filter(e => e.status === "APPROVED");
  const pending  = expenses.filter(e => e.status === "PENDING");
  const rejected = expenses.filter(e => e.status === "REJECTED");
  const draft    = expenses.filter(e => e.status === "DRAFT");

  const approvedTotal = approved.reduce((s, e) => s + (e.convertedAmount || 0), 0);
  const pendingTotal  = pending.reduce((s, e) => s + (e.convertedAmount || 0), 0);

  return (
    <div className="min-h-screen bg-[#f6f7fb]">
      <Navbar />
      <div className="max-w-6xl mx-auto p-6">

        <div className="mb-8">
          <h1 className="font-syne text-2xl font-bold text-gray-900">All Expenses</h1>
          <p className="text-sm text-gray-500 mt-1">Company-wide expense overview</p>
        </div>

        {/* Stats reading directly from expense.status */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <StatCard
            label="Total Submitted"
            value={expenses.length}
          />
          <StatCard
            label="Approved"
            value={approved.length}
            sub={`${approvedTotal.toFixed(2)} ${companyCurrency}`}
            color="green"
          />
          <StatCard
            label="Pending Approval"
            value={pending.length}
            sub={`${pendingTotal.toFixed(2)} ${companyCurrency}`}
            color="yellow"
          />
          <StatCard
            label="Rejected"
            value={rejected.length}
            color="red"
          />
        </div>

        {/* Table */}
        <div className="bg-white border border-[#e8eaf0] rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#e8eaf0] bg-[#f6f7fb]">
                {["Employee", "Description", "Date", "Category", "Amount", "Converted", "Status"].map(h => (
                  <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {expenses.map((exp, i) => (
                <tr
                  key={exp.id}
                  onClick={() => setSelected(exp)}
                  className={`border-b border-[#e8eaf0] last:border-0 cursor-pointer hover:bg-[#eef1fe] transition-colors ${
                    i % 2 === 1 ? "bg-[#fafafa]" : ""
                  }`}
                >
                  <td className="px-5 py-4 font-medium text-gray-900">{exp.submittedBy.name}</td>
                  <td className="px-5 py-4 text-gray-700">{exp.description}</td>
                  <td className="px-5 py-4 text-gray-500">{new Date(exp.date).toLocaleDateString()}</td>
                  <td className="px-5 py-4">
                    <span className="bg-[#eef1fe] text-[#4f6ef7] text-xs px-2.5 py-1 rounded-lg font-medium">
                      {exp.category}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <span className="font-semibold text-gray-900">{exp.amount}</span>
                    <span className="text-gray-400 text-xs ml-1">{exp.currency}</span>
                  </td>
                  <td className="px-5 py-4">
                    <span className="font-medium text-gray-700">{exp.convertedAmount?.toFixed(2)}</span>
                    <span className="text-gray-400 text-xs ml-1">{companyCurrency}</span>
                  </td>
                  <td className="px-5 py-4">
                    <Badge status={exp.status} />
                  </td>
                </tr>
              ))}
              {expenses.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-gray-400">
                    No expenses submitted yet.
                  </td>
                </tr>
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
                  <p className="text-sm text-gray-500 mt-0.5">Submitted by {selected.submittedBy.name}</p>
                </div>
                <Badge status={selected.status} />
              </div>

              <div className="px-6 py-5">
                <div className="grid grid-cols-2 gap-4 text-sm mb-6">
                  {[
                    ["Category",  selected.category],
                    ["Date",      new Date(selected.date).toLocaleDateString()],
                    ["Amount",    `${selected.amount} ${selected.currency}`],
                    ["Converted", `${selected.convertedAmount?.toFixed(2)} ${companyCurrency}`],
                    ["Paid By",   selected.paidBy],
                    ["Remarks",   selected.remarks || "—"],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-0.5">{k}</p>
                      <p className="font-medium text-gray-900">{v}</p>
                    </div>
                  ))}
                </div>

                {selected.approvals.length > 0 && (
                  <div className="border-t border-[#e8eaf0] pt-4 mb-5">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
                      Approval History
                    </p>
                    <div className="space-y-2">
                      {selected.approvals.map(a => (
                        <div
                          key={a.id}
                          className="flex items-center justify-between bg-[#f6f7fb] rounded-xl px-4 py-2.5"
                        >
                          <span className="font-semibold text-sm text-gray-800">{a.approver.name}</span>
                          <Badge status={a.status} />
                          <span className="text-xs text-gray-400">
                            {a.decidedAt
                              ? new Date(a.decidedAt).toLocaleString()
                              : "Awaiting decision"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  onClick={() => setSelected(null)}
                  className="border border-[#e8eaf0] text-gray-600 hover:bg-gray-50 px-5 py-2.5 rounded-xl text-sm transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}