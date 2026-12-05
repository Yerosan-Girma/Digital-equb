import { Toaster as Sonner } from "sonner";

const Toaster = ({ ...props }) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast bg-white text-slate-900 border border-slate-200 shadow-lg rounded-xl",
          description: "text-slate-600",
          actionButton: "bg-[#1E3A8A] text-white",
          cancelButton: "bg-slate-100 text-slate-700",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
