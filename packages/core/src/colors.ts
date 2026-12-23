import {
  contrastColor,
  createSemanticColors
} from "@octolo/js-ui";

export interface SemanticPalette {
  "--jdf-success": string;
  "--jdf-danger": string;
  "--jdf-warning": string;
  "--jdf-info": string;
}

export { contrastColor };

export function createSemanticPalette(themeColor: string): SemanticPalette {
  const colors = createSemanticColors(themeColor);
  return {
    "--jdf-success": colors.success,
    "--jdf-danger": colors.danger,
    "--jdf-warning": colors.warning,
    "--jdf-info": colors.info
  };
}
