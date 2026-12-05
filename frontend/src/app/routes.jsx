import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router-dom";
import { RootLayout } from "./layouts/RootLayout";
import { HomePage } from "./pages/HomePage";

const DashboardLayout = lazy(() =>
  import("./layouts/DashboardLayout").then((m) => ({ default: m.DashboardLayout }))
);
const AdminRouteProtection = lazy(() => import("./components/AdminRouteProtection"));
const UserRouteProtection = lazy(() => import("./components/UserRouteProtection"));

const LoginPage = lazy(() => import("./pages/LoginPage").then((m) => ({ default: m.LoginPage })));
const SignupPage = lazy(() => import("./pages/SignupPage").then((m) => ({ default: m.SignupPage })));
const ForgotPasswordPage = lazy(() =>
  import("./pages/ForgotPasswordPage").then((m) => ({ default: m.ForgotPasswordPage }))
);
const DashboardPage = lazy(() =>
  import("./pages/DashboardPage").then((m) => ({ default: m.DashboardPage }))
);
const BrowseGroupsPage = lazy(() =>
  import("./pages/BrowseGroupsPage").then((m) => ({ default: m.BrowseGroupsPage }))
);
const GroupDetailPage = lazy(() =>
  import("./pages/GroupDetailPage").then((m) => ({ default: m.GroupDetailPage }))
);
const PaymentsPage = lazy(() =>
  import("./pages/PaymentsPage").then((m) => ({ default: m.PaymentsPage }))
);
const ProfilePage = lazy(() =>
  import("./pages/ProfilePage").then((m) => ({ default: m.ProfilePage }))
);
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage"));
const NotFoundPage = lazy(() =>
  import("./pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage }))
);
const AboutPage = lazy(() => import("./pages/AboutPage").then((m) => ({ default: m.AboutPage })));
const PricingPage = lazy(() =>
  import("./pages/PricingPage").then((m) => ({ default: m.PricingPage }))
);
const ContactPage = lazy(() =>
  import("./pages/ContactPage").then((m) => ({ default: m.ContactPage }))
);
const HowItWorksPage = lazy(() =>
  import("./pages/HowItWorksPage").then((m) => ({ default: m.HowItWorksPage }))
);
const FeaturesPage = lazy(() =>
  import("./pages/FeaturesPage").then((m) => ({ default: m.FeaturesPage }))
);
const SupportPage = lazy(() =>
  import("./pages/SupportPage").then((m) => ({ default: m.SupportPage }))
);
const LegalPage = lazy(() => import("./pages/LegalPage").then((m) => ({ default: m.LegalPage })));

function PageLoadingFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3 text-slate-600">
        <div className="animate-spin rounded-full h-7 w-7 border-2 border-slate-200 border-t-[#1E3A8A]" />
        <span className="text-xs font-medium">Loading...</span>
      </div>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    Component: RootLayout,
    children: [
      { index: true, element: <HomePage /> },
      { path: "login", element: <Suspense fallback={<PageLoadingFallback />}><LoginPage /></Suspense> },
      { path: "signup", element: <Suspense fallback={<PageLoadingFallback />}><SignupPage /></Suspense> },
      { path: "forgot-password", element: <Suspense fallback={<PageLoadingFallback />}><ForgotPasswordPage /></Suspense> },
      { path: "about", element: <Suspense fallback={<PageLoadingFallback />}><AboutPage /></Suspense> },
      { path: "how-it-works", element: <Suspense fallback={<PageLoadingFallback />}><HowItWorksPage /></Suspense> },
      { path: "pricing", element: <Suspense fallback={<PageLoadingFallback />}><PricingPage /></Suspense> },
      { path: "contact", element: <Suspense fallback={<PageLoadingFallback />}><ContactPage /></Suspense> },
      { path: "features", element: <Suspense fallback={<PageLoadingFallback />}><FeaturesPage /></Suspense> },
      { path: "support", element: <Suspense fallback={<PageLoadingFallback />}><SupportPage /></Suspense> },
      { path: "privacy", element: <Suspense fallback={<PageLoadingFallback />}><LegalPage topic="privacy" /></Suspense> },
      { path: "terms", element: <Suspense fallback={<PageLoadingFallback />}><LegalPage topic="terms" /></Suspense> },
      { path: "security", element: <Suspense fallback={<PageLoadingFallback />}><LegalPage topic="security" /></Suspense> },
    ],
  },
  {
    path: "/dashboard",
    element: (
      <Suspense fallback={<PageLoadingFallback />}>
        <UserRouteProtection />
      </Suspense>
    ),
    children: [
      {
        element: (
          <Suspense fallback={<PageLoadingFallback />}>
            <DashboardLayout />
          </Suspense>
        ),
        children: [
          { index: true, element: <Suspense fallback={<PageLoadingFallback />}><DashboardPage /></Suspense> },
          { path: "groups", element: <Suspense fallback={<PageLoadingFallback />}><BrowseGroupsPage /></Suspense> },
          { path: "groups/:groupId", element: <Suspense fallback={<PageLoadingFallback />}><GroupDetailPage /></Suspense> },
          { path: "payments", element: <Suspense fallback={<PageLoadingFallback />}><PaymentsPage /></Suspense> },
          { path: "profile", element: <Suspense fallback={<PageLoadingFallback />}><ProfilePage /></Suspense> },
        ],
      },
    ],
  },
  {
    path: "/admin",
    element: (
      <Suspense fallback={<PageLoadingFallback />}>
        <AdminRouteProtection />
      </Suspense>
    ),
    children: [
      { index: true, element: <Suspense fallback={<PageLoadingFallback />}><AdminDashboardPage /></Suspense> },
    ],
  },
  {
    path: "*",
    element: <Suspense fallback={<PageLoadingFallback />}><NotFoundPage /></Suspense>,
  },
]);
