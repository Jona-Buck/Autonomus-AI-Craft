import "./style.css";
import { createInitialWorld } from "./world/factory";
import { DioramaRenderer } from "./rendering/renderer";

const world = createInitialWorld(1847);
const status = document.querySelector<HTMLElement>("#status");
const canvasHost = document.querySelector<HTMLElement>("#world-canvas");
const fallback = document.querySelector<HTMLElement>("#render-fallback");

function setStatus(message: string, state: "ready" | "warning"): void {
  if (!status) return;
  status.textContent = message;
  status.dataset.state = state;
}

if (status) {
  setStatus(
    "Welt bereit · Tag " + world.clock.day + " · " + world.populationCount + " Bewohner",
    "ready"
  );
}

let renderer: DioramaRenderer | null = null;

try {
  if (!canvasHost) throw new Error("The world canvas host is missing.");

  renderer = new DioramaRenderer(canvasHost);
  renderer.start();
  if (fallback) fallback.hidden = true;

  document.documentElement.dataset.worldReady = "true";
  document.documentElement.dataset.renderer = "webgl";

  window.addEventListener("pagehide", () => renderer?.dispose(), { once: true });
} catch (error) {
  console.warn("Miniature World could not initialize WebGL; showing the static fallback.", error);
  if (canvasHost) canvasHost.hidden = true;
  if (fallback) fallback.hidden = false;
  document.documentElement.dataset.renderer = "fallback";
  setStatus("3D-Darstellung nicht verfügbar · Statische Weltansicht", "warning");
}
