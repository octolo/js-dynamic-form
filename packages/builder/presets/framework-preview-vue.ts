import { createApp, h, reactive } from "vue";
import { createTooltipPlugin } from "@octolo/js-overlay-vue";
import { DynamicForm } from "../../vue/src/index.ts";
import type {
  FrameworkFormPreviewConfig,
  FrameworkPreviewController
} from "./framework-preview-types.ts";

export function mountPreview(
  host: HTMLElement,
  config: FrameworkFormPreviewConfig
): FrameworkPreviewController {
  const state = reactive({ config });
  const app = createApp({
    setup() {
      return () => h(DynamicForm, {
        config: state.config.config,
        options: state.config.options
      });
    }
  });
  app.use(createTooltipPlugin());
  app.mount(host);
  return {
    update(nextConfig) {
      state.config = nextConfig;
    },
    destroy() {
      app.unmount();
    }
  };
}
