window.LEVELS = {
  "grid": { "cols": 48, "rows": 26, "tileSize": 20 },
  "generator": {
    "algorithm": "rooms-and-corridors",
    "notes": "Use the run seed, depth and attempt index to place non-overlapping rectangular rooms with wall space between them. Join each room center to the previous one with a one-tile-wide orthogonal L-shaped corridor, then add one or two seeded loop links. The chain reaches every room in four-directional steps. Start at the first room center and choose the farthest room by four-directional path length for the stairs or core arena. Protect the core alcove from corridor cuts. After placement, flood-fill in four directions from the start with walls blocked and creatures ignored. Require every room, the exit, every item and every Oil Flask to be reachable. If any check fails, regenerate with the next seeded attempt."
  },
  "fairness": {
    "minSpawnDistanceFromPlayer": 6,
    "guaranteedPerFloor": [
      { "floor": 1, "item": "Mend Wounds", "count": 1 },
      { "floor": 2, "item": "Frost Ward", "count": 1 },
      { "floor": 2, "item": "Longsword", "count": 1 },
      { "floor": 3, "item": "Mending Light", "count": 1 },
      { "floor": 3, "item": "Warhammer", "count": 1 }
    ],
    "maxEnemiesInStartRoom": 0
  },
  "enemyCosts": {
    "Grave Rat": 1,
    "Warded Wisp": 2,
    "Mana Leech": 2,
    "Gargoyle Sentry": 3,
    "Heart Warden": 6
  },
  "floors": [
    {
      "depth": 1,
      "name": "Flooded Cellars",
      "teaches": "Let a Grave Rat step adjacent and take the first strike with bump melee.",
      "rooms": { "min": 5, "max": 6, "minSize": 4, "maxSize": 9 },
      "enemyBudget": 4,
      "enemyTable": [
        { "type": "Grave Rat", "weight": 1 }
      ],
      "itemCount": { "min": 2, "max": 3 },
      "itemTable": [
        { "type": "Mend Wounds", "weight": 4 },
        { "type": "Mana Surge", "weight": 3 },
        { "type": "Haste", "weight": 2 },
        { "type": "Confusion", "weight": 2 },
        { "type": "Clairvoyance", "weight": 2 },
        { "type": "Stoneskin", "weight": 2 },
        { "type": "Thunderclap", "weight": 2 }
      ],
      "resourcePickups": 1,
      "hazardTable": [{ "type": "Rune Trap", "count": 0 }],
      "lootTable": [],
      "special": "none",
      "exit": "stairs"
    },
    {
      "depth": 2,
      "name": "Ossuary",
      "teaches": "Break a Warded Wisp's ward with Ember Bolt before finishing it in melee.",
      "rooms": { "min": 6, "max": 7, "minSize": 4, "maxSize": 9 },
      "enemyBudget": 6,
      "enemyTable": [
        { "type": "Grave Rat", "weight": 3 },
        { "type": "Warded Wisp", "weight": 2 }
      ],
      "itemCount": { "min": 3, "max": 3 },
      "itemTable": [
        { "type": "Mend Wounds", "weight": 4 },
        { "type": "Mana Surge", "weight": 4 },
        { "type": "Haste", "weight": 2 },
        { "type": "Confusion", "weight": 2 },
        { "type": "Clairvoyance", "weight": 2 },
        { "type": "Stoneskin", "weight": 2 },
        { "type": "Thunderclap", "weight": 2 }
      ],
      "resourcePickups": 2,
      "hazardTable": [{ "type": "Rune Trap", "count": 0 }],
      "lootTable": [],
      "special": "none",
      "exit": "stairs"
    },
    {
      "depth": 3,
      "name": "Sunken Chapel",
      "teaches": "Spend mana before a Mana Leech can drain it, and earn it back with landed melee hits.",
      "rooms": { "min": 6, "max": 8, "minSize": 4, "maxSize": 9 },
      "enemyBudget": 9,
      "enemyTable": [
        { "type": "Grave Rat", "weight": 2 },
        { "type": "Warded Wisp", "weight": 2 },
        { "type": "Mana Leech", "weight": 3 }
      ],
      "itemCount": { "min": 3, "max": 3 },
      "itemTable": [
        { "type": "Mend Wounds", "weight": 4 },
        { "type": "Mana Surge", "weight": 4 },
        { "type": "Haste", "weight": 2 },
        { "type": "Confusion", "weight": 2 },
        { "type": "Clairvoyance", "weight": 2 },
        { "type": "Stoneskin", "weight": 2 },
        { "type": "Thunderclap", "weight": 2 }
      ],
      "resourcePickups": 2,
      "hazardTable": [{ "type": "Rune Trap", "count": 2 }],
      "lootTable": [],
      "special": "none",
      "exit": "stairs"
    },
    {
      "depth": 4,
      "name": "Ember Forge",
      "teaches": "Read a Gargoyle Sentry's locked lane and approach diagonally or step around it.",
      "rooms": { "min": 7, "max": 8, "minSize": 4, "maxSize": 9 },
      "enemyBudget": 12,
      "enemyTable": [
        { "type": "Grave Rat", "weight": 1 },
        { "type": "Warded Wisp", "weight": 2 },
        { "type": "Mana Leech", "weight": 2 },
        { "type": "Gargoyle Sentry", "weight": 2 }
      ],
      "itemCount": { "min": 3, "max": 4 },
      "itemTable": [
        { "type": "Mend Wounds", "weight": 4 },
        { "type": "Mana Surge", "weight": 3 },
        { "type": "Haste", "weight": 2 },
        { "type": "Confusion", "weight": 2 },
        { "type": "Clairvoyance", "weight": 2 },
        { "type": "Stoneskin", "weight": 2 },
        { "type": "Thunderclap", "weight": 2 },
        { "type": "Rust", "weight": 2 }
      ],
      "resourcePickups": 2,
      "hazardTable": [{ "type": "Rune Trap", "count": 4 }],
      "lootTable": [],
      "special": "none",
      "exit": "stairs"
    },
    {
      "depth": 5,
      "name": "Heart Sanctum",
      "teaches": "Read the Heart Warden's slam and choose between defeating it and using Shadow Step to reach the altar.",
      "rooms": { "min": 6, "max": 7, "minSize": 4, "maxSize": 9 },
      "enemyBudget": 14,
      "enemyTable": [
        { "type": "Warded Wisp", "weight": 2 },
        { "type": "Mana Leech", "weight": 2 },
        { "type": "Gargoyle Sentry", "weight": 1 }
      ],
      "itemCount": { "min": 2, "max": 3 },
      "itemTable": [
        { "type": "Mend Wounds", "weight": 4 },
        { "type": "Mana Surge", "weight": 4 },
        { "type": "Haste", "weight": 2 },
        { "type": "Confusion", "weight": 2 },
        { "type": "Clairvoyance", "weight": 2 },
        { "type": "Stoneskin", "weight": 3 },
        { "type": "Thunderclap", "weight": 2 },
        { "type": "Rust", "weight": 2 }
      ],
      "resourcePickups": 1,
      "hazardTable": [{ "type": "Rune Trap", "count": 3 }],
      "lootTable": [],
      "special": "core room with boss. The Heart Warden occupies the sole threshold of a 3x3 alcove. The Heartflame altar is centered on the far side, three tiles straight past the threshold. The core room extends at least four tiles straight out from the threshold, preserving a visible Shadow Step landing inside the alcove. Reserve 6 budget points for the Warden.",
      "exit": "core"
    }
  ]
};
