import type {
  BuildingType,
  GridPosition,
  ResourceInventory
} from "../model";

export interface BuildingPlannedEvent {
  readonly tick: number;
  readonly kind: "building-planned";
  readonly buildingId: string;
  readonly buildingType: BuildingType;
  readonly position: GridPosition;
  readonly capacityDeficit: number;
  readonly housingPriority: number;
  readonly message: string;
}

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
  /** Builders still assigned to the project in the completion tick. */
  readonly builderIds: readonly string[];
  /** Resident whose final action completed the project. */
  readonly completedBy: string;
  readonly workCompleted: number;
  readonly message: string;
}

export interface ShelterAssignedEvent {
  readonly tick: number;
  readonly kind: "shelter-assigned";
  readonly residentId: string;
  readonly shelterId: string;
  readonly shelterPosition: GridPosition;
  readonly accessPosition: GridPosition;
  readonly shelterNeedBefore: number;
  readonly shelterNeedAfter: number;
  readonly assignedResidentCount: number;
  readonly shelterCapacity: number;
  readonly message: string;
}

export type SettlementEvent =
  | BuildingPlannedEvent
  | BuildingStartedEvent
  | BuilderJoinedEvent
  | BuildingCompletedEvent
  | ShelterAssignedEvent;
