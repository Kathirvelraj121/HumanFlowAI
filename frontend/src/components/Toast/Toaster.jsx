import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return (
    <Sonner
      theme="dark"
      position="bottom-right"
      closeButton
      toastOptions={{
        classNames: {
          toast: "!rounded-lg !border !border-white/15 !bg-[#0c0e15]/95 !text-zinc-100 !shadow-[0_18px_45px_rgba(0,0,0,0.85)] !font-mono !text-xs !backdrop-blur-xl",
          description: "!text-zinc-400",
        },
      }}
    />
  );
}
