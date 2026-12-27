import type {
  GridPosition,
  Inhabitant,
  WorldMap
} from "../model";

export const ACTION_KINDS = [
  "eat",
  "gather-food",
  "gather-wood",
  "gather-stone",
  "fetch-water",
  "rest",
  "socialize",
  "explore",
  "build",
  "idle"
] as const;

export type ActionKind = (typeof ACTION_KINDS)[number];

export interface ActionTarget {
  readonly position: GridPosition | null;
  readonly inhabitantId: string | null;
  readonly resourceNodeId: string | null;
  readonly buildingId: string | null;
}

export interface ActionOption {
  readonly kind: ActionKind;
  readonly target: ActionTarget | null;
  /** Expected logical ticks; independent of render frame rate. */
  readonly durationTicks: number;
  /** Estimated effort in normalized work units; non-negative and finite. */
  readonly effort: number;
}

export interface ScoredAction {
  readonly option: ActionOption;
  /** Higher values are preferred. Must be finite. */
  readonly score: number;
  /** Human-readable explanation derived from the decision factors. */
  readonly reason: string;
}

export interface ActionDecision {
  readonly tick: number;
  readonly actorId: string;
  readonly selected: ScoredAction;
  /** Other feasible options, ordered from highest to lowest score. */
  readonly alternatives: readonly ScoredAction[];
}

export interface DecisionContext {
  readonly tick: number;
  readonly ticksPerDay: number;
  readonly map: WorldMap;
  readonly actor: Inhabitant;
  readonly population: readonly Inhabitant[];
}
