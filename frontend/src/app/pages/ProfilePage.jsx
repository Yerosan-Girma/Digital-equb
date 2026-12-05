import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Lock, Bell, CheckCircle2, AlertCircle, Camera, Trash2, Globe } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";
import { Switch } from "../components/ui/switch";
import { Skeleton } from "../components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { apiRequest } from "../lib/api";
import { useAuth } from "../providers/AuthProvider";
import { useI18n } from "../providers/I18nProvider";
import { formatDate, getInitials, getOptimizedAvatarUrl } from "../lib/format";
import { resizeAvatarFile } from "../lib/imageResize";

export function ProfilePage() {
  const navigate = useNavigate();
  const { setUser, logout } = useAuth();
  const { language, setLanguage, languages, t } = useI18n();
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [resizeNote, setResizeNote] = useState("");
  const [profile, setProfile] = useState({
    full_name: "",
    email: "",
    phone: "",
    bio: "",
    avatar_url: "",
    auth_provider: "local",
    groups_count: 0,
    completed_payments: 0,
    created_at: "",
    notify_payment_reminders: true,
    notify_winner_announcements: true,
    notify_new_member_alerts: false,
    notify_email_updates: true,
  });
  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: "",
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      try {
        const response = await apiRequest("/api/users/profile", { signal: controller.signal });
        setProfile(response.user);
        setUser(response.user);
      } catch (err) {
        if (err?.name === "AbortError") return;
        if (err.status === 401 || err.status === 403) {
          logout();
          navigate("/login", { replace: true });
          return;
        }
        toast.error(err.message || "Failed to load profile");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAvatarSelect(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setSavingAvatar(true);
    try {
      const { dataUrl, originalBytes, resizedBytes, width, height } = await resizeAvatarFile(file, {
        size: 128,
      });
      const response = await apiRequest("/api/users/profile", {
        method: "PUT",
        body: { avatar_url: dataUrl },
      });
      setProfile((current) => ({ ...current, ...response.user }));
      setUser((prev) => ({ ...(prev || {}), ...response.user }));
      const origKb = (originalBytes / 1024).toFixed(0);
      const outKb = (resizedBytes / 1024).toFixed(1);
      setResizeNote(`Optimized from ${origKb} KB to ${outKb} KB (${width}x${height})`);
      toast.success(`Profile photo resized to ${outKb} KB and saved`);
    } catch (err) {
      toast.error(err.message || "Could not process profile photo");
    } finally {
      setSavingAvatar(false);
    }
  }

  async function handleRemoveAvatar() {
    setSavingAvatar(true);
    try {
      const response = await apiRequest("/api/users/profile", {
        method: "PUT",
        body: { avatar_url: null },
      });
      setProfile((current) => ({ ...current, ...response.user, avatar_url: "" }));
      setUser((prev) => ({ ...(prev || {}), ...response.user, avatar_url: null }));
      setResizeNote("");
      toast.success("Profile photo removed");
    } catch (err) {
      toast.error(err.message || "Could not remove profile photo");
    } finally {
      setSavingAvatar(false);
    }
  }

  async function handleUpdateProfile(e) {
    e.preventDefault();
    if (!profile.full_name?.trim()) {
      toast.error("Full name cannot be empty.");
      return;
    }

    setSavingProfile(true);
    try {
      const response = await apiRequest("/api/users/profile", {
        method: "PUT",
        body: {
          full_name: profile.full_name.trim(),
          email: profile.email.trim(),
          phone: profile.phone?.trim() || "",
          bio: profile.bio?.trim() || "",
        },
      });
      setProfile((current) => ({ ...current, ...response.user }));
      setUser((prev) => ({ ...(prev || {}), ...response.user }));
      toast.success("Profile updated successfully");
    } catch (err) {
      toast.error(err.message || "Could not update profile");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (passwords.new.length < 6) {
      toast.error("New password must be at least 6 characters.");
      return;
    }
    if (passwords.new !== passwords.confirm) {
      toast.error("New passwords do not match.");
      return;
    }

    setSavingPassword(true);
    try {
      await apiRequest("/api/users/change-password", {
        method: "PUT",
        body: {
          current_password: passwords.current,
          new_password: passwords.new,
        },
      });
      setPasswords({ current: "", new: "", confirm: "" });
      toast.success("Password changed successfully");
    } catch (err) {
      toast.error(err.message || "Failed to change password");
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleSavePreferences() {
    setSavingPrefs(true);
    try {
      const response = await apiRequest("/api/users/profile/preferences", {
        method: "PUT",
        body: {
          notify_payment_reminders: Boolean(profile.notify_payment_reminders),
          notify_winner_announcements: Boolean(profile.notify_winner_announcements),
          notify_new_member_alerts: Boolean(profile.notify_new_member_alerts),
          notify_email_updates: Boolean(profile.notify_email_updates),
        },
      });

      setProfile((current) => ({ ...current, ...response.preferences }));
      toast.success("Notification preferences saved");
    } catch (err) {
      toast.error(err.message || "Could not save notification preferences");
    } finally {
      setSavingPrefs(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  const isGoogleAuth = profile.auth_provider === "google";
  const avatarSrc = getOptimizedAvatarUrl(profile.avatar_url || "", 128);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          {t("profilePage.title")}
        </h1>
        <p className="text-sm text-slate-600 mt-1">{t("profilePage.subtitle")}</p>
      </div>

      {/* Compact Responsive Profile Identity Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 sm:p-5 rounded-xl border border-slate-200 bg-white">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <Avatar className="w-14 h-14 sm:w-16 sm:h-16 border border-slate-200 shrink-0">
            <AvatarImage
              src={avatarSrc}
              alt={profile.full_name}
              width={64}
              height={64}
              decoding="async"
            />
            <AvatarFallback className="bg-[#1E3A8A] text-white text-lg font-bold">
              {getInitials(profile.full_name)}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">{profile.full_name}</h2>
              {profile.email_verified ? (
                <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px]">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  {t("profilePage.verified")}
                </Badge>
              ) : null}
            </div>
            <p className="text-slate-600 text-sm truncate">{profile.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarSelect}
                className="sr-only"
                aria-label={t("profilePage.uploadPhoto")}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 sm:h-8 text-xs border-slate-200"
                onClick={() => fileInputRef.current?.click()}
                disabled={savingAvatar}
              >
                <Camera className="w-3.5 h-3.5 mr-1.5" />
                {savingAvatar
                  ? t("profilePage.optimizing")
                  : avatarSrc
                  ? t("profilePage.changePhoto")
                  : t("profilePage.uploadPhoto")}
              </Button>
              {avatarSrc && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-9 sm:h-8 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                  onClick={handleRemoveAvatar}
                  disabled={savingAvatar}
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1" />
                  {t("profilePage.remove")}
                </Button>
              )}
              {resizeNote && <span className="text-[11px] font-medium text-emerald-700">{resizeNote}</span>}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 md:flex gap-4 sm:gap-6 md:text-right border-t md:border-t-0 md:border-l pt-3 md:pt-0 md:pl-6 border-slate-200 shrink-0">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500">{t("profilePage.joined")}</p>
            <p className="text-xs sm:text-sm font-semibold text-slate-900 mt-0.5 truncate">
              {formatDate(profile.created_at)}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500">{t("profilePage.circles")}</p>
            <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">{profile.groups_count ?? 0}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500">{t("profilePage.paidRounds")}</p>
            <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
              {profile.completed_payments ?? 0}
            </p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="profile" className="w-full space-y-4">
        <TabsList className="grid w-full grid-cols-3 h-auto p-1">
          <TabsTrigger value="profile" className="text-xs sm:text-sm py-2">
            <User className="w-4 h-4 mr-1.5" />
            {t("profilePage.tabProfile")}
          </TabsTrigger>
          <TabsTrigger value="security" className="text-xs sm:text-sm py-2">
            <Lock className="w-4 h-4 mr-1.5" />
            {t("profilePage.tabSecurity")}
          </TabsTrigger>
          <TabsTrigger value="notifications" className="text-xs sm:text-sm py-2">
            <Bell className="w-4 h-4 mr-1.5" />
            {t("profilePage.tabAlerts")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
            <div className="pb-4 mb-5 border-b border-slate-100">
              <h3 className="text-base font-semibold text-slate-900">{t("profilePage.personalInfo")}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{t("profilePage.photoHint")}</p>
            </div>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="name">{t("profilePage.fullName")}</Label>
                  <Input
                    id="name"
                    value={profile.full_name || ""}
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                    required
                    className="h-11 sm:h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email">{t("profilePage.email")}</Label>
                  <Input
                    id="email"
                    type="email"
                    value={profile.email || ""}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    required
                    className="h-11 sm:h-10"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="phone">{t("profilePage.phoneNumber")}</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+251911234567"
                    value={profile.phone || ""}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    className="h-11 sm:h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bio">{t("profilePage.bio")}</Label>
                  <Input
                    id="bio"
                    placeholder={t("profilePage.bioPlaceholder")}
                    value={profile.bio || ""}
                    onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                    className="h-11 sm:h-10"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full sm:w-auto h-11 sm:h-10 bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white"
                disabled={savingProfile}
              >
                {savingProfile ? t("common.saving") : t("profilePage.saveChanges")}
              </Button>
            </form>
          </div>

          {/* Display Language Cardless Strip */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
            <div className="flex items-start gap-3 mb-4">
              <Globe className="w-5 h-5 text-[#1E3A8A] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-semibold text-slate-900">{t("profilePage.languagePreference")}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{t("profilePage.languageHint")}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {languages.map((lang) => {
                const active = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setLanguage(lang.code)}
                    className={`flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-colors ${
                      active
                        ? "border-[#1E3A8A] bg-blue-50/60 text-[#1E3A8A] font-semibold"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span>{lang.nativeLabel}</span>
                    <span className="text-xs opacity-75">{lang.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="security">
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
            <div className="pb-4 mb-5 border-b border-slate-100">
              <h3 className="text-base font-semibold text-slate-900">{t("profilePage.passwordAuth")}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{t("profilePage.authSubtitle")}</p>
            </div>
            {isGoogleAuth ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[#1E3A8A] shrink-0 mt-0.5" />
                <div className="text-sm text-slate-600">
                  <p className="font-semibold text-slate-900">{t("profilePage.googleActive")}</p>
                  <p className="mt-1">{t("profilePage.googleActiveDesc")}</p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
                <div className="space-y-1.5">
                  <Label htmlFor="currentPassword">{t("profilePage.currentPassword")}</Label>
                  <Input
                    id="currentPassword"
                    type="password"
                    value={passwords.current}
                    onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                    required
                    className="h-11 sm:h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="newPassword">{t("profilePage.newPassword")}</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={passwords.new}
                    onChange={(e) => setPasswords({ ...passwords, new: e.target.value })}
                    required
                    className="h-11 sm:h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword">{t("profilePage.confirmNewPassword")}</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={passwords.confirm}
                    onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                    required
                    className="h-11 sm:h-10"
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full sm:w-auto h-11 sm:h-10 bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white"
                  disabled={savingPassword}
                >
                  {savingPassword ? t("profilePage.updating") : t("profilePage.updatePassword")}
                </Button>
              </form>
            )}
          </div>
        </TabsContent>

        <TabsContent value="notifications">
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="p-4 sm:px-6 border-b border-slate-100">
              <h3 className="text-base font-semibold text-slate-900">{t("profilePage.notifPrefs")}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{t("profilePage.notifPrefsSub")}</p>
            </div>
            <div className="divide-y divide-slate-100 px-4 sm:px-6">
              {[
                {
                  key: "notify_payment_reminders",
                  title: t("profilePage.prefs.remindersTitle"),
                  desc: t("profilePage.prefs.remindersDesc"),
                },
                {
                  key: "notify_winner_announcements",
                  title: t("profilePage.prefs.winnersTitle"),
                  desc: t("profilePage.prefs.winnersDesc"),
                },
                {
                  key: "notify_new_member_alerts",
                  title: t("profilePage.prefs.membersTitle"),
                  desc: t("profilePage.prefs.membersDesc"),
                },
                {
                  key: "notify_email_updates",
                  title: t("profilePage.prefs.emailTitle"),
                  desc: t("profilePage.prefs.emailDesc"),
                },
              ].map((pref) => (
                <div key={pref.key} className="flex items-center justify-between gap-4 py-4">
                  <div className="min-w-0 pr-2">
                    <p className="text-sm font-medium text-slate-900">{pref.title}</p>
                    <p className="text-xs text-slate-500">{pref.desc}</p>
                  </div>
                  <Switch
                    checked={Boolean(profile[pref.key])}
                    onCheckedChange={(checked) => setProfile({ ...profile, [pref.key]: checked })}
                  />
                </div>
              ))}
            </div>

            <div className="p-4 sm:px-6 bg-slate-50/70 border-t border-slate-100">
              <Button
                className="w-full sm:w-auto h-11 sm:h-10 bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white"
                onClick={handleSavePreferences}
                disabled={savingPrefs}
              >
                {savingPrefs ? t("common.saving") : t("profilePage.savePrefs")}
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
