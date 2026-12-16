import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { motion } from "framer-motion";
import { ArrowRight, Cpu, Eye, EyeOff, Lock, Mail, ShieldCheck, Sparkles, User } from "lucide-react";
import { toast } from "sonner";
import { EmberButton } from "@/components/Hud/EmberButton";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/utils/cn";

export default function Login() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const [mode, setMode] = useState(pathname === "/signup" ? "register" : "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === "register";

  const handleSubmit = (event) => {
    event.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (isRegister && name.trim().length < 2) {
      setError("Please enter your name (at least 2 characters).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    const result = isRegister
      ? register({ name, email: trimmedEmail, password })
      : login({ email: trimmedEmail, password, remember });

    setSubmitting(false);

    if (!result.ok) {
      setError(result.error || "Unable to authenticate.");
      return;
    }

    toast.success(
      isRegister
        ? `Account created — welcome, ${result.user.name}`
        : `Welcome back, ${result.user.name}`,
    );
    navigate("/humanizer");
  };

  return (
    <div className="relative flex min-h-[calc(100dvh-9rem)] items-center justify-center py-6">
      {/* Ambient molten-amber & cyan stage bloom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[120px]"
        style={{
          background:
            "radial-gradient(ellipse at 30% 50%, rgba(245,158,11,0.16), transparent 60%), radial-gradient(ellipse at 75% 50%, rgba(56,189,248,0.12), transparent 62%)",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-4xl"
      >
        <div className="hud-chamfer-border shadow-[0_30px_90px_rgba(0,0,0,0.85)]">
          <div className="hud-chamfer-inner grid overflow-hidden lg:grid-cols-12">
            {/* Left Column — Sentinel Showcase Stage */}
            <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 bg-gradient-to-b from-[#0d0f17] via-[#08090e] to-[#050507] p-8 lg:col-span-5 lg:flex">
              {/* Top amber accent hairline */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-10 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400/75 to-transparent"
              />

              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 font-mono text-[9.5px] uppercase tracking-[0.2em] text-amber-300">
                  <span className="size-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" />
                  Access Portal
                </div>

                <h1 className="hud-title mt-4 text-2xl font-black leading-tight">
                  ENTER THE
                  <br />
                  <span className="text-amber-400">HUMANFLOW</span> REALM
                </h1>

                <p className="hud-subtitle mt-3 text-[11.5px] leading-relaxed">
                  Authenticate to unlock your private local AI writing workspace, saved
                  bibliographies, and rewriting presets.
                </p>
              </div>

              {/* Glowing 3D Sentinel Centerpiece */}
              <div className="relative my-4 flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="animate-pulse-ember pointer-events-none absolute bottom-2 left-1/2 h-24 w-44 -translate-x-1/2 rounded-full blur-2xl"
                  style={{
                    background:
                      "radial-gradient(ellipse at center, rgba(251,146,60,0.55) 0%, rgba(245,158,11,0.2) 50%, transparent 75%)",
                  }}
                />
                <img
                  src="/showcase/artifact-core.jpg"
                  alt="HumanFlow AI Sentinel"
                  className="artifact-blend animate-float-slow relative h-52 w-52 object-contain"
                />
              </div>

              {/* Bottom Feature Telemetry */}
              <ul className="space-y-2.5 border-t border-white/10 pt-5 font-mono text-[11px] text-zinc-400">
                <li className="flex items-center gap-2.5">
                  <Cpu className="size-3.5 text-amber-400" />
                  <span>Local Ollama Llama 3.2 pipeline</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="size-3.5 text-sky-400" />
                  <span>Sentence-lock &amp; DOI verification</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Sparkles className="size-3.5 text-amber-300" />
                  <span>Zero cloud document tracking</span>
                </li>
              </ul>
            </div>

            {/* Right Column — Auth Form */}
            <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7">
              {/* Mode Switch Tabs */}
              <div className="mb-7 flex items-center gap-6 border-b border-white/10">
                {[
                  { id: "login", label: "Sign In" },
                  { id: "register", label: "Create Account" },
                ].map((tab) => {
                  const active = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setMode(tab.id);
                        setError("");
                      }}
                      className={cn(
                        "relative pb-3 font-display text-xs font-bold uppercase tracking-[0.16em] transition-colors",
                        active ? "text-white" : "text-zinc-500 hover:text-zinc-300",
                      )}
                    >
                      {tab.label}
                      {active && (
                        <motion.span
                          layoutId="auth-tab-underline"
                          className="absolute inset-x-0 bottom-0 h-[2px] bg-amber-400 shadow-[0_0_12px_#f59e0b]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div>
                <h2 className="font-display text-lg font-extrabold uppercase tracking-[0.12em] text-white sm:text-xl">
                  {isRegister ? "Forge Your Credentials" : "Operator Sign In"}
                </h2>
                <p className="mt-1.5 font-mono text-xs text-zinc-400">
                  {isRegister
                    ? "Create a local studio profile to personalize your workspace."
                    : "Enter your credentials to resume your HumanFlow AI session."}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                {isRegister && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-name"
                      className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
                      <input
                        id="auth-name"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Alex Mercer"
                        className="h-11 w-full rounded-md border border-white/12 bg-white/[0.04] pl-10 pr-4 font-mono text-xs text-white placeholder:text-zinc-500 outline-none transition-colors focus:border-amber-400/75 focus:bg-white/[0.07]"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-email"
                    className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="operator@humanflow.ai"
                      className="h-11 w-full rounded-md border border-white/12 bg-white/[0.04] pl-10 pr-4 font-mono text-xs text-white placeholder:text-zinc-500 outline-none transition-colors focus:border-amber-400/75 focus:bg-white/[0.07]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="auth-password"
                      className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400"
                    >
                      Password
                    </label>
                    {!isRegister && (
                      <button
                        type="button"
                        onClick={() => toast.info("Local sessions are stored on this device — create a new profile anytime.")}
                        className="font-mono text-[10px] uppercase tracking-[0.12em] text-amber-400/85 hover:text-amber-300"
                      >
                        Reset access?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={isRegister ? "new-password" : "current-password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="h-11 w-full rounded-md border border-white/12 bg-white/[0.04] pl-10 pr-11 font-mono text-xs text-white placeholder:text-zinc-500 outline-none transition-colors focus:border-amber-400/75 focus:bg-white/[0.07]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-amber-300"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                {!isRegister && (
                  <label className="flex cursor-pointer items-center gap-2.5 pt-1 font-mono text-[11px] text-zinc-400">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="size-4 accent-amber-400"
                    />
                    <span>Keep session active on this device</span>
                  </label>
                )}

                {error && (
                  <div
                    role="alert"
                    className="rounded-md border border-red-500/45 bg-red-500/12 px-3.5 py-2.5 font-mono text-[11.5px] text-red-200"
                  >
                    {error}
                  </div>
                )}

                <div className="pt-2">
                  <EmberButton
                    type="submit"
                    disabled={submitting}
                    className="w-full"
                    innerClassName="w-full py-3"
                  >
                    <span>{isRegister ? "CREATE ACCOUNT" : "ENTER STUDIO"}</span>
                    <ArrowRight className="size-3.5" />
                  </EmberButton>
                </div>
              </form>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 font-mono text-[11px] text-zinc-500">
                <Link
                  to="/humanizer"
                  className="text-zinc-400 transition-colors hover:text-amber-300"
                >
                  Continue without signing in →
                </Link>
                <Link to="/" className="text-zinc-500 transition-colors hover:text-white">
                  Back to Realm
                </Link>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
