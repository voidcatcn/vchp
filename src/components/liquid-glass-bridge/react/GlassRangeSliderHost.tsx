import type { ReactNode } from "react";

import {
  RangeSlider,
  type RangeSliderProps,
} from "@/components/liquid-glass/controls/RangeSlider";

type GlassRangeSliderHostProps = Omit<RangeSliderProps, "children"> & {
  children?: ReactNode;
};

export default function GlassRangeSliderHost(props: GlassRangeSliderHostProps) {
  return <RangeSlider {...props} />;
}
