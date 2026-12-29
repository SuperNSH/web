import {
  query,
  form,
  http,
  presence,
  icons,
} from "#src/lib/shaders/core";
import {
  webgpu,
  skia,
} from "#src/lib/shaders/graphics";
import {
  auth,
  biometrics,
  secureStorage,
  firebase,
  amplify,
} from "#src/lib/shaders/auth";
import {
  widgets,
  camera,
  bluetooth,
  ocr,
  purchases,
  permissions,
  microphone,
  qrCode,
  textToSpeech,
} from "#src/lib/shaders/hardware";
import {
  mediaViewer,
  pdfExport,
  background,
  connectivity,
  deepLinks,
  deviceInfo,
  inAppReview,
  logging,
  share,
  wakeLock,
} from "#src/lib/shaders/system";
import {
  starter,
  iconGenerator,
  nativeDeps,
} from "#src/lib/shaders/tools";
import { stage } from "#src/lib/shaders/stage";

const bodies = {
  query,
  auth,
  widgets,
  webgpu,
  form,
  http,
  presence,
  icons,
  skia,
  biometrics,
  "secure-storage": secureStorage,
  firebase,
  amplify,
  camera,
  bluetooth,
  ocr,
  purchases,
  permissions,
  microphone,
  "qr-code": qrCode,
  "text-to-speech": textToSpeech,
  "media-viewer": mediaViewer,
  "pdf-export": pdfExport,
  background,
  connectivity,
  "deep-links": deepLinks,
  "device-info": deviceInfo,
  "in-app-review": inAppReview,
  logging,
  share,
  "wake-lock": wakeLock,
  starter,
  "icon-generator": iconGenerator,
  "native-deps": nativeDeps,
};

export type ShaderLibrary = keyof typeof bodies;

export const shaderLibraries = Object.keys(bodies) as ShaderLibrary[];

const isShaderLibrary = (slug: string): slug is ShaderLibrary => Object.hasOwn(bodies, slug);

export function libraryShader(slug: string): string {
  if (!isShaderLibrary(slug)) throw new Error(`No shader for: ${slug}`);
  return stage + bodies[slug];
}
