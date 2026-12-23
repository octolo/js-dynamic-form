import { createApp } from "vue";
import { createTooltipPlugin } from "@octolo/js-overlay-vue";
import App from "./App.vue";
import "@octolo/js-dynamic-form/base.css";
import "@octolo/js-dynamic-form/themes/default.css";
import "@octolo/js-overlay/style.css";

createApp(App).use(createTooltipPlugin()).mount("#app");
