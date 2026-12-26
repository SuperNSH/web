import type { CodeLanguage } from "@hmziqrs/brand-core/data";

export interface HyperCodeTab {
  value: string;
  label: string;
  file: string;
  lang: CodeLanguage;
  install: string;
  code: string;
}

export type BatteryIconName =
  | "database"
  | "clipboard"
  | "globe"
  | "key"
  | "fingerprint"
  | "lock"
  | "grid"
  | "camera"
  | "bluetooth"
  | "scan"
  | "cpu"
  | "layers"
  | "credit-card"
  | "shield"
  | "flame"
  | "cloud";

export interface BatteryItem {
  name: string;
  role: string;
  href: string;
  icon: BatteryIconName;
}

export const hyperCodeTabs: readonly HyperCodeTab[] = [
  {
    value: "query",
    label: "Query",
    file: "src/screens/todos.tsx",
    lang: "typescript",
    install: "nsh add nsh-query",
    code: `import { Text, View } from "nsh";
import { createQuery } from "nsh-query";

export function Todos() {
  const todos = createQuery<string[]>(() => ({
    queryKey: ["todos"],
    queryFn: ({ signal }) =>
      fetch("https://api.example.com/todos", { signal })
        .then((r) => r.json()),
    staleTime: 30_000,
  }));
  return (
    <View>
      <Text>{\`\${todos.data?.length ?? 0} todos\`}</Text>
    </View>
  );
}`,
  },
  {
    value: "widgets",
    label: "Widgets",
    file: "src/widgets/counter.rs",
    lang: "rust",
    install: "nsh add nsh-widgets",
    code: `use nsh_widgets::{WidgetError, configure, set_data, set_ui};

pub fn publish() -> Result<(), WidgetError> {
    configure("group.com.example.app");
    set_ui("Counter", &serde_json::json!({
        "v": 1,
        "root": {
            "t": "col",
            "children": [
                { "t": "text", "text": "{count}" },
                { "t": "button", "action": "inc:count", "text": "+1" }
            ]
        }
    }))?;
    set_data("Counter", &serde_json::json!({ "count": 0 }))
}`,
  },
  {
    value: "auth",
    label: "Auth",
    file: "src/auth/login.rs",
    lang: "rust",
    install: "nsh add nsh-auth",
    code: `use std::sync::Arc;
use nsh_auth::{Auth, AuthConfig, MemoryStore, ProviderId, ReqwestHttp, SystemClock};

pub async fn sign_in(callback_url: &str) -> Result<(), Box<dyn std::error::Error>> {
    let auth = Auth::new(
        AuthConfig::for_provider(ProviderId::Google)
            .client_id("your-client-id.apps.googleusercontent.com")
            .redirect_uri("com.example.app://callback"),
        Arc::new(MemoryStore::new()),
        Arc::new(SystemClock),
        Arc::new(ReqwestHttp::new()?),
    );
    let _request = auth.authorize_request(ProviderId::Google)?;
    let _session = auth.complete(ProviderId::Google, callback_url).await?;
    Ok(())
}`,
  },
  {
    value: "biometrics",
    label: "Biometrics",
    file: "src/auth/unlock.rs",
    lang: "rust",
    install: "nsh add nsh-biometrics",
    code: `use nsh_biometrics::{AuthOptions, BiometricsError, LocalAuth};

pub async fn unlock(auth: &LocalAuth) -> Result<bool, BiometricsError> {
    if !auth.is_device_supported().await? {
        return Ok(false);
    }
    auth.authenticate("Unlock your notes", &AuthOptions::default()).await
}`,
  },
  {
    value: "webgpu",
    label: "WebGPU",
    file: "src/gpu/triangle.tsx",
    lang: "typescript",
    install: "nsh add nsh-webgpu",
    code: `import { View } from "nsh";
import { Canvas, type CanvasRef } from "nsh-webgpu";

const vertWGSL = \`@vertex
fn main(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  var pos = array<vec2f, 3>(vec2(0.0, 0.5), vec2(-0.5, -0.5), vec2(0.5, -0.5));
  return vec4f(pos[i], 0.0, 1.0);
}\`;

const fragWGSL = \`@fragment
fn main() -> @location(0) vec4f { return vec4(1.0, 0.0, 0.0, 1.0); }\`;

export function Triangle({ draw }: { draw: (canvas: CanvasRef) => void }) {
  return (
    <View style={{ flex: 1 }}>
      <Canvas ref={(canvas) => canvas && draw(canvas)} style={{ flex: 1 }} />
    </View>
  );
}`,
  },
];

export const hyperBatteries: readonly BatteryItem[] = [
  {
    name: "nsh-query",
    role: "Async cache and retries",
    href: "/query/latest/",
    icon: "database",
  },
  {
    name: "nsh-form",
    role: "Typed form state",
    href: "/form/latest/",
    icon: "clipboard",
  },
  {
    name: "nsh-http",
    role: "HTTP client and SSE",
    href: "/http/latest/",
    icon: "globe",
  },
  {
    name: "nsh-auth",
    role: "OAuth 2.0 and OIDC",
    href: "/auth/latest/",
    icon: "key",
  },
  {
    name: "nsh-biometrics",
    role: "Face ID, Hello, polkit",
    href: "/biometrics/latest/",
    icon: "fingerprint",
  },
  {
    name: "nsh-secure-storage",
    role: "OS secret key-value",
    href: "/secure-storage/latest/",
    icon: "lock",
  },
  {
    name: "nsh-widgets",
    role: "Home-screen Widget IR",
    href: "/widgets/latest/",
    icon: "grid",
  },
  {
    name: "nsh-camera",
    role: "Photo, video, preview",
    href: "/camera/latest/",
    icon: "camera",
  },
  {
    name: "nsh-bluetooth",
    role: "BLE central and peripheral",
    href: "/bluetooth/latest/",
    icon: "bluetooth",
  },
  {
    name: "nsh-ocr",
    role: "On-device text recognition",
    href: "/ocr/latest/",
    icon: "scan",
  },
  {
    name: "nsh-webgpu",
    role: "WebGPU on wgpu 29",
    href: "/webgpu/latest/",
    icon: "cpu",
  },
  {
    name: "nsh-skia",
    role: "2D canvas on skia-safe",
    href: "/skia/latest/",
    icon: "layers",
  },
  {
    name: "nsh-purchases",
    role: "StoreKit 2 and Play Billing",
    href: "/purchases/latest/",
    icon: "credit-card",
  },
  {
    name: "nsh-permissions",
    role: "OS capability prompts",
    href: "/permissions/latest/",
    icon: "shield",
  },
  {
    name: "nsh-firebase",
    role: "20-crate Firebase SDK",
    href: "/firebase/latest/",
    icon: "flame",
  },
  {
    name: "nsh-amplify",
    role: "AWS Amplify Gen 2",
    href: "/amplify/latest/",
    icon: "cloud",
  },
];

export const hyperMorePackages: readonly { name: string; href: string }[] = [
  { name: "nsh-presence", href: "/presence/latest/" },
  { name: "supernsh-icons", href: "/icons/latest/" },
  { name: "nsh-microphone", href: "/microphone/latest/" },
  { name: "nsh-qr-code", href: "/qr-code/latest/" },
  { name: "nsh-text-to-speech", href: "/text-to-speech/latest/" },
  { name: "nsh-media-viewer", href: "/media-viewer/latest/" },
  { name: "nsh-pdf-export", href: "/pdf-export/latest/" },
  { name: "nsh-background", href: "/background/latest/" },
  { name: "nsh-connectivity", href: "/connectivity/latest/" },
  { name: "nsh-deep-links", href: "/deep-links/latest/" },
  { name: "nsh-device-info", href: "/device-info/latest/" },
  { name: "nsh-in-app-review", href: "/in-app-review/latest/" },
  { name: "nsh-logging", href: "/logging/latest/" },
  { name: "nsh-share", href: "/share/latest/" },
  { name: "nsh-wake-lock", href: "/wake-lock/latest/" },
];

export const hyperCopy = {
  headline: "Native libraries for Native Shell apps.",
  lede: "34 MIT-licensed dual Rust and TSX libraries under one docs hub for macOS, iOS, Android, Windows, Linux, and web.",
  codeTitle: "Your first module.",
  batteriesTitle: "Batteries included.",
  batteriesMoreLabel: "Browse all 34 libraries",
  targetsTitle: "Six targets, one contract.",
};
