import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { DynamicForm } from "../../react/src/index.tsx";
import type {
  FrameworkFormPreviewConfig,
  FrameworkPreviewController
} from "./framework-preview-types.ts";

export function mountPreview(
  host: HTMLElement,
  config: FrameworkFormPreviewConfig
): FrameworkPreviewController {
  const root = createRoot(host);
  const render = (next: FrameworkFormPreviewConfig) => {
    root.render(createElement(DynamicForm, {
      config: next.config,
      options: next.options
    }));
  };
  render(config);
  return {
    update(nextConfig) {
      render(nextConfig);
    },
    destroy() {
      root.unmount();
    }
  };
}
