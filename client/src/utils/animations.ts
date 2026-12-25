import {
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  FadeInUp,
  ZoomIn,
} from "react-native-reanimated";

export function revealDown(delay = 0) {
  return FadeInDown.springify().damping(18).stiffness(140).delay(delay);
}

export function revealUp(delay = 0, duration = 380) {
  return FadeInUp.delay(delay).duration(duration);
}

export function revealSide(delay = 0, from: "left" | "right" = "right") {
  const builder = from === "left" ? FadeInLeft : FadeInRight;
  return builder.delay(delay).duration(360);
}

export function revealZoom(delay = 0, duration = 320) {
  return ZoomIn.delay(delay).duration(duration);
}
