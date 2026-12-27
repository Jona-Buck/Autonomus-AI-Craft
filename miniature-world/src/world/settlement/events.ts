import type {
  BuildingType,
  GridPosition,
  ResourceInventory
} from "../model";

export interface BuildingStartedEvent {
  readonly tick: number;
  readonly kind: "building-started";
  readonly buildingId: string;
  readonly buildingType: BuildingType;
  readonly position: GridPosition;
  readonly builderId: string;
  readonly reservedMaterials: ResourceInventory;
  readonly message: string;
}

export interface BuilderJoinedEvent {
  readonly tick: number;
  readonly kind: "builder-joined";
  readonly buildingId: string;
  readonly buildingType: BuildingType;
  readonly position: GridPosition;
  readonly builderId: string;
  readonly totalBuilders: number;
  readonly message: string;
}

export interface BuildingCompletedEvent {
  readonly tick: number;
  readonly kind: "building-completed";
  readonly buildingId: string;
  readonly buildingType: BuildingType;
  readonly position: GridPosition;
  /** IDs of all residents who contributed to the finished project. */
  readonly builderIds: readonly string[];
  readonly workCompleted: number;
  readonly message: string;
}

export type SettlementEvent =
  | BuildingStartedEvent
  | BuilderJoinedEvent
  | BuildingCompletedEvent;
