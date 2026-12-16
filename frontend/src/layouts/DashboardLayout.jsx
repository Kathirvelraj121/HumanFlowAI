import { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { motion } from "framer-motion";
import { EmberAtmosphere } from "@/components/Hud/EmberAtmosphere";
import { Navbar } from "@/components/Navbar/Navbar";
import { Sidebar } from "@/components/Sidebar/Sidebar";
import { ErrorBoundary } from "@/components/Common/ErrorBoundary";
import { PageLoader } from "@/components/Loader/Loader";
import { cn } from "@/utils/cn";

export default function DashboardLayout() {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isShowcase = pathname === "/";

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="relative min-h-dvh bg-[#050507] text-white">
      <EmberAtmosphere density={isShowcase ? 42 : 24} />
      <Sidebar mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />

      {/* Outer precision framed HUD container — mirrors video's signature rounded viewport border */}
      <div className="relative z-10 min-h-dvh p-2 sm:p-3 lg:p-4">
        <div className="hud-viewport-frame relative flex min-h-[calc(100dvh-1rem)] flex-col overflow-x-clip sm:min-h-[calc(100dvh-1.5rem)] lg:min-h-[calc(100dvh-2rem)]">
          {/* Subtle top golden telemetry accent dash on frame rim */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 z-40 h-[2px] w-28 -translate-x-1/2 bg-gradient-to-r from-transparent via-amber-400/80 to-transparent"
          />

          <Navbar onOpenMobile={() => setMobileOpen(true)} />

          <main className={cn("relative flex-1", !isShowcase && "mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8")}>
            <ErrorBoundary key={pathname}>
              <Suspense fallback={<PageLoader />}>
                <motion.div
                  key={pathname}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                >
                  <Outlet />
                </motion.div>
              </Suspense>
            </ErrorBoundary>
          </main>
        </div>
      </div>
    </div>
  );
}
