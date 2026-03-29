type Props = {
  label: string;
  value: string | number;
  sub?: string;
  color?: "default" | "yellow" | "green" | "red" | "blue";
};

const colors = {
  default: "text-gray-900",
  yellow:  "text-amber-600",
  green:   "text-green-600",
  red:     "text-red-600",
  blue:    "text-blue-600",
};

export default function StatCard({ label, value, sub, color = "default" }: Props) {
  return (
    <div className="bg-white border border-[#e8eaf0] rounded-2xl p-5 shadow-sm">
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">{label}</p>
      <p className={`text-3xl font-bold ${colors[color]}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}