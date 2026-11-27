import { useMemo } from "react";
import { useWindowDimensions } from "react-native";

export type WindowWidthClass = "compact" | "medium" | "expanded";

export interface AdaptiveLayout {
  width: number;
  height: number;
  widthClass: WindowWidthClass;
  isCompact: boolean;
  isMedium: boolean;
  isExpanded: boolean;
  isLargeScreen: boolean;
  contentMaxWidth: number | undefined;
  horizontalPadding: number;
}

/**
 * Clases de tamaño alineadas con Material 3 / Android 16 WindowSizeClass:
 * - compact: < 600dp (teléfonos en vertical)
 * - medium: 600..839dp (plegables desplegados, tablets pequeñas, horizontal)
 * - expanded: >= 840dp (tablets grandes, ventanas de escritorio)
 */
export function useAdaptiveLayout(): AdaptiveLayout {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const widthClass: WindowWidthClass =
      width >= 840 ? "expanded" : width >= 600 ? "medium" : "compact";
    const isCompact = widthClass === "compact";
    const isMedium = widthClass === "medium";
    const isExpanded = widthClass === "expanded";
    const isLargeScreen = !isCompact;

    return {
      width,
      height,
      widthClass,
      isCompact,
      isMedium,
      isExpanded,
      isLargeScreen,
      contentMaxWidth: isExpanded ? 840 : isMedium ? 680 : undefined,
      horizontalPadding: isLargeScreen ? 24 : 16,
    };
  }, [width, height]);
}
