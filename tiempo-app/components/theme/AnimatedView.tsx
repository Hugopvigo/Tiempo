import Animated, { FadeInDown, Easing, useReducedMotion } from "react-native-reanimated";
import { View } from "react-native";
import type { ReactNode } from "react";

interface AnimatedViewProps {
  children: ReactNode;
  delay?: number;
}

export function AnimatedView({ children, delay = 0 }: AnimatedViewProps) {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <View>{children}</View>;
  }

  return (
    <Animated.View
      entering={FadeInDown.duration(280)
        .delay(Math.min(delay, 240))
        .easing(Easing.out(Easing.cubic))}
    >
      {children}
    </Animated.View>
  );
}
