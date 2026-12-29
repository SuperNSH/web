import { onPage } from "@hmziqrs/brand-core/page";
import { TAB_STRIP_CHANGE_EVENT } from "@hmziqrs/brand-core/tab-strip";
import { PREFERRED_LANG_KEY } from "./preferred-lang-head";
import type { Lang } from "./markdown/code-tabs";

const STRIP = "[data-tab-strip-driver]";
const ITEM = "[data-slot='tab-strip-item']";

let chosen: Lang | undefined;

const isLang = (value: unknown): value is Lang => value === "tsx" || value === "rust";

function read(): Lang | undefined {
  try {
    const saved = localStorage.getItem(PREFERRED_LANG_KEY);
    return isLang(saved) ? saved : chosen;
  } catch {
    return chosen;
  }
}

function save(lang: Lang): boolean {
  chosen = lang;
  try {
    localStorage.setItem(PREFERRED_LANG_KEY, lang);
    return true;
  } catch {
    return false;
  }
}

function langOf(item: HTMLElement): Lang | undefined {
  for (const value of [item.dataset.lang, item.dataset.value]) if (isLang(value)) return value;
  const label = /^\s*(tsx|rust)\b/i.exec(item.textContent ?? "")?.[1]?.toLowerCase();
  return isLang(label) ? label : undefined;
}

function itemsOf(strip: HTMLElement): HTMLElement[] {
  return [...strip.querySelectorAll<HTMLElement>(ITEM)].filter((item) => item.closest(STRIP) === strip);
}

function isOn(item: HTMLElement): boolean {
  return item.getAttribute("aria-selected") === "true" || item.getAttribute("aria-pressed") === "true";
}

function selectIn(strip: HTMLElement, lang: Lang): void {
  const items = itemsOf(strip);
  const langs = items.map(langOf);
  if (!langs.includes("tsx") || !langs.includes("rust")) return;
  const current = items.find(isOn);
  const target = current && langOf(current) === lang ? current : items[langs.indexOf(lang)];
  strip.dataset.value = target.dataset.value;
  for (const item of items) {
    const on = item === target;
    if (strip.dataset.tabStripDriver === "pressed") {
      item.setAttribute("aria-pressed", String(on));
      continue;
    }
    item.setAttribute("aria-selected", String(on));
    item.tabIndex = on ? 0 : -1;
    const panel = document.getElementById(item.getAttribute("aria-controls") ?? "");
    if (panel) panel.hidden = !on;
  }
}

function apply(): void {
  const lang = read();
  document.documentElement.dataset.preferredLang = lang ?? "tsx";
  if (!lang) return;
  for (const strip of document.querySelectorAll<HTMLElement>(STRIP)) {
    if (strip.dataset.tabStripDriver !== "route") selectIn(strip, lang);
  }
}

document.addEventListener(TAB_STRIP_CHANGE_EVENT, (event) => {
  if (!(event.target instanceof Element)) return;
  const strip = event.target.closest<HTMLElement>(STRIP);
  const value = (event as CustomEvent<{ value?: string }>).detail?.value;
  const item = strip && itemsOf(strip).find((candidate) => candidate.dataset.value === value);
  const lang = item && langOf(item);
  if (!strip || !lang) return;
  const langs = itemsOf(strip).map(langOf);
  if (!langs.includes("tsx") || !langs.includes("rust")) return;
  const focused =
    document.activeElement instanceof HTMLElement && strip.contains(document.activeElement)
      ? document.activeElement
      : undefined;
  const top = focused?.getBoundingClientRect().top;
  save(lang);
  apply();
  if (focused && top !== undefined)
    window.scrollBy({ top: focused.getBoundingClientRect().top - top, behavior: "instant" });
});

window.addEventListener("pageshow", apply);
window.addEventListener("storage", (event) => {
  if (event.key === PREFERRED_LANG_KEY) apply();
});
onPage(apply);
