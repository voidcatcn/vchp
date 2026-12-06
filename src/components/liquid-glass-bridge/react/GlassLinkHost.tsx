import type { AnchorHTMLAttributes, ReactNode } from "react";

import { GlassButton } from "@/components/liquid-glass/glass-button";

type GlassLinkHostProps = {
  children?: ReactNode;
  href: string;
  hostClassName?: string;
  ariaCurrent?: "page" | undefined;
} & Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  "children" | "href" | "className" | "onClick"
>;

export default function GlassLinkHost({
  children,
  href,
  hostClassName,
  ariaCurrent,
  ...rest
}: GlassLinkHostProps) {
  return (
    <GlassButton asChild className={hostClassName} pull={false}>
      <a
        {...rest}
        href={href}
        aria-current={ariaCurrent}
      >
        {children}
      </a>
    </GlassButton>
  );
}
