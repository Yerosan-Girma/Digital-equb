import { useEffect, useRef, useState } from "react";
import { Globe, Check, ChevronDown } from "lucide-react";
import { Button } from "./ui/button";
import { useI18n } from "../providers/I18nProvider";

export function LanguageSwitcher({ inverted = false, fullWidth = false, className = "" }) {
  const { language, setLanguage, languages, t } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const active = languages.find((item) => item.code === language) || languages[0];

  useEffect(() => {
    if (!open) return undefined;
    function handlePointerDown(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={`relative ${fullWidth ? "w-full" : "inline-block"}`}>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={t("common.selectLanguage")}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((prev) => !prev)}
        className={`h-9 px-2.5 gap-1.5 text-xs font-medium ${
          inverted
            ? "text-slate-100 hover:text-white hover:bg-white/10"
            : "text-slate-700 hover:text-slate-900 hover:bg-slate-100"
        } ${fullWidth ? "w-full justify-between border border-slate-200" : ""} ${className}`}
      >
        <span className="inline-flex items-center gap-1.5">
          <Globe className="w-4 h-4 shrink-0" />
          <span>{fullWidth ? `${active.nativeLabel} (${active.shortLabel})` : active.shortLabel}</span>
        </span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </Button>

      {open && (
        <div
          role="menu"
          className={`absolute right-0 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg z-50 ${
            fullWidth ? "left-0 w-full" : ""
          }`}
        >
          {languages.map((item) => {
            const selected = item.code === language;
            return (
              <button
                key={item.code}
                type="button"
                role="menuitem"
                onClick={() => {
                  setLanguage(item.code);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors ${
                  selected ? "bg-slate-100" : "hover:bg-slate-50"
                }`}
              >
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-slate-900">
                    {item.nativeLabel} ({item.shortLabel})
                  </span>
                  {item.nativeLabel !== item.label && (
                    <span className="text-[11px] text-slate-500">{item.label}</span>
                  )}
                </div>
                {selected && <Check className="w-4 h-4 text-[#1E3A8A] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
