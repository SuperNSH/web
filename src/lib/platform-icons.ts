import { siApple, siLinux, siWindows } from "@hmziqrs/brand-core/brand-icons";
import { siAndroid } from "simple-icons";

export const platformIcons: Record<string, typeof siApple> = {
  macOS: siApple,
  iOS: siApple,
  Android: siAndroid,
  Windows: siWindows,
  Linux: siLinux,
};
