import { lazy, Suspense } from "react";
import { RouterProvider } from "react-router-dom";
import { router } from "./routes";
import { AuthProvider } from "./providers/AuthProvider";
import { I18nProvider } from "./providers/I18nProvider";
import ErrorBoundary from "./components/ErrorBoundary";

const Toaster = lazy(() =>
  import("./components/ui/sonner").then((m) => ({ default: m.Toaster }))
);

export default function App() {
  return (
    <I18nProvider>
      <ErrorBoundary>
        <AuthProvider>
          <RouterProvider router={router} />
          <Suspense fallback={null}>
            <Toaster position="bottom-right" richColors closeButton />
          </Suspense>
        </AuthProvider>
      </ErrorBoundary>
    </I18nProvider>
  );
}
