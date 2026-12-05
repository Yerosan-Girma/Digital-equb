import { Shield, CheckCircle, Users, TrendingUp } from "lucide-react";

export function TrustSection() {
  const trustPoints = [
    {
      icon: Shield,
      title: "Secure Transactions",
      description: "All payments are encrypted and tracked with verifiable Telebirr references.",
    },
    {
      icon: CheckCircle,
      title: "Verified Members",
      description: "Every member is verified before joining an Equb circle.",
    },
    {
      icon: Users,
      title: "Community Trust",
      description: "Built on traditional Ethiopian Equb values of mutual trust and accountability.",
    },
    {
      icon: TrendingUp,
      title: "Transparent Operations",
      description: "Full audit trail for all transactions and payouts.",
    },
  ];

  const stats = [
    { value: "10K+", label: "Active Users" },
    { value: "500+", label: "Equb Groups" },
    { value: "2M+", label: "ETB Saved" },
    { value: "99%", label: "Success Rate" },
  ];

  return (
    <section className="py-20 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">
            Why Trust Digital Equb?
          </h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Built on the foundation of traditional Ethiopian Equb, enhanced with modern technology
            for transparency and security.
          </p>
        </div>

        {/* Trust Points */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          {trustPoints.map((point, index) => {
            const Icon = point.icon;
            return (
              <div
                key={index}
                className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow"
              >
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">
                  {point.title}
                </h3>
                <p className="text-slate-600 text-sm">{point.description}</p>
              </div>
            );
          })}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="text-4xl font-bold text-blue-600 mb-2">{stat.value}</div>
              <div className="text-slate-600">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
