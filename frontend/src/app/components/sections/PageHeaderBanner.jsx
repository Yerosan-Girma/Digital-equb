export function VisibleMoneyBackdrop({ className = "" }) {
  return (
    <>
      <img
        src="/images/equb-money.jpg"
        alt=""
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full object-cover opacity-50 ${className}`}
        loading="eager"
        decoding="async"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0F172A]/60 via-[#0F172A]/65 to-[#0F172A]/80" />
    </>
  );
}

export function PageHeaderBanner({ eyebrow, title, description }) {
  return (
    <section className="relative overflow-hidden bg-[#0F172A] text-white border-b border-slate-800">
      <VisibleMoneyBackdrop />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400 mb-2">
            {eyebrow}
          </p>
        )}
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">{title}</h1>
        {description && (
          <p className="mt-3 text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
            {description}
          </p>
        )}
      </div>
    </section>
  );
}
