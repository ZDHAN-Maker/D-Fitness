import { exerciseNameToBaseSlug, exerciseNameToSlug } from "@/lib/workout/video-tutorials";

/**
 * Complete catalog of all 120 pre-rendered BurnFit-style 2-pose anatomical sprite sheets
 * stored under `public/exercises/<slug>.webp` (1024x512, 2:1 horizontal: Frame 1 Start | Frame 2 Peak).
 */
export const EXERCISE_SPRITE_SLUGS = [
  "bench-press",
  "incline-dumbbell-press",
  "push-up",
  "shoulder-press",
  "lateral-raise",
  "triceps-pushdown",
  "dumbbell-curl",
  "barbell-row",
  "lat-pulldown",
  "seated-cable-row",
  "pull-up",
  "back-squat",
  "goblet-squat",
  "leg-press",
  "romanian-deadlift",
  "deadlift",
  "hip-thrust",
  "walking-lunge",
  "plank",
  "hanging-knee-raise",
  "treadmill-run",
  "rowing-machine",
  "jump-rope",
  "incline-barbell-bench-press",
  "cable-chest-fly",
  "pec-deck-machine",
  "chest-dips",
  "t-bar-row",
  "straight-arm-cable-pulldown",
  "single-arm-dumbbell-row",
  "cable-face-pull",
  "barbell-overhead-press",
  "cable-lateral-raise",
  "reverse-pec-deck",
  "dumbbell-front-raise",
  "leg-extension",
  "lying-leg-curl",
  "seated-calf-raise",
  "hack-squat",
  "bulgarian-split-squat",
  "tricep-rope-pushdown",
  "skull-crusher",
  "preacher-curl",
  "hammer-curl",
  "diamond-push-up",
  "wide-grip-push-up",
  "incline-push-up",
  "dumbbell-floor-press",
  "pike-push-up",
  "chair-dips",
  "air-squats",
  "jump-squats",
  "glute-bridge",
  "single-leg-calf-raise",
  "wall-sit",
  "bicycle-crunches",
  "mountain-climbers",
  "russian-twist",
  "leg-raises",
  "deadbug",
  "side-plank",
  "burpees",
  "jumping-jacks",
  "high-knees",
  "band-pull-apart",
  "banded-lateral-raise",
  "banded-bicep-curl",
  "close-grip-bench-press",
  "overhead-dumbbell-tricep-ext",
  "overhead-cable-tricep-ext",
  "dumbbell-tricep-kickback",
  "cable-tricep-kickback",
  "parallel-bar-dips",
  "overhead-ez-bar-french-press",
  "single-arm-cable-pushdown",
  "barbell-bicep-curl",
  "incline-dumbbell-curl",
  "concentration-curl",
  "cable-bicep-curl",
  "reverse-barbell-curl",
  "wrist-curls",
  "cable-rope-crunch",
  "ab-wheel-rollout",
  "hanging-straight-leg-raise",
  "decline-weighted-situp",
  "dragon-flag",
  "toes-to-bar",
  "cable-woodchopper-high-low",
  "cable-woodchopper-low-high",
  "pallof-press",
  "hollow-body-hold",
  "reverse-crunch",
  "plank-to-pushup",
  "trap-bar-deadlift",
  "sumo-deadlift",
  "dumbbell-romanian-deadlift",
  "single-leg-dumbbell-deadlift",
  "stiff-leg-deadlift",
  "deficit-deadlift",
  "snatch-grip-deadlift",
  "rack-pulls",
  "kettlebell-deadlift",
  "arnold-press",
  "seated-dumbbell-shoulder-press",
  "machine-shoulder-press",
  "upright-row",
  "dumbbell-rear-delt-fly",
  "barbell-shrugs",
  "dumbbell-shrugs",
  "chin-up",
  "close-grip-lat-pulldown",
  "back-extension",
  "front-squat",
  "seated-leg-curl",
  "hip-abduction-machine",
  "hip-adduction-machine",
  "standing-machine-calf-raise",
  "incline-dumbbell-fly",
  "cable-crossover",
  "machine-chest-press",
] as const;

export type ExerciseSpriteSlug = (typeof EXERCISE_SPRITE_SLUGS)[number];

const SPRITE_SET = new Set<string>(EXERCISE_SPRITE_SLUGS);

/**
 * Exact aliases mapping exercise display-name slugs & common variants to sprite filenames.
 */
export const SPRITE_SLUG_ALIASES: Record<string, ExerciseSpriteSlug> = {
  // DB seed display-name slugs that differ from source_id slug
  "skull-crusher-ez-bar": "skull-crusher",
  "chair-bench-dips": "chair-dips",
  "close-grip-barbell-bench-press": "close-grip-bench-press",
  "overhead-dumbbell-triceps-extension": "overhead-dumbbell-tricep-ext",
  "overhead-cable-triceps-extension": "overhead-cable-tricep-ext",
  "single-arm-cable-tricep-pushdown": "single-arm-cable-pushdown",
  "reverse-grip-barbell-curl": "reverse-barbell-curl",
  "decline-weighted-sit-up": "decline-weighted-situp",
  "cable-woodchoppers-high-to-low": "cable-woodchopper-high-low",
  "cable-woodchoppers-low-to-high": "cable-woodchopper-low-high",
  "plank-to-push-up": "plank-to-pushup",
  "trap-bar-hex-bar-deadlift": "trap-bar-deadlift",
  "back-extension-hyperextension": "back-extension",

  // Common alternate names & user-created variations
  "barbell-bench-press": "bench-press",
  "flat-bench-press": "bench-press",
  "incline-bench-press": "incline-barbell-bench-press",
  "pushup": "push-up",
  "push-ups": "push-up",
  "diamond-pushup": "diamond-push-up",
  "wide-grip-pushup": "wide-grip-push-up",
  "incline-pushup": "incline-push-up",
  "pike-pushup": "pike-push-up",
  "overhead-press": "barbell-overhead-press",
  "military-press": "barbell-overhead-press",
  "dumbbell-shoulder-press": "shoulder-press",
  "dumbbell-lateral-raise": "lateral-raise",
  "tricep-pushdown": "triceps-pushdown",
  "cable-tricep-pushdown": "triceps-pushdown",
  "dumbbell-bicep-curl": "dumbbell-curl",
  "bicep-curl": "dumbbell-curl",
  "bent-over-barbell-row": "barbell-row",
  "bent-over-row": "barbell-row",
  "seated-row": "seated-cable-row",
  "middle-row-machine": "seated-cable-row",
  "one-arm-dumbbell-row": "single-arm-dumbbell-row",
  "pullup": "pull-up",
  "pull-ups": "pull-up",
  "chinup": "chin-up",
  "chin-ups": "chin-up",
  "squat": "back-squat",
  "barbell-squat": "back-squat",
  "barbell-back-squat": "back-squat",
  "air-squat": "air-squats",
  "bodyweight-squat": "air-squats",
  "jump-squat": "jump-squats",
  "rdl": "romanian-deadlift",
  "barbell-romanian-deadlift": "romanian-deadlift",
  "conventional-deadlift": "deadlift",
  "barbell-deadlift": "deadlift",
  "rack-pull": "rack-pulls",
  "barbell-hip-thrust": "hip-thrust",
  "lunge": "walking-lunge",
  "lunges": "walking-lunge",
  "dumbbell-lunge": "walking-lunge",
  "standing-calf-raise": "standing-machine-calf-raise",
  "calf-raise": "standing-machine-calf-raise",
  "forearm-plank": "plank",
  "plank-hold": "plank",
  "leg-raise": "leg-raises",
  "lying-leg-raise": "leg-raises",
  "bicycle-crunch": "bicycle-crunches",
  "mountain-climber": "mountain-climbers",
  "burpee": "burpees",
  "jumping-jack": "jumping-jacks",
  "high-knee": "high-knees",
  "treadmill-running": "treadmill-run",
  "running": "treadmill-run",
  "face-pull": "cable-face-pull",
  "chest-fly": "cable-chest-fly",
  "pec-deck": "pec-deck-machine",
  "dips": "parallel-bar-dips",
  "tricep-dips": "parallel-bar-dips",
  "wrist-curl": "wrist-curls",
  "barbell-shrug": "barbell-shrugs",
  "dumbbell-shrug": "dumbbell-shrugs",
  "cable-woodchoppers": "cable-woodchopper-high-low",
  "woodchopper": "cable-woodchopper-high-low",
  "dead-bug": "deadbug",
};

export type ResolvedExerciseMedia = {
  url: string;
  slug: ExerciseSpriteSlug | null;
  isSpriteSheet: boolean;
};

/**
 * Resolves the BurnFit-style 2-pose sprite sheet URL for an exercise.
 * Priority:
 * 1. Explicit custom `imageUrl` from database (rendered as single static image)
 * 2. Exact `sourceId` seed slug (e.g. `seed:bench-press` -> `/exercises/bench-press.webp`)
 * 3. Exact `name` slug, base slug (ignoring parentheses), or curated alias
 * 4. Null if unknown custom exercise (component falls back to clean BurnFit-style blue anatomy vector)
 */
export function resolveExerciseSprite(
  name: string,
  sourceId?: string | null,
  imageUrl?: string | null
): ResolvedExerciseMedia | null {
  if (imageUrl && imageUrl.trim()) {
    return { url: imageUrl.trim(), slug: null, isSpriteSheet: false };
  }

  // 1. Direct seed source_id lookup
  if (sourceId && sourceId.startsWith("seed:")) {
    const rawSlug = sourceId.slice(5).trim().toLowerCase();
    if (SPRITE_SET.has(rawSlug)) {
      return {
        url: `/exercises/${rawSlug}.webp`,
        slug: rawSlug as ExerciseSpriteSlug,
        isSpriteSheet: true,
      };
    }
    const aliased = SPRITE_SLUG_ALIASES[rawSlug];
    if (aliased) {
      return { url: `/exercises/${aliased}.webp`, slug: aliased, isSpriteSheet: true };
    }
  }

  // 2. Display-name slug & base slug lookup
  const slug = exerciseNameToSlug(name);
  const baseSlug = exerciseNameToBaseSlug(name);

  for (const candidate of [slug, baseSlug]) {
    if (!candidate) continue;
    if (SPRITE_SET.has(candidate)) {
      return {
        url: `/exercises/${candidate}.webp`,
        slug: candidate as ExerciseSpriteSlug,
        isSpriteSheet: true,
      };
    }
    const aliased = SPRITE_SLUG_ALIASES[candidate];
    if (aliased) {
      return { url: `/exercises/${aliased}.webp`, slug: aliased, isSpriteSheet: true };
    }
  }

  return null;
}
