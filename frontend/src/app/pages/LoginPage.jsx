import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, AlertCircle, Lock, Mail } from "lucide-react";
import { GoogleLogin } from "@react-oauth/google";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { BrandMark } from "../components/BrandMark";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { GoogleOAuthWrapper } from "../components/GoogleOAuthWrapper";
import { useAuth } from "../providers/AuthProvider";
import { useI18n } from "../providers/I18nProvider";

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

function LoginContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loginWithGoogle, isAuthenticated, user } = useAuth();
  const { t } = useI18n();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [googleError, setGoogleError] = useState(false);
  const googleContainerRef = useRef(null);
  const [googleBtnWidth, setGoogleBtnWidth] = useState(320);

  useEffect(() => {
    function updateWidth() {
      if (googleContainerRef.current) {
        const w = Math.floor(googleContainerRef.current.clientWidth);
        if (w > 0) {
          setGoogleBtnWidth(Math.min(360, Math.max(240, w)));
        }
      }
    }
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  if (isAuthenticated) {
    return <Navigate to={user?.isAdmin ? "/admin" : "/dashboard"} replace />;
  }

  async function handleLogin(event) {
    event.preventDefault();
    setErrorMessage("");
    setSubmitting(true);
    try {
      const payload = await login(email.trim(), password);
      toast.success("Signed in successfully");
      const target = payload?.user?.isAdmin ? "/admin" : location.state?.from || "/dashboard";
      navigate(target, { replace: true });
    } catch (error) {
      const msg = error.message || "Unable to sign in. Check your email and password.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleSuccess(response) {
    setErrorMessage("");
    try {
      if (!response?.credential) {
        throw new Error("No Google credential returned");
      }
      const payload = await loginWithGoogle(response.credential);
      toast.success("Signed in with Google");
      const target = payload?.user?.isAdmin ? "/admin" : location.state?.from || "/dashboard";
      navigate(target, { replace: true });
    } catch (error) {
      setGoogleError(true);
      const msg = error.message || "Google sign-in failed. Try email and password instead.";
      setErrorMessage(msg);
      toast.error(msg);
    }
  }

  function handleGoogleError() {
    setGoogleError(true);
    setErrorMessage("Google sign-in is unavailable right now. Please sign in with email and password.");
  }

  return (
    <main className="min-h-screen bg-white lg:grid lg:grid-cols-12">
      <div className="hidden lg:block lg:col-span-5 relative bg-[#0F172A] overflow-hidden">
        <img
          src="/images/equb-auth.jpg"
          alt="Ethiopian community Equb coordinators verifying mobile payments and savings ledger"
          width={780}
          height={1040}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-top opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/50 to-[#0F172A]/20" />
        <div className="relative z-10 h-full flex flex-col justify-between p-10 text-white">
          <Link to="/" className="inline-flex items-center gap-2.5 w-fit">
            <BrandMark className="w-9 h-9" inverted />
            <span className="text-lg font-semibold tracking-tight">{t("common.brand")}</span>
          </Link>
          <div className="max-w-sm space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-400">
              {t("auth.loginPanelEyebrow")}
            </p>
            <p className="text-lg font-medium text-white leading-snug">{t("auth.loginPanelText")}</p>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 flex flex-col justify-center py-8 sm:py-10 px-4 sm:px-8">
        <div className="w-full max-w-md mx-auto">
          <div className="flex items-center justify-between gap-3 mb-7">
            <Link to="/" className="inline-flex items-center gap-2.5 text-slate-900 lg:invisible">
              <BrandMark className="w-9 h-9" />
              <span className="text-lg font-semibold tracking-tight">{t("common.brand")}</span>
            </Link>
            <LanguageSwitcher />
          </div>

          <div className="mb-7">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {t("auth.signInTitle")}
            </h1>
            <p className="text-sm text-slate-600 mt-1.5">{t("auth.signInSubtitle")}</p>
          </div>

          {errorMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {GOOGLE_CLIENT_ID && !googleError && (
            <>
              <div ref={googleContainerRef} className="w-full flex justify-center overflow-hidden">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={handleGoogleError}
                  theme="outline"
                  shape="rectangular"
                  size="large"
                  text="continue_with"
                  locale="en"
                  width={String(googleBtnWidth)}
                />
              </div>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-3 text-slate-600 font-medium tracking-wider">
                    {t("auth.orContinueWith")}
                  </span>
                </div>
              </div>
            </>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium text-slate-700">
                {t("auth.emailLabel")}
              </Label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-11 pl-10 bg-white border-slate-200 text-slate-900"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="password" className="text-sm font-medium text-slate-700">
                  {t("auth.passwordLabel")}
                </Label>
                <Link to="/forgot-password" className="text-xs font-medium text-[#1E3A8A] hover:underline">
                  {t("auth.forgotPassword")}
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder={t("auth.passwordPlaceholder")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-11 pl-10 pr-10 bg-white border-slate-200 text-slate-900"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-11 bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white font-semibold mt-2"
            >
              {submitting ? t("auth.signingIn") : t("auth.signInBtn")}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            {t("auth.newToEqub")}{" "}
            <Link to="/signup" className="font-semibold text-[#1E3A8A] hover:underline">
              {t("auth.createAnAccount")}
            </Link>
          </p>

          <p className="mt-6 text-center text-xs text-slate-600">
            {t("auth.securityNote")} &middot;{" "}
            <Link to="/security" className="hover:text-slate-900 underline">
              {t("auth.securityDetails")}
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

export function LoginPage() {
  return (
    <GoogleOAuthWrapper>
      <LoginContent />
    </GoogleOAuthWrapper>
  );
}
