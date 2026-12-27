import "./style.css";
import { canonicalStringify } from "./core/serialize";
import { createInitialWorld } from "./world/factory";

const world = createInitialWorld(1847);
world.step(1);

const status = document.querySelector<HTMLElement>("#status");
if (status) {
  status.textContent =
    `Welt bereit · Tag ${world.clock.day} · ${world.populationCount} Bewohner`;
  status.dataset.state = "ready";
}

document.documentElement.dataset.worldReady = "true";
console.info("Miniature World domain initialized", canonicalStringify(world.snapshot()));
