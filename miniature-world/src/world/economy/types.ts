import type { GridPosition, Inventory } from "../model";

export const RESOURCE_KINDS = ["food", "wood", "stone", "water"] as const;
export type ResourceKind = (typeof RESOURCE_KINDS)[number];

export interface ResourceNodeState {
  readonly id: string;
  readonly kind: ResourceKind;
  /** A reachable standing position from which the resource can be collected. */
  readonly position: GridPosition;
  readonly amount: number;
  readonly capacity: number;
  /** Whole units restored per full world day. */
  readonly regenerationPerDay: number;
  /** Last whole-day boundary already applied to this node. */
  readonly lastRegeneratedTick: number;
}

export interface SharedStorageState {
  readonly id: string;
  readonly position: GridPosition;
  readonly inventory: Inventory;
  /** Maximum total resource units across all four kinds. */
  readonly capacity: number;
}

export interface HarvestResult {
  readonly node: ResourceNodeState;
  readonly inventory: Inventory;
}

export interface DepositResult {
  readonly inventory: Inventory;
  readonly storage: SharedStorageState;
  readonly transferred: number;
}

export type EconomyEventKind = "low-stock" | "gathered" | "deposited" | "consumed";

export interface EconomyEvent {
  readonly tick: number;
  readonly kind: EconomyEventKind;
  readonly resourceKind: ResourceKind;
  readonly amount: number;
  readonly inhabitantId: string | null;
  readonly source?: "personal-inventory" | "shared-storage";
  readonly threshold?: number;
  readonly message: string;
}

