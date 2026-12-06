import type { ReactNode } from "react";

import {
  GlassButton,
  type GlassButtonProps,
} from "@/components/liquid-glass/glass-button";

type GlassButtonHostProps = Omit<GlassButtonProps, "children" | "className"> & {
  children?: ReactNode;
  hostClassName?: string;
};

export default function GlassButtonHost({
  children,
  hostClassName,
  ...props
}: GlassButtonHostProps) {
  return (
    <GlassButton {...props} className={hostClassName}>
      {children}
    </GlassButton>
  );
}
