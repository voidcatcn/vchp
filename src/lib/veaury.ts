import { createRoot } from "react-dom/client";
import { setVeauryOptions } from "veaury";

// React 19 不再自动选择 render/createRoot；Veaury 需要显式注入一次。
setVeauryOptions({
  react: {
    createRoot,
  },
});
