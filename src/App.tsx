import { lazy, Suspense, useState, type ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
// Landing page and the tiny 404 stay eager for fast first paint.
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import BudgetBar from "./components/BudgetBar";
import { chooseHomeVariant } from "./lib/homeVariant";

// Heavier routes are code-split so they do not weigh down the homepage bundle.
const Lighthouse = lazy(() => import("./pages/Lighthouse"));
const AI = lazy(() => import("./pages/AI"));
// The B design ("the beam") of those two pages, for the A/B test. Each loads
// only for a visitor who gets it. Who gets which design: src/lib/homeVariant.ts.
const LighthouseB = lazy(() => import("./features/lighthouse-b/LighthouseB"));
const AiB = lazy(() => import("./features/ai-b/AiB"));
const Assessment = lazy(() => import("./pages/Assessment"));
const AdminAssessment = lazy(() => import("./pages/AdminAssessment"));
const SurveyRoute = lazy(() => import("./pages/SurveyRoute"));
const SizingPoker = lazy(() => import("./pages/SizingPoker"));
const Budget = lazy(() => import("./pages/Budget"));
const KiWorkshop = lazy(() => import("./pages/KiWorkshop"));

const queryClient = new QueryClient();

const RouteFallback = () => (
  <div className="min-h-screen bg-background" aria-hidden="true" />
);

// A page with two designs. The choice is made once for this visit to the page,
// before the first paint. B waits on its own paper-coloured ground.
const ByVariant = ({ a, b }: { a: ReactNode; b: ReactNode }) => {
  const [variant] = useState(() => chooseHomeVariant().variant);
  if (variant !== "b") return a;
  return <Suspense fallback={<div className="min-h-screen bg-[#f4f2ea]" aria-hidden="true" />}>{b}</Suspense>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <HelmetProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          {/* Year-end budget note; hides itself after 31 December 2026. */}
          <BudgetBar />
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/lighthouse" element={<ByVariant a={<Lighthouse />} b={<LighthouseB />} />} />
              <Route path="/ai" element={<ByVariant a={<AI />} b={<AiB />} />} />
              <Route path="/assessment" element={<Assessment />} />
              <Route path="/admin/dashboard" element={<AdminAssessment />} />
              <Route
                path="/admin/assessment"
                element={<Navigate to="/admin/dashboard" replace />}
              />
              <Route
                path="/admin"
                element={<Navigate to="/admin/dashboard" replace />}
              />
              <Route path="/survey" element={<SurveyRoute />} />
              <Route path="/sizing-poker" element={<SizingPoker />} />
              <Route path="/budget" element={<Budget />} />
              {/* Unlisted, German, reachable by link only. */}
              <Route path="/ki-sinnvoll-nutzen" element={<KiWorkshop />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </HelmetProvider>
  </QueryClientProvider>
);

export default App;
