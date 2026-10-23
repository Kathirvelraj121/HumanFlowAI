import { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { motion } from "framer-motion";
import { Navbar } from "@/components/Navbar/Navbar";
import { Sidebar } from "@/components/Sidebar/Sidebar";
import { ErrorBoundary } from "@/components/Common/ErrorBoundary";
import { PageLoader } from "@/components/Loader/Loader";
import { cn } from "@/utils/cn";

const COLLAPSE_KEY = "hw-sidebar-collapsed";

export default function DashboardLayout() {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
    } catch { /* ignore */ }
  }, [collapsed]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="min-h-dvh">
      {/* Two soft colour fields behind the glass chrome. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 -top-40 size-[520px] rounded-full bg-primary/[0.07] blur-3xl" />
        <div className="absolute -right-32 top-1/3 size-[460px] rounded-full bg-accent/[0.06] blur-3xl" />
      </div>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
      <div className={cn("transition-[padding] duration-300 ease-out", collapsed ? "lg:pl-[72px]" : "lg:pl-[264px]")}>
        <Navbar onOpenMobile={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<PageLoader />}>
              <motion.div key={pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: "easeOut" }}>
                <Outlet />
              </motion.div>
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
