import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, AlertCircle, Lock, Mail, Phone, User } from "lucide-react";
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

function SignupContent() {
  const navigate = useNavigate();
  const { signup, loginWithGoogle, isAuthenticated, user } = useAuth();
  const { t } = useI18n();
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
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

  function handleChange(event) {
    setFormData((prev) => ({ ...prev, [event.target.id]: event.target.value }));
  }

  async function handleGoogleSuccess(response) {
    setErrorMessage("");
    try {
      if (!response?.credential) {
        throw new Error("No Google credential returned");
      }
      const payload = await loginWithGoogle(response.credential);
      toast.success("Account ready");
      navigate(payload?.user?.isAdmin ? "/admin" : "/dashboard", { replace: true });
    } catch (error) {
      setGoogleError(true);
      const msg = error.message || "Google signup failed. Please use email signup.";
      setErrorMessage(msg);
      toast.error(msg);
    }
  }

  function handleGoogleError() {
    setGoogleError(true);
    setErrorMessage("Google signup is unavailable right now. Please sign up with email below.");
  }

  async function handleSignup(event) {
    event.preventDefault();
    setErrorMessage("");

    if (formData.password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await signup({
        full_name: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
      });
      toast.success("Welcome to Digital Equb!");
      navigate("/dashboard", { replace: true });
    } catch (error) {
      const msg = error.message || "Could not create account. Please check your details.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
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
              {t("auth.signupPanelEyebrow")}
            </p>
            <p className="text-lg font-medium text-white leading-snug">{t("auth.signupPanelText")}</p>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 flex flex-col justify-center py-8 sm:py-10 px-4 sm:px-8">
        <div className="w-full max-w-lg mx-auto">
          <div className="flex items-center justify-between gap-3 mb-7">
            <Link to="/" className="inline-flex items-center gap-2.5 text-slate-900 lg:invisible">
              <BrandMark className="w-9 h-9" />
              <span className="text-lg font-semibold tracking-tight">{t("common.brand")}</span>
            </Link>
            <LanguageSwitcher />
          </div>

          <div className="mb-7">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {t("auth.signupTitle")}
            </h1>
            <p className="text-sm text-slate-600 mt-1.5">{t("auth.signupSubtitle")}</p>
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
                  text="signup_with"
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
                    {t("auth.orRegisterWith")}
                  </span>
                </div>
              </div>
            </>
          )}

          <form onSubmit={handleSignup} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="fullName" className="text-sm font-medium text-slate-700">
                  {t("auth.fullNameLabel")}
                </Label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    id="fullName"
                    autoComplete="name"
                    placeholder="Abebe Bekele"
                    value={formData.fullName}
                    onChange={handleChange}
                    required
                    className="h-11 pl-10 bg-white border-slate-200 text-slate-900"
                  />
                </div>
              </div>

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
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="h-11 pl-10 bg-white border-slate-200 text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phone" className="text-sm font-medium text-slate-700">
                {t("auth.phoneLabel")}
              </Label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <Input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+251 91 234 5678"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  className="h-11 pl-10 bg-white border-slate-200 text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-sm font-medium text-slate-700">
                  {t("auth.passwordLabel")}
                </Label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder={t("auth.minCharsPlaceholder")}
                    value={formData.password}
                    onChange={handleChange}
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

              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword" className="text-sm font-medium text-slate-700">
                  {t("auth.confirmPasswordLabel")}
                </Label>
                <Input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder={t("auth.confirmPlaceholder")}
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  className="h-11 bg-white border-slate-200 text-slate-900"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-11 bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white font-semibold mt-2"
            >
              {submitting ? t("auth.creatingAccount") : t("auth.createAccountBtn")}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            {t("auth.alreadyHaveAccount")}{" "}
            <Link to="/login" className="font-semibold text-[#1E3A8A] hover:underline">
              {t("common.signIn")}
            </Link>
          </p>

          <p className="mt-6 text-center text-xs text-slate-600">
            {t("auth.agreePrefix")}{" "}
            <Link to="/terms" className="hover:text-slate-900 underline">
              {t("footer.termsOfService")}
            </Link>{" "}
            {t("auth.and")}{" "}
            <Link to="/privacy" className="hover:text-slate-900 underline">
              {t("footer.privacyPolicy")}
            </Link>
            .
          </p>
        </div>
      </div>
    </main>
  );
}

export function SignupPage() {
  return (
    <GoogleOAuthWrapper>
      <SignupContent />
    </GoogleOAuthWrapper>
  );
}
