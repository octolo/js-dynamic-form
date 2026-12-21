import type { FormConfig, FormOptions } from "@octolo/js-dynamic-form";

export interface FrameworkFormPreviewConfig {
  config: FormConfig;
  options: FormOptions;
}

export interface FrameworkPreviewController {
  update(config: FrameworkFormPreviewConfig): void;
  destroy(): void;
}
