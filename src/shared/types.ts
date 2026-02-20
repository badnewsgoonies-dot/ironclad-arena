export type UnitClass = 'Warrior' | 'Archer' | 'Mage' | 'Healer' | 'Assassin' | 'Paladin' | 'Berserker' | 'Summoner' | 'Frost_Mage' | 'Duelist' | 'Shieldbearer' | 'Ranger';
export type StatusName = 'Burn' | 'Freeze' | 'Shield' | 'Poison' | 'Haste' | 'Taunt' | 'Regen';
export type TargetMode = 'nearest' | 'weakest' | 'strongest' | 'random' | 'healer_first';
export type Team = 'player' | 'enemy';
export type Phase = 'draft' | 'placement' | 'battle' | 'upgrade' | 'victory' | 'defeat';
export type AbilityTarget = 'enemy' | 'ally' | 'self' | 'aoe_enemy' | 'aoe_ally';

export interface UnitStats {
  hp: number; maxHp: number; atk: number; def: number; spd: number; range: number; critChance: number; critMultiplier: number;
}

export interface UnitAbility {
  name: string; cooldown: number; currentCooldown: number; damage: number; healAmount: number; aoeRadius: number; targetType: AbilityTarget; statusApplied?: StatusName; statusDuration?: number; description: string;
}

export interface UnitDef {
  unitClass: UnitClass; name: string; baseStats: UnitStats; ability: UnitAbility; tier: 1 | 2 | 3; color: number; description: string;
}

export interface UnitInstance {
  id: string; def: UnitDef; stats: UnitStats; gridX: number; gridY: number; team: Team; isAlive: boolean; statuses: StatusInstance[]; level: number; xp: number;
}

export interface StatusInstance {
  name: StatusName; turnsRemaining: number; magnitude: number;
}

export interface CombatAction {
  actorId: string; type: 'attack' | 'ability' | 'move' | 'wait'; targetId?: string; targetX?: number; targetY?: number; abilityName?: string;
}

export interface CombatResult {
  action: CombatAction; damage: number; healed: number; isCrit: boolean; isHit: boolean; killed: boolean; statusApplied?: StatusName;
}

export interface TurnResult {
  turnNumber: number; actions: CombatResult[]; unitsKilled: string[];
}

export interface BattleResult {
  winner: Team; turns: TurnResult[]; totalTurns: number; survivingUnits: string[];
}

export interface RoundState {
  roundNumber: number; phase: Phase; playerGold: number; playerTeam: UnitInstance[]; enemyTeam: UnitInstance[]; draftPool: UnitDef[]; maxRounds: number;
}

export interface GameConfig {
  gridCols: number; gridRows: number; tileSize: number; maxTeamSize: number; startingGold: number; goldPerRound: number; maxRounds: number; draftPoolSize: number;
}

export interface AIDraftDecision { unitClass: UnitClass; reason: string; }
export interface AIPlacementDecision { unitId: string; gridX: number; gridY: number; reason: string; }
export type UpgradeType = 'stat_boost' | 'ability_enhance' | 'heal_full';
export interface UpgradeDef { id: string; name: string; type: UpgradeType; cost: number; statBoosts?: Partial<UnitStats>; description: string; }
export interface UpgradeChoice { upgrade: UpgradeDef; targetUnitId: string; }
