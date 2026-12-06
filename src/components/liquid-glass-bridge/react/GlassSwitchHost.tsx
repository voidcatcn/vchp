import { Switch, type SwitchProps } from "@/components/liquid-glass/controls/Switch";

type GlassSwitchHostProps = SwitchProps & { hostClassName?: string };

export default function GlassSwitchHost({
  hostClassName: _hostClassName,
  ...props
}: GlassSwitchHostProps) {
  return <Switch {...props} />;
}
