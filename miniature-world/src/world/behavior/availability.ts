import type { Inhabitant } from "../model";

/**
 * A resident can be approached when idle, between actions, or already
 * reciprocating this exact social interaction. Work, rest and unrelated
 * social commitments make the resident temporarily unavailable.
 */
export function isAvailableForSocialInteraction(
  inhabitant: Inhabitant,
  tick: number,
  ticksPerDay: number,
  initiatorId: string
): boolean {
  if (inhabitant.id === initiatorId) return false;

  const active = inhabitant.activeAction;
  const reciprocating =
    active?.kind === "socialize" &&
    active.target?.inhabitantId === initiatorId;
  const completesThisTick = active !== null &&
    active.startedAtTick + active.durationTicks <= tick;

  if (active !== null && active.kind !== "idle" &&
      !reciprocating && !completesThisTick) {
    return false;
  }
  if (reciprocating) return true;

  const dayTick = tick % ticksPerDay;
  const restStart = inhabitant.schedule.restStartTick;
  const restEnd = (restStart + inhabitant.schedule.restDurationTicks) % ticksPerDay;
  const inRestWindow = inhabitant.schedule.restDurationTicks >= ticksPerDay ||
    (restStart < restEnd
      ? dayTick >= restStart && dayTick < restEnd
      : dayTick >= restStart || dayTick < restEnd);

  return !inRestWindow && inhabitant.needs.energy > 20;
}
