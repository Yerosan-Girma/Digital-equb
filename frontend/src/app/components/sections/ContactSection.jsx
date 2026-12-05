import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, Phone, MapPin, Clock, CheckCircle2, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { apiRequest } from "../../lib/api";
import { useI18n } from "../../providers/I18nProvider";

function ContactSection({ showCtaBanner = true }) {
  const { t } = useI18n();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [formError, setFormError] = useState("");
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });

  const isFormValid =
    formData.name.trim().length > 0 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim()) &&
    formData.message.trim().length >= 6;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isFormValid) {
      setFormError(t("contact.validationError"));
      return;
    }

    setFormError("");
    setIsSubmitting(true);
    try {
      const data = await apiRequest("/api/contact", {
        method: "POST",
        body: formData,
        skipCache: true,
      });

      if (data.success) {
        setIsSent(true);
        setFormData({ name: "", email: "", message: "" });
        toast.success(t("contact.sentTitle"));
      } else {
        throw new Error(data.message || "Failed to send message");
      }
    } catch {
      const msg = t("contact.sendFailed");
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <section id="contact" className="py-16 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1E3A8A] mb-2">
                  {t("contact.eyebrow")}
                </p>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                  {t("contact.title")}
                </h2>
                <p className="mt-3 text-base text-slate-600 leading-relaxed">
                  {t("contact.subtitle")}
                </p>
              </div>

              <div className="divide-y divide-slate-200 border-t border-b border-slate-200 text-sm">
                <div className="py-4 flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#1E3A8A] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-900">{t("contact.emailLabel")}</p>
                    <a href="mailto:support@digitalequb.com" className="text-slate-600 underline-offset-4 hover:text-[#1E3A8A] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2">
                      support@digitalequb.com
                    </a>
                  </div>
                </div>
                <div className="py-4 flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#1E3A8A] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-900">{t("contact.phoneLabel")}</p>
                    <a href="tel:+251972467962" className="text-slate-600 underline-offset-4 hover:text-[#1E3A8A] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2">
                      +251 972 467 962
                    </a>
                  </div>
                </div>
                <div className="py-4 flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#1E3A8A] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-900">{t("contact.officeLabel")}</p>
                    <p className="text-slate-600">{t("contact.officeValue")}</p>
                  </div>
                </div>
                <div className="py-4 flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#1E3A8A] mt-0.5 shrink-0" />
                  <div className="w-full space-y-1">
                    <p className="font-medium text-slate-900">{t("contact.hoursLabel")}</p>
                    <div className="flex justify-between gap-2 text-slate-600">
                      <span className="font-medium text-slate-800">{t("contact.monFri")}</span>
                    </div>
                    <div className="flex justify-between gap-2 text-slate-600">
                      <span className="font-medium text-slate-800">{t("contact.saturday")}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 sm:p-8">
              {isSent ? (
                <div className="text-center py-10 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900">{t("contact.sentTitle")}</h3>
                  <p className="text-sm text-slate-600 max-w-sm mx-auto">{t("contact.sentBody")}</p>
                  <Button variant="outline" onClick={() => setIsSent(false)} className="mt-2 bg-white">
                    {t("contact.sendAnother")}
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  {formError && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                      {formError}
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="contact-name" className="text-slate-700 text-sm font-medium">
                        {t("contact.fullName")}
                      </Label>
                      <Input
                        id="contact-name"
                        type="text"
                        placeholder={t("contact.namePlaceholder")}
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="h-11 bg-white border-slate-200"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="contact-email" className="text-slate-700 text-sm font-medium">
                        {t("contact.emailAddress")}
                      </Label>
                      <Input
                        id="contact-email"
                        type="email"
                        placeholder={t("contact.emailPlaceholder")}
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="h-11 bg-white border-slate-200"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="contact-message" className="text-slate-700 text-sm font-medium">
                      {t("contact.message")}
                    </Label>
                    <Textarea
                      id="contact-message"
                      rows={4}
                      placeholder={t("contact.messagePlaceholder")}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="bg-white border-slate-200 resize-none"
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto px-6 h-11 bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 text-white"
                  >
                    {isSubmitting ? t("contact.sending") : t("contact.sendMessage")}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {showCtaBanner && (
        <section className="relative overflow-hidden py-16 lg:py-20 bg-[#0F172A] text-white border-t border-slate-800">
          <img
            src="/images/equb-money.jpg"
            alt=""
            aria-hidden="true"
            width={840}
            height={630}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-45 pointer-events-none select-none"
          />
          <div className="absolute inset-0 bg-[#0F172A]/68 pointer-events-none" aria-hidden="true" />
          <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8 relative z-10">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">
              {t("contact.ctaTitle")}
            </h2>
            <p className="text-base sm:text-lg text-slate-200 mb-7 max-w-2xl mx-auto">
              {t("contact.ctaSubtitle")}
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3">
              <Link to="/signup">
                <Button size="lg" className="w-full sm:w-auto h-12 px-7 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold">
                  {t("common.createFreeAccount")}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline" className="w-full sm:w-auto h-12 px-7 border-white/25 bg-white/10 hover:bg-white/15 text-white">
                  {t("common.signIn")}
                </Button>
              </Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

export default ContactSection;
