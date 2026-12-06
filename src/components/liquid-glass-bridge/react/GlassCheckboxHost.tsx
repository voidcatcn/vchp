import type { ReactNode } from "react";

import {
  Checkbox,
  type CheckboxProps,
} from "@/components/liquid-glass/controls/Checkbox";

type GlassCheckboxHostProps = Omit<CheckboxProps, "children"> & {
  children?: ReactNode;
};

export default function GlassCheckboxHost(props: GlassCheckboxHostProps) {
  return <Checkbox {...props} />;
}
