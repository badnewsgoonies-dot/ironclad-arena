import { BattleResult, CombatResult, TurnResult, UnitInstance, Team } from '../shared/types';
import { calculateDamage } from './DamageCalc';
import { resolveAbility } from './AbilityResolver';
import { isInRange } from './GridLogic';
import { applyStatus, getStatModifiers, isStatusActive, tickStatuses } from './StatusSystem';

interface RoundState {
  unit: UnitInstance;
  speed: number;
}

const cloneUnit = (unit: UnitInstance): UnitInstance => ({
  ...unit,
  stats: { ...unit.stats },
  statuses: unit.statuses.map((status) => ({ ...status })),
  def: {
    ...unit.def,
    ability: { ...unit.def.ability },
  },
});

const isAlive = (unit: UnitInstance): boolean => unit.isAlive && unit.stats.hp > 0;

const teamUnits = (units: UnitInstance[], team: Team): UnitInstance[] =>
  units.filter((unit) => unit.team === team && isAlive(unit));

const withUnit = (units: UnitInstance[], unit: UnitInstance): UnitInstance[] =>
  units.map((entry) => (entry.id === unit.id ? unit : entry));

const getEffectiveSpeed = (unit: UnitInstance): number => getStatModifiers(unit).spd;

const resolveStatusEffects = (unit: UnitInstance, turn: TurnResult): UnitInstance => {
  const ticked = tickStatuses(unit);

  ticked.results.forEach((entry) => {
    turn.actions.push({ ...entry });
  });

  return ticked.unit;
};

const ensureActionOrder = (units: UnitInstance[]): RoundState[] =>
  units
    .filter(isAlive)
    .map((unit) => ({
      unit,
      speed: getEffectiveSpeed(unit),
    }))
    .sort((a, b) => b.speed - a.speed || a.unit.id.localeCompare(b.unit.id));

const pickAbilityTargets = (
  actor: UnitInstance,
  allies: UnitInstance[],
  enemies: UnitInstance[],
): UnitInstance[] => {
  switch (actor.def.ability.targetType) {
    case 'self':
      return [actor];
    case 'ally':
      return allies.filter((ally) => ally.stats.hp < ally.stats.maxHp);
    case 'aoe_ally':
      return allies;
    case 'aoe_enemy':
    case 'enemy':
    default:
      return enemies;
  }
};

const applyCombatResultToTarget = (units: UnitInstance[], actionResult: CombatResult): UnitInstance[] => {
  const nextUnits = [...units];
  const target = nextUnits.find((unit) => unit.id === actionResult.action.targetId);
  if (!target) {
    return nextUnits;
  }

  let updated = { ...target };
  if (actionResult.damage > 0) {
    updated = {
      ...updated,
      stats: {
        ...updated.stats,
        hp: Math.max(0, updated.stats.hp - actionResult.damage),
      },
    };
    updated.isAlive = updated.stats.hp > 0;
  }

  if (actionResult.healed > 0) {
    updated = {
      ...updated,
      stats: {
        ...updated.stats,
        hp: Math.min(updated.stats.maxHp, updated.stats.hp + actionResult.healed),
      },
    };
    updated.isAlive = updated.stats.hp > 0;
  }

  const index = nextUnits.findIndex((unit) => unit.id === updated.id);
  if (index >= 0) {
    nextUnits[index] = updated;
  }

  return nextUnits;
};

const castStatuses = (
  units: UnitInstance[],
  actor: UnitInstance,
  result: CombatResult,
): UnitInstance[] => {
  const nextUnits = [...units];
  if (!result.statusApplied) {
    return nextUnits;
  }

  const idx = nextUnits.findIndex((unit) => unit.id === result.action.targetId);
  if (idx === -1) {
    return nextUnits;
  }

  const magnitude = Math.max(1, Math.floor((actor.def.ability.damage || 1) / 3));
  const duration = actor.def.ability.statusDuration ?? (actor.def.ability.statusApplied === 'Regen' ? 2 : actor.def.ability.statusApplied === 'Freeze' ? 1 : 2);

  nextUnits[idx] = applyStatus(nextUnits[idx], {
    name: result.statusApplied,
    turnsRemaining: duration,
    magnitude,
  });

  return nextUnits;
};

const pickSingleTarget = (actor: UnitInstance, candidates: UnitInstance[]): UnitInstance | null => {
  if (candidates.length === 0) {
    return null;
  }

  const inRange = candidates.filter((candidate) => isInRange(actor, candidate));
  if (inRange.length === 0) {
    return null;
  }

  return inRange.reduce((best, candidate) => (candidate.stats.hp < best.stats.hp ? candidate : best));
};

const applyRoundResult = (
  units: UnitInstance[],
  actor: UnitInstance,
  actionResult: CombatResult,
  turn: TurnResult,
): UnitInstance[] => {
  let nextUnits = applyCombatResultToTarget(units, actionResult);

  if (actionResult.killed && actionResult.action.targetId) {
    turn.unitsKilled.push(actionResult.action.targetId);
  }

  nextUnits = castStatuses(nextUnits, actor, actionResult);
  return nextUnits;
};

const buildStatusWait = (actorId: string): CombatResult => ({
  action: { actorId, type: 'wait' },
  damage: 0,
  healed: 0,
  isCrit: false,
  isHit: true,
  killed: false,
});

export const simulateBattle = (playerTeam: UnitInstance[], enemyTeam: UnitInstance[]): BattleResult => {
  let units = [...playerTeam.map(cloneUnit), ...enemyTeam.map(cloneUnit)];
  const turnLog: TurnResult[] = [];
  const maxTurns = 100;
  let turnNumber = 0;

  while (turnNumber < maxTurns) {
    const playerAlive = units.some((unit) => unit.team === 'player' && isAlive(unit));
    const enemyAlive = units.some((unit) => unit.team === 'enemy' && isAlive(unit));

    if (!playerAlive || !enemyAlive) {
      break;
    }

    const order = ensureActionOrder(units);

    for (const entry of order) {
      if (turnNumber >= maxTurns) {
        break;
      }

      const actorById = units.find((unit) => unit.id === entry.unit.id);
      if (!actorById || !isAlive(actorById)) {
        continue;
      }
      let actor: UnitInstance = actorById;

      const turn: TurnResult = {
        turnNumber: turnNumber + 1,
        actions: [],
        unitsKilled: [],
      };
      const taunted = units.filter((unit) => unit.team !== actor.team && isAlive(unit) && unit.statuses.some((status) => status.name === 'Taunt'));
      const enemies = teamUnits(units, actor.team === 'player' ? 'enemy' : 'player');
      const allies = teamUnits(units, actor.team);

      actor = resolveStatusEffects(actor, turn);
      units = withUnit(units, actor);

      if (!isAlive(actor)) {
        turnLog.push(turn);
        turnNumber += 1;
        continue;
      }

      actor = {
        ...actor,
        def: {
          ...actor.def,
          ability: {
            ...actor.def.ability,
            currentCooldown: Math.max(0, actor.def.ability.currentCooldown - 1),
          },
        },
      };
      units = withUnit(units, actor);

      if (isStatusActive(actor, 'Freeze')) {
        turn.actions.push(buildStatusWait(actor.id));
        actor = {
          ...actor,
          def: {
            ...actor.def,
            ability: {
              ...actor.def.ability,
              currentCooldown: Math.max(0, actor.def.ability.currentCooldown - 1),
            },
          },
        };
        units = withUnit(units, actor);
        turnLog.push(turn);
        turnNumber += 1;
        continue;
      }

      const candidates = taunted.length > 0 ? taunted : enemies;
      const abilityTargets = pickAbilityTargets(actor, allies, candidates);
      const inRangeAbilityTargets = abilityTargets.filter((target) => isInRange(actor, target));

      if (actor.def.ability.currentCooldown === 0 && inRangeAbilityTargets.length > 0) {
        const abilityResults = resolveAbility(actor, inRangeAbilityTargets, actor.def.ability);
        abilityResults.forEach((result) => {
          turn.actions.push({
            ...result,
            action: {
              ...result.action,
              abilityName: actor.def.ability.name,
            },
          });
        });

        let nextUnits = [...units];
        abilityResults.forEach((result) => {
          nextUnits = applyRoundResult(nextUnits, actor, result, turn);
        });

        actor = {
          ...actor,
          def: {
            ...actor.def,
            ability: {
              ...actor.def.ability,
              currentCooldown: actor.def.ability.cooldown,
            },
          },
        };
        units = withUnit(nextUnits, actor);
        turnLog.push(turn);
        turnNumber += 1;
        continue;
      }

      const attackTarget = pickSingleTarget(actor, candidates);
      if (!attackTarget) {
        turn.actions.push(buildStatusWait(actor.id));
        units = withUnit(units, actor);
        turnLog.push(turn);
        turnNumber += 1;
        continue;
      }

      const result = calculateDamage(actor, attackTarget);
      const action = {
        action: {
          actorId: actor.id,
          type: 'attack' as const,
          targetId: attackTarget.id,
        },
        damage: result.isHit ? result.damage : 0,
        healed: 0,
        isCrit: result.isCrit,
        isHit: result.isHit,
        killed: false,
      };
      let nextUnits = applyRoundResult([...units], actor, action, turn);
      if (action.killed) {
        const index = nextUnits.findIndex((unit) => unit.id === attackTarget.id);
        if (index >= 0) {
          nextUnits[index] = {
            ...nextUnits[index],
            isAlive: false,
          };
        }
      }

      units = withUnit(nextUnits, actor);
      turn.actions.push(action);
      turnLog.push(turn);
      turnNumber += 1;
    }
  }

  const playerAlive = units.some((unit) => unit.team === 'player' && isAlive(unit));
  const enemyAlive = units.some((unit) => unit.team === 'enemy' && isAlive(unit));
  let winner: Team;

  if (playerAlive && !enemyAlive) {
    winner = 'player';
  } else if (enemyAlive && !playerAlive) {
    winner = 'enemy';
  } else if (!playerAlive && !enemyAlive) {
    winner = 'enemy';
  } else {
    const playerHp = units.filter((unit) => unit.team === 'player').reduce((sum, unit) => sum + Math.max(0, unit.stats.hp), 0);
    const enemyHp = units.filter((unit) => unit.team === 'enemy').reduce((sum, unit) => sum + Math.max(0, unit.stats.hp), 0);
    winner = playerHp >= enemyHp ? 'player' : 'enemy';
  }

  return {
    winner,
    turns: turnLog,
    totalTurns: turnLog.length,
    survivingUnits: units.filter(isAlive).map((unit) => unit.id),
  };
};
