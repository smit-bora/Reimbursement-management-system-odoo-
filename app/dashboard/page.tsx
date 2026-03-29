import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const role = session.user.role;

  if (role === "ADMIN") redirect("/admin/users");
  if (role === "MANAGER") redirect("/approvals");
  if (role === "EMPLOYEE") redirect("/expenses");

  return null;
}