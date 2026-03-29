"use client";
import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { useSession } from "next-auth/react";

type Approval = {
  id: string;
  status: string;
  comment?: string;
  sequence: number;
  isRequired: boolean;
  approverId: string;
  approver: { id: string; name: string };
};

type Expense = {
  id: string;
  description: string;
  category: string;
  date: string;
  amount: number;
  currency: string;
  convertedAmount: number;
  status: string;
  submittedBy: { id: string; name: string };
  approvals: Approval[];
};

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-600",
  PENDING: "bg-yellow-100 text-yellow-700",
  APPROVED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
  SKIPPED: "bg-gray-100 text-gray-400",
};

export default function ApprovalsPage() {
  const { data: session, status } = useSession();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [comments, setComments] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const fetchExpenses = async () => {
    const res = await fetch("/api/expenses");
    const data = await res.json();
    setExpenses(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => {
    if (status === "authenticated") fetchExpenses();
  }, [status]);

  const handleAction = async (
    expenseId: string,
    action: "APPROVED" | "REJECTED"
  ) => {
    await fetch(`/api/expenses/${expenseId}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        comment: comments[expenseId] || "",
      }),
    });
    fetchExpenses();
  };

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-400">Loading approvals...</p>
        </div>
      </div>
    );
  }

  const userId = session?.user?.id;

  const pendingExpenses = expenses.filter(e =>
    e.approvals.some(a => a.approverId === userId && a.status === "PENDING")
  );

  const reviewedExpenses = expenses.filter(e =>
    e.approvals.some(
      a => a.approverId === userId && a.status !== "PENDING" && a.status !== "SKIPPED"
    )
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-6xl mx-auto p-6">

        {/* Summary */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl border p-4">
            <p className="text-sm text-gray-500">Pending Review</p>
            <p className="text-2xl font-bold text-yellow-600">{pendingExpenses.length}</p>
          </div>
          <div className="bg-white rounded-xl border p-4">
            <p className="text-sm text-gray-500">Approved by me</p>
            <p className="text-2xl font-bold text-green-600">
              {reviewedExpenses.filter(e =>
                e.approvals.find(a => a.approverId === userId)?.status === "APPROVED"
              ).length}
            </p>
          </div>
          <div className="bg-white rounded-xl border p-4">
            <p className="text-sm text-gray-500">Rejected by me</p>
            <p className="text-2xl font-bold text-red-600">
              {reviewedExpenses.filter(e =>
                e.approvals.find(a => a.approverId === userId)?.status === "REJECTED"
              ).length}
            </p>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-4">Approvals</h1>

        {/* Pending */}
        <div className="bg-white rounded-xl border overflow-hidden mb-6 shadow-sm">
          <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
            <h2 className="font-semibold text-gray-700">Awaiting Your Decision</h2>
            <span className="bg-yellow-100 text-yellow-700 text-xs px-2 py-1 rounded-full font-medium">
              {pendingExpenses.length} pending
            </span>
          </div>
          <table className="w-full text-sm">
            <thead className="border-b bg-gray-50/50">
              <tr>
                <th className="text-left p-4 font-medium text-gray-600">Description</th>
                <th className="text-left p-4 font-medium text-gray-600">Employee</th>
                <th className="text-left p-4 font-medium text-gray-600">Category</th>
                <th className="text-left p-4 font-medium text-gray-600">Amount</th>
                <th className="text-left p-4 font-medium text-gray-600">Comment</th>
                <th className="text-left p-4 font-medium text-gray-600">Action</th>
              </tr>
            </thead>
            <tbody>
              {pendingExpenses.map(exp => (
                <tr key={exp.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="p-4">
                    <p className="font-medium text-gray-900">{exp.description}</p>
                    <p className="text-xs text-gray-400">{new Date(exp.date).toLocaleDateString()}</p>
                  </td>
                  <td className="p-4 text-gray-600">{exp.submittedBy.name}</td>
                  <td className="p-4">
                    <span className="bg-blue-50 text-blue-700 text-xs px-2 py-1 rounded-full">
                      {exp.category}
                    </span>
                  </td>
                  <td className="p-4">
                    <p className="font-medium text-orange-600">{exp.amount} {exp.currency}</p>
                    <p className="text-xs text-gray-400">≈ {exp.convertedAmount?.toFixed(2)}</p>
                  </td>
                  <td className="p-4">
                    <input
                      className="border border-gray-300 rounded-lg p-2 text-xs w-36 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Optional comment..."
                      value={comments[exp.id] || ""}
                      onChange={e =>
                        setComments(c => ({ ...c, [exp.id]: e.target.value }))
                      }
                    />
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleAction(exp.id, "APPROVED")}
                        className="bg-green-500 hover:bg-green-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
                      >
                        ✓ Approve
                      </button>
                      <button
                        onClick={() => handleAction(exp.id, "REJECTED")}
                        className="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
                      >
                        ✕ Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {pendingExpenses.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-400">
                    🎉 No pending approvals. You're all caught up!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Reviewed */}
        {reviewedExpenses.length > 0 && (
          <div className="bg-white rounded-xl border overflow-hidden shadow-sm">
            <div className="p-4 border-b bg-gray-50">
              <h2 className="font-semibold text-gray-700">Already Reviewed</h2>
            </div>
            <table className="w-full text-sm">
              <thead className="border-b bg-gray-50/50">
                <tr>
                  <th className="text-left p-4 font-medium text-gray-600">Description</th>
                  <th className="text-left p-4 font-medium text-gray-600">Employee</th>
                  <th className="text-left p-4 font-medium text-gray-600">Category</th>
                  <th className="text-left p-4 font-medium text-gray-600">Amount</th>
                  <th className="text-left p-4 font-medium text-gray-600">Expense Status</th>
                  <th className="text-left p-4 font-medium text-gray-600">My Decision</th>
                </tr>
              </thead>
              <tbody>
                {reviewedExpenses.map(exp => {
                  const myApproval = exp.approvals.find(
                    a => a.approverId === userId
                  );
                  return (
                    <tr key={exp.id} className="border-b last:border-0 opacity-75">
                      <td className="p-4 text-gray-600">{exp.description}</td>
                      <td className="p-4 text-gray-600">{exp.submittedBy.name}</td>
                      <td className="p-4 text-gray-500">{exp.category}</td>
                      <td className="p-4 text-gray-600">{exp.amount} {exp.currency}</td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[exp.status]}`}>
                          {exp.status}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[myApproval?.status || "PENDING"]}`}>
                          {myApproval?.status}
                        </span>
                        {myApproval?.comment && (
                          <p className="text-xs text-gray-400 mt-1 italic">"{myApproval.comment}"</p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}