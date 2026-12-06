import type { ReactNode } from "react";

import { GlassCard, type GlassCardProps } from "@/components/liquid-glass/glass-card";

type GlassCardHostProps = Omit<GlassCardProps, "children" | "className"> & {
  children?: ReactNode;
  hostClassName?: string;
};

export default function GlassCardHost({
  children,
  hostClassName,
  ...props
}: GlassCardHostProps) {
  return (
    <GlassCard {...props} className={hostClassName}>
      {children}
    </GlassCard>
  );
}
