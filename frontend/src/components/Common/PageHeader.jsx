import { TINTS } from "@/utils/constants";
import { cn } from "@/utils/cn";

export function PageHeader({ icon: Icon, tint = "primary", title, description, actions, className }) {
  return (
    <header className={cn("mb-6 flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="flex items-center gap-3.5">
        {Icon && (
          <span className={cn("grid size-11 place-items-center rounded-[14px]", TINTS[tint])}>
            <Icon className="size-5" />
          </span>
        )}
        <div>
          <h1 className="text-[22px] font-semibold leading-tight text-foreground">{title}</h1>
          {description && <p className="mt-0.5 text-[13.5px] text-muted-foreground">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}
