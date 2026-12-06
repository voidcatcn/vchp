import { createPortal } from "react-dom";

import { GlassLayer } from "@/components/liquid-glass/glass-layer";

export type AutoGlassHost = {
  id: string;
  element: HTMLElement;
};

const SHADOW = "0 16.5px 36px rgba(0, 0, 0, 0.08), 0 26.4px 55.9px rgba(0, 0, 0, 0.08)";

function AutoGlassPortal({ host }: { host: AutoGlassHost }) {
  return createPortal(
    <>
      <GlassLayer
        material="clear"
        tint={0.82}
        blur={3}
        live={false}
        swell={false}
        pull={false}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-[2] rounded-[inherit]"
        style={{ boxShadow: SHADOW }}
      />
    </>,
    host.element,
    host.id,
  );
}

export default function DomGlassPortals({ hosts }: { hosts: AutoGlassHost[] }) {
  return (
    <>
      {hosts.map((host) => (
        <AutoGlassPortal key={host.id} host={host} />
      ))}
    </>
  );
}
