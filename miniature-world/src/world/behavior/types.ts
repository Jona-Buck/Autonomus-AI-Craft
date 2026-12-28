import type {
  Inhabitant,
  InhabitantActionKind,
  InhabitantActionTarget,
  Building,
  WorldMap
} from "../model";
import type { ResourceNodeState, SharedStorageState } from "../economy/types";
import { INHABITANT_ACTION_KINDS } from "../model";

export const ACTION_KINDS = INHABITANT_ACTION_KINDS;
export type ActionKind = InhabitantActionKind;
export type ActionTarget = InhabitantActionTarget;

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
  readonly resourceNodes: readonly ResourceNodeState[];
  readonly storage: SharedStorageState;
  readonly buildings: readonly Building[];
}
