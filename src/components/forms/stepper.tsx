import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export type StepperItem = {
  id: string;
  label: string;
  description?: string;
};

type StepperProps = {
  steps: StepperItem[];
  currentStep: number;
  className?: string;
};

export function Stepper({ steps, currentStep, className }: StepperProps) {
  return (
    <ol className={cn("flex flex-col gap-3 sm:flex-row sm:gap-0", className)}>
      {steps.map((step, index) => {
        const isComplete = index < currentStep;
        const isCurrent = index === currentStep;

        return (
          <li key={step.id} className="relative flex flex-1 gap-3 sm:block">
            <div className="flex flex-col items-center sm:flex-row">
              <span
                className={cn(
                  "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                  isComplete && "border-primary bg-primary text-primary-foreground",
                  isCurrent && "border-primary bg-primary/10 text-primary ring-4 ring-primary/10",
                  !isComplete && !isCurrent && "bg-card text-muted-foreground",
                )}
                aria-current={isCurrent ? "step" : undefined}
              >
                {isComplete ? <Check className="size-4" /> : index + 1}
              </span>
              {index < steps.length - 1 && (
                <span
                  className={cn(
                    "h-full w-px bg-border sm:h-px sm:w-full",
                    isComplete && "bg-primary",
                  )}
                  aria-hidden="true"
                />
              )}
            </div>
            <div className="pb-5 sm:mt-3 sm:pr-4">
              <p className={cn("text-sm font-medium", isCurrent && "text-primary")}>
                {step.label}
              </p>
              {step.description && (
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                  {step.description}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
