export function BrandMark({ className = "w-8 h-8" }) {
  return (
    <div
      className={`rounded-lg bg-[#1E3A8A] text-white flex items-center justify-center font-bold text-sm tracking-tight select-none shrink-0 ${className}`}
      aria-hidden="true"
    >
      DE
    </div>
  );
}
