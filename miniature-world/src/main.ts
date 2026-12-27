import "./style.css";
import { World } from "./core/world";
import { canonicalStringify } from "./core/serialize";

const world = new World(1847);
world.step(1);

const status = document.querySelector<HTMLElement>("#status");
if (status) {
  status.textContent = `Weltkern bereit · Tag ${world.clock.day} · Tick ${world.clock.currentTick}`;
  status.dataset.state = "ready";
}

document.documentElement.dataset.worldReady = "true";
console.info("Miniature World core initialized", canonicalStringify(world.snapshot()));
