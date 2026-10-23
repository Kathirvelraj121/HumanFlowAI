import { PageHeader } from "@/components/Common/PageHeader";
import { ModelNotice } from "@/components/Common/ModelNotice";
import { cn } from "@/utils/cn";

/**
 * Shared shell for tool pages: header, model notice, options strip, then
 * input and result side by side (stacked below lg).
 */
export function ToolLayout({ tool, modelKey, modelRequired, options, input, result, below, headerActions }) {
  return (
    <div>
      <PageHeader icon={tool.icon} tint={tool.tint} title={tool.label} description={tool.blurb} actions={headerActions} />
      {modelKey && <ModelNotice modelKey={modelKey} modelName={tool.model} required={modelRequired} />}
      {options && (
        <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[16px] border border-border bg-glass px-4 py-3 shadow-[0_1px_2px_rgb(15_23_42/0.03)] backdrop-blur">
          {options}
        </div>
      )}
      <div className={cn("grid gap-5 lg:grid-cols-2")}>
        {input}
        {result}
      </div>
      {below && <div className="mt-5">{below}</div>}
    </div>
  );
}
