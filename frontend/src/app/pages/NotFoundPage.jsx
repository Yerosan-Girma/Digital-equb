import { Link } from "react-router-dom";
import { Home, ArrowLeft } from "lucide-react";
import { Button } from "../components/ui/button";
import { useI18n } from "../providers/I18nProvider";

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <main className="min-h-screen bg-[#0F172A] flex items-center justify-center p-4 text-white">
      <div className="text-center max-w-md space-y-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">Error 404</p>
        <h1 className="text-4xl sm:text-6xl font-bold tracking-tight">Page not found</h1>
        <p className="text-slate-300 text-base leading-relaxed">
          The page you&apos;re looking for doesn&apos;t exist or may have been moved.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
          <Link to="/">
            <Button size="lg" className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold">
              <Home className="w-4 h-4 mr-2" />
              {t("common.backHome")}
            </Button>
          </Link>
          <Button
            size="lg"
            variant="outline"
            onClick={() => window.history.back()}
            className="w-full sm:w-auto border-white/20 bg-white/5 hover:bg-white/10 text-white"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t("common.goBack")}
          </Button>
        </div>
      </div>
    </main>
  );
}
