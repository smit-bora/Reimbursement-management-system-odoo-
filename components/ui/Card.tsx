export default function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-white border border-[#e8eaf0] rounded-2xl shadow-sm ${className}`}>
      {children}
    </div>
  );
}