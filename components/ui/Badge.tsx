type Props = {
  status: string;
};

const map: Record<string, { bg: string; text: string; label: string }> = {
  DRAFT:    { bg: "bg-gray-100",   text: "text-gray-600",   label: "Draft" },
  PENDING:  { bg: "bg-amber-100",  text: "text-amber-700",  label: "Pending" },
  APPROVED: { bg: "bg-green-100",  text: "text-green-700",  label: "Approved" },
  REJECTED: { bg: "bg-red-100",    text: "text-red-700",    label: "Rejected" },
  SKIPPED:  { bg: "bg-gray-100",   text: "text-gray-400",   label: "Skipped" },
  ADMIN:    { bg: "bg-purple-100", text: "text-purple-700", label: "Admin" },
  MANAGER:  { bg: "bg-blue-100",   text: "text-blue-700",   label: "Manager" },
  EMPLOYEE: { bg: "bg-teal-100",   text: "text-teal-700",   label: "Employee" },
};

export default function Badge({ status }: Props) {
  const s = map[status] ?? { bg: "bg-gray-100", text: "text-gray-600", label: status };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold tracking-wide ${s.bg} ${s.text}`}>
      {s.label}
    </span>
  );
}