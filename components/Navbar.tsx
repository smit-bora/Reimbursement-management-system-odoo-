"use client";
import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Badge from "./ui/Badge";

export default function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const role = session?.user?.role;

  const link = (href: string, label: string) => {
    const active = pathname === href;
    return (
      <Link
        href={href}
        className={`text-sm font-medium px-4 py-2 rounded-xl transition-all ${
          active
            ? "bg-[#4f6ef7] text-white shadow-sm"
            : "text-gray-500 hover:text-gray-900 hover:bg-gray-100"
        }`}
      >
        {label}
      </Link>
    );
  };

  return (
    <nav className="bg-white border-b border-[#e8eaf0] px-6 py-3 flex items-center justify-between sticky top-0 z-40 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="font-syne text-xl font-bold text-[#4f6ef7] mr-4 tracking-tight">
          Reimburse
        </span>
        {role === "ADMIN" && (
          <>
            {link("/admin/users", "Users")}
            {link("/admin/approval-rules", "Approval Rules")}
            {link("/admin/expenses", "Expenses")}
            {link("/approvals", "Approvals")}
            {link("/change-password", "Change Password")}
          </>
        )}
        {role === "MANAGER" && (
          <>
            {link("/approvals", "Approvals")}
            {link("/expenses", "My Expenses")}
            {link("/change-password", "Change Password")}
          </>
        )}
        {role === "EMPLOYEE" && (
          <>
            {link("/expenses", "My Expenses")}
            {link("/change-password", "Change Password")}
          </>
        )}
      </div>
      <div className="flex items-center gap-3">
        <div className="text-right hidden sm:block">
          <p className="text-sm font-semibold text-gray-800 leading-tight">
            {session?.user?.name}
          </p>
          <p className="text-xs text-gray-400">{session?.user?.email}</p>
        </div>
        {role && <Badge status={role} />}
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="ml-2 text-sm font-medium text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-xl transition-all border border-red-100"
        >
          Sign out
        </button>
      </div>
    </nav>
  );
}