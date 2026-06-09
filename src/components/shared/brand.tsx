import { Truck } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

type BrandProps = {
  compact?: boolean;
  href?: string;
};

export function Brand({ compact = false, href = "/" }: BrandProps) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 font-semibold tracking-tight">
      <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-white">
        <Truck className="size-5" />
      </span>
      <span className={cn("whitespace-nowrap", compact && "hidden")}>Driver CRM</span>
    </Link>
  );
}
