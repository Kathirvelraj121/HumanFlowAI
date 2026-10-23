import { Toaster as Sonner } from "sonner";
import { useSettings } from "@/context/SettingsContext";

export function Toaster() {
  const { settings } = useSettings();
  return (
    <Sonner
      theme={settings.theme}
      position="bottom-right"
      closeButton
      toastOptions={{
        classNames: {
          toast: "!rounded-[14px] !border-border !bg-surface !text-foreground !shadow-lift !font-sans",
          description: "!text-muted-foreground",
        },
      }}
    />
  );
}
