"use client";

import { useEffect, useId, useState } from "react";
import { Pause, Play } from "lucide-react";
import { resolveExerciseSprite } from "@/lib/workout/exercise-sprites";
import { cn } from "@/lib/utils";

type Props = {
  name: string;
  sourceId?: string | null;
  primaryMuscle?: string | null;
  secondaryMuscles?: string[] | null;
  equipment?: string | null;
  movementType?: string | null;
  imageUrl?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  /** When true (or when size === "xl"), animates the 2-pose BurnFit sprite loop (Start ↔ Peak Contraction). */
  animated?: boolean;
  /** Show compact playback controls (Play/Pause, speed, pose toggle) in animated hero mode. */
  showControls?: boolean;
  className?: string;
};

export type MuscleGroup =
  | "chest"
  | "lats"
  | "traps"
  | "shoulders"
  | "biceps"
  | "triceps"
  | "forearms"
  | "abs"
  | "obliques"
  | "quads"
  | "hamstrings"
  | "glutes"
  | "calves"
  | "cardio"
  | "full-body";

export type StudioArchetype =
  | "bench-press"
  | "incline-press"
  | "squat"
  | "deadlift"
  | "overhead-press"
  | "pull-up"
  | "row"
  | "bicep-curl"
  | "tricep-extension"
  | "lateral-raise"
  | "lunge"
  | "hip-thrust"
  | "plank"
  | "cardio"
  | "general";

/**
 * Normalizes any muscle name string to our standard MuscleGroup taxonomy
 */
export function normalizeMuscle(m?: string | null): MuscleGroup {
  const s = (m ?? "").toLowerCase();
  if (s.includes("chest") || s.includes("pec")) return "chest";
  if (s.includes("lat") || s.includes("mid back") || s.includes("back")) return "lats";
  if (s.includes("trap")) return "traps";
  if (s.includes("shoulder") || s.includes("delt")) return "shoulders";
  if (s.includes("bicep")) return "biceps";
  if (s.includes("tricep")) return "triceps";
  if (s.includes("forearm")) return "forearms";
  if (s.includes("oblique")) return "obliques";
  if (s.includes("ab") || s.includes("core")) return "abs";
  if (s.includes("quad")) return "quads";
  if (s.includes("hamstring")) return "hamstrings";
  if (s.includes("glute")) return "glutes";
  if (s.includes("calv")) return "calves";
  if (s.includes("cardio") || s.includes("heart")) return "cardio";
  return "full-body";
}

/**
 * Infers muscle groups from exercise name and primary/secondary muscles
 */
export function resolveExerciseMuscles(
  name: string,
  primaryMuscle?: string | null,
  secondaryMuscles?: string[] | null
): { primary: MuscleGroup; secondary: MuscleGroup[] } {
  const n = name.toLowerCase();
  let prim = normalizeMuscle(primaryMuscle);

  if (prim === "full-body") {
    if (n.includes("bench") || n.includes("push-up") || n.includes("fly") || n.includes("pec")) prim = "chest";
    else if (n.includes("squat") || n.includes("leg press") || n.includes("leg extension") || n.includes("lunge")) prim = "quads";
    else if (n.includes("deadlift") || n.includes("rdl") || n.includes("leg curl")) prim = "hamstrings";
    else if (n.includes("pull-up") || n.includes("pulldown") || n.includes("row")) prim = "lats";
    else if ((n.includes("overhead") && !n.includes("tricep")) || n.includes("shoulder press") || n.includes("lateral raise")) prim = "shoulders";
    else if (n.includes("curl")) prim = "biceps";
    else if (n.includes("tricep") || n.includes("dip") || n.includes("skull") || n.includes("kickback") || n.includes("french press")) prim = "triceps";
    else if (
      n.includes("plank") ||
      n.includes("crunch") ||
      n.includes("twist") ||
      n.includes("abs") ||
      n.includes("rollout") ||
      n.includes("dragon") ||
      n.includes("woodchopper") ||
      n.includes("pallof") ||
      n.includes("toes to bar")
    ) {
      prim = "abs";
    } else if (n.includes("calf")) prim = "calves";
    else if (n.includes("hip thrust") || n.includes("glute")) prim = "glutes";
    else if (/\b(run|running)\b/.test(n) || n.includes("jump rope") || n.includes("burpee") || n.includes("cardio")) prim = "cardio";
  }

  const sec = (secondaryMuscles ?? []).map(normalizeMuscle).filter((m) => m !== prim && m !== "full-body");

  if (prim === "chest" && !sec.includes("triceps")) sec.push("triceps");
  if (prim === "chest" && !sec.includes("shoulders")) sec.push("shoulders");
  if (prim === "quads" && !sec.includes("glutes")) sec.push("glutes");
  if (prim === "lats" && !sec.includes("biceps")) sec.push("biceps");
  if (prim === "hamstrings" && !sec.includes("glutes")) sec.push("glutes");

  return { primary: prim, secondary: sec };
}

/**
 * Resolves movement archetype from exercise metadata (kept for taxonomy & tests)
 */
export function resolveStudioArchetype(
  name: string,
  primaryMuscle?: string | null,
  equipment?: string | null,
  movementType?: string | null
): StudioArchetype {
  const n = name.toLowerCase();
  const m = (primaryMuscle ?? "").toLowerCase();
  const mov = (movementType ?? "").toLowerCase();
  void equipment;

  if (
    /\b(run|running)\b/.test(n) ||
    n.includes("treadmill") ||
    n.includes("jump rope") ||
    (n.includes("rope") && !n.includes("crunch") && !n.includes("pushdown") && !n.includes("curl") && !n.includes("extension")) ||
    n.includes("rowing") ||
    n.includes("burpee") ||
    n.includes("cardio") ||
    mov === "cardio" ||
    m === "cardio"
  ) {
    return "cardio";
  }
  if (n.includes("incline") && (n.includes("bench") || n.includes("press") || m.includes("chest"))) {
    return "incline-press";
  }
  if (
    n.includes("bench") ||
    n.includes("push-up") ||
    n.includes("pushup") ||
    n.includes("chest press") ||
    n.includes("floor press") ||
    (m.includes("chest") && mov === "push")
  ) {
    return "bench-press";
  }
  if (n.includes("squat") || n.includes("leg press") || n.includes("hack") || (m.includes("quad") && mov === "squat")) {
    return "squat";
  }
  if (
    n.includes("deadlift") ||
    n.includes("rdl") ||
    n.includes("rack pull") ||
    n.includes("good morning") ||
    (m.includes("hamstring") && mov === "hinge")
  ) {
    return "deadlift";
  }
  if (n.includes("thrust") || n.includes("glute bridge") || (m.includes("glute") && mov === "hinge")) {
    return "hip-thrust";
  }
  if (n.includes("lunge") || n.includes("split squat") || n.includes("step up")) {
    return "lunge";
  }
  if (
    (n.includes("overhead") && !n.includes("tricep") && !m.includes("tricep")) ||
    n.includes("shoulder press") ||
    n.includes("military") ||
    n.includes("arnold") ||
    n.includes("pike push")
  ) {
    return "overhead-press";
  }
  if (n.includes("lateral raise") || n.includes("front raise") || n.includes("face pull") || n.includes("rear delt")) {
    return "lateral-raise";
  }
  if (
    n.includes("pull-up") ||
    n.includes("chin-up") ||
    n.includes("pulldown") ||
    n.includes("pull up") ||
    n.includes("chin up")
  ) {
    return "pull-up";
  }
  if (n.includes("row") || (m.includes("lat") && mov === "pull") || (m.includes("back") && mov === "pull")) {
    return "row";
  }
  if (n.includes("curl") || m.includes("bicep")) {
    return "bicep-curl";
  }
  if (
    n.includes("tricep") ||
    n.includes("skull") ||
    n.includes("dip") ||
    n.includes("pushdown") ||
    n.includes("kickback") ||
    n.includes("french press") ||
    m.includes("tricep")
  ) {
    return "tricep-extension";
  }
  if (
    n.includes("plank") ||
    n.includes("hollow") ||
    n.includes("hold") ||
    n.includes("crunch") ||
    n.includes("sit-up") ||
    n.includes("rollout") ||
    n.includes("dragon") ||
    n.includes("woodchopper") ||
    n.includes("pallof") ||
    n.includes("toes to bar") ||
    mov === "core" ||
    m === "abs" ||
    m === "obliques"
  ) {
    return "plank";
  }
  return "general";
}

const BASE_INTERVAL_MS = 950;
const SPEEDS = [0.5, 1, 1.5] as const;

/**
 * Unified BurnFit-Style Exercise Visual & 2-Pose Animated Player
 * - Thumbnails (`sm`, `md`, `lg`): crisp pure-white `#FFFFFF` square card showing Frame 1
 *   of the monochrome écorché + blue-muscle-highlight sprite sheet.
 * - Hero / Modal (`xl` or `animated`): clean BurnFit white stage looping rhythmically between
 *   Pose 1 (Start) and Pose 2 (Peak Contraction), with minimal playback controls and blue muscle legend.
 * - Graceful BurnFit-blue anatomical SVG fallback for custom exercises without a sprite asset.
 */
export function ExerciseVisual({
  name,
  sourceId,
  primaryMuscle,
  secondaryMuscles,
  imageUrl,
  size = "md",
  animated,
  showControls = true,
  className,
}: Props) {
  const media = resolveExerciseSprite(name, sourceId, imageUrl);
  const [imgFailed, setImgFailed] = useState(false);
  const [frame, setFrame] = useState<0 | 1>(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const uid = useId().replace(/:/g, "-");

  const isLarge = size === "xl";
  const shouldAnimate = (animated ?? isLarge) && Boolean(media?.isSpriteSheet) && !imgFailed;
  const { primary, secondary } = resolveExerciseMuscles(name, primaryMuscle, secondaryMuscles);

  // Reset image failure state when exercise changes
  useEffect(() => {
    setImgFailed(false);
    setFrame(0);
  }, [media?.url]);

  // Rhythmic BurnFit 2-pose loop (Start <-> Peak Contraction)
  useEffect(() => {
    if (!shouldAnimate || !isPlaying) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const intervalMs = Math.round(BASE_INTERVAL_MS / speed);
    const id = window.setInterval(() => {
      setFrame((prev) => (prev === 0 ? 1 : 0));
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [shouldAnimate, isPlaying, speed]);

  const sizeClasses: Record<NonNullable<Props["size"]>, string> = {
    sm: "size-11 rounded-lg",
    md: "size-14 rounded-xl",
    lg: "size-24 rounded-2xl",
    xl: "w-full rounded-2xl",
  };

  // ── 1. Compact Thumbnail Mode (Exercise Library rows, Active Workout cards) ──
  if (!isLarge) {
    return (
      <div
        className={cn(
          "relative aspect-square overflow-hidden shrink-0 border border-border/70 bg-white flex items-center justify-center select-none shadow-xs",
          sizeClasses[size],
          className
        )}
        aria-label={`${name} illustration`}
      >
        {media && !imgFailed ? (
          media.isSpriteSheet ? (
            // Exact 2:1 sprite sheet clipped to Left 1:1 square (Frame 1)
            <div className="size-full overflow-hidden p-0.5 bg-white">
              <div className="relative size-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={media.url}
                  alt={name}
                  loading="lazy"
                  decoding="async"
                  onError={() => setImgFailed(true)}
                  className="block h-full w-[200%] max-w-none select-none"
                  style={{ transform: shouldAnimate && frame === 1 ? "translateX(-50%)" : "translateX(0%)" }}
                />
              </div>
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={media.url}
              alt={name}
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
              className="size-full object-contain bg-white"
            />
          )
        ) : (
          <BurnFitFallbackAnatomy
            uid={uid}
            primary={primary}
            secondary={secondary}
            compact
          />
        )}
      </div>
    );
  }

  // ── 2. Hero / Animated Stage Mode (Detail Page & Exercise Modal) ──
  const primaryLabel = primaryMuscle || primary;
  const secondaryLabels =
    secondaryMuscles && secondaryMuscles.length > 0
      ? secondaryMuscles
      : secondary;

  return (
    <div
      className={cn(
        "relative flex flex-col overflow-hidden border border-border/80 bg-white text-slate-900 shadow-sm select-none",
        sizeClasses.xl,
        className
      )}
      aria-label={`${name} anatomical animation`}
    >
      {/* Pure White BurnFit Stage */}
      <div className="relative flex w-full items-center justify-center bg-white px-4 pt-4 pb-3 min-h-[250px] sm:min-h-[300px]">
        {media && !imgFailed ? (
          media.isSpriteSheet ? (
            <div className="relative aspect-square w-full max-w-[260px] sm:max-w-[300px] overflow-hidden bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={media.url}
                alt={`${name} — ${frame === 0 ? "Posisi Awal" : "Puncak Kontraksi"}`}
                decoding="async"
                onError={() => setImgFailed(true)}
                className="block h-full w-[200%] max-w-none select-none"
                style={{ transform: frame === 1 ? "translateX(-50%)" : "translateX(0%)" }}
              />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={media.url}
              alt={name}
              decoding="async"
              onError={() => setImgFailed(true)}
              className="max-h-[280px] w-auto object-contain bg-white"
            />
          )
        ) : (
          <div className="flex items-center justify-center gap-8 py-4">
            <BurnFitFallbackAnatomy uid={`${uid}-f`} primary={primary} secondary={secondary} side="front" />
            <div className="h-36 w-px bg-slate-200" />
            <BurnFitFallbackAnatomy uid={`${uid}-b`} primary={primary} secondary={secondary} side="back" />
          </div>
        )}
      </div>

      {/* Subtle BurnFit-style Bottom Legend & Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/90 px-3.5 py-2.5 text-xs text-slate-600">
        {/* Muscle Highlight Legend (Cobalt Blue Primary + Sky Blue Secondary) */}
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#1E73E8] ring-2 ring-[#1E73E8]/20" />
            <span className="font-semibold capitalize text-slate-900">{primaryLabel}</span>
            <span className="text-[11px] text-slate-500">(Utama)</span>
          </span>
          {secondaryLabels.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-[#85BBF8] ring-2 ring-[#85BBF8]/25" />
              <span className="capitalize text-slate-700">
                {secondaryLabels.slice(0, 3).join(", ")}
              </span>
            </span>
          )}
        </div>

        {/* Minimal Playback & Pose Controls */}
        {showControls && media?.isSpriteSheet && !imgFailed && (
          <div className="flex items-center gap-1.5">
            {/* Pose Indicator Toggle */}
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setFrame(0);
                }}
                className={cn(
                  "rounded-md px-2 py-0.5 transition cursor-pointer",
                  frame === 0 ? "bg-[#1E73E8] text-white" : "text-slate-500 hover:text-slate-900"
                )}
              >
                Awal
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setFrame(1);
                }}
                className={cn(
                  "rounded-md px-2 py-0.5 transition cursor-pointer",
                  frame === 1 ? "bg-[#1E73E8] text-white" : "text-slate-500 hover:text-slate-900"
                )}
              >
                Kontraksi
              </button>
            </div>

            {/* Play / Pause */}
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? "Jeda animasi" : "Putar animasi"}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition cursor-pointer"
            >
              {isPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5 fill-current" />}
            </button>

            {/* Speed Selector */}
            <div className="hidden sm:inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-[10px] font-semibold">
              {SPEEDS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSpeed(spd)}
                  className={cn(
                    "rounded px-1.5 py-0.5 transition cursor-pointer",
                    speed === spd ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-900"
                  )}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Clean BurnFit-palette fallback anatomical silhouette (cobalt blue primary, sky blue secondary,
 * neutral monochrome body on white background) for user-created custom exercises without a sprite.
 */
function BurnFitFallbackAnatomy({
  uid,
  primary,
  secondary,
  compact = false,
  side,
}: {
  uid: string;
  primary: MuscleGroup;
  secondary: MuscleGroup[];
  compact?: boolean;
  side?: "front" | "back";
}) {
  const isBack = side ? side === "back" : ["lats", "traps", "triceps", "hamstrings", "glutes"].includes(primary);
  const cobaltId = `bf-cobalt-${uid}`;
  const skyId = `bf-sky-${uid}`;
  const grayId = `bf-gray-${uid}`;

  const getStyle = (m: MuscleGroup) => {
    if (primary === m || primary === "full-body" || (primary === "cardio" && (m === "quads" || m === "lats"))) {
      return { fill: `url(#${cobaltId})`, stroke: "#124DA8", strokeWidth: 0.6 };
    }
    if (secondary.includes(m)) {
      return { fill: `url(#${skyId})`, stroke: "#5B9CE6", strokeWidth: 0.5 };
    }
    return { fill: `url(#${grayId})`, stroke: "#9CA3AF", strokeWidth: 0.5 };
  };

  const neutral = { fill: `url(#${grayId})`, stroke: "#9CA3AF", strokeWidth: 0.5 };
  const shorts = { fill: "#232529", stroke: "#111315", strokeWidth: 0.5 };

  return (
    <svg
      viewBox="0 0 80 160"
      className={cn(compact ? "size-full p-1" : "h-44 w-24")}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={cobaltId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3B8BF5" />
          <stop offset="55%" stopColor="#1E73E8" />
          <stop offset="100%" stopColor="#124DA8" />
        </linearGradient>
        <linearGradient id={skyId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#A5D0FC" />
          <stop offset="100%" stopColor="#72B0F5" />
        </linearGradient>
        <linearGradient id={grayId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E5E7EB" />
          <stop offset="100%" stopColor="#B8BCC2" />
        </linearGradient>
      </defs>

      {/* Head & Neck */}
      <circle cx="40" cy="16" r="8" {...neutral} />
      <path d="M 36 24 L 36 30 L 44 30 L 44 24 Z" {...neutral} />

      {!isBack ? (
        <>
          <path d="M 33 28 Q 40 29 47 28 L 50 33 L 30 33 Z" {...getStyle("traps")} />
          <path d="M 28 32 Q 18 36 18 46 Q 25 46 28 37 Z" {...getStyle("shoulders")} />
          <path d="M 52 32 Q 62 36 62 46 Q 55 46 52 37 Z" {...getStyle("shoulders")} />
          <path d="M 30 35 Q 39 34 39 49 Q 30 49 28 41 Z" {...getStyle("chest")} />
          <path d="M 50 35 Q 41 34 41 49 Q 50 49 52 41 Z" {...getStyle("chest")} />
          <path d="M 19 46 Q 16 56 20 65 Q 24 61 24 49 Z" {...getStyle("biceps")} />
          <path d="M 61 46 Q 64 56 60 65 Q 56 61 56 49 Z" {...getStyle("biceps")} />
          <path d="M 19 65 L 14 86 L 19 86 L 23 65 Z" {...getStyle("forearms")} />
          <path d="M 61 65 L 66 86 L 61 86 L 57 65 Z" {...getStyle("forearms")} />
          <g {...getStyle("abs")}>
            <rect x="35" y="49" width="4" height="5" rx="1" />
            <rect x="41" y="49" width="4" height="5" rx="1" />
            <rect x="35" y="55" width="4" height="5" rx="1" />
            <rect x="41" y="55" width="4" height="5" rx="1" />
            <rect x="35" y="61" width="4" height="6" rx="1" />
            <rect x="41" y="61" width="4" height="6" rx="1" />
          </g>
          <path d="M 28 49 Q 33 56 33 67 L 29 67 Q 27 58 28 49 Z" {...getStyle("obliques")} />
          <path d="M 52 49 Q 47 56 47 67 L 51 67 Q 53 58 52 49 Z" {...getStyle("obliques")} />
          <path d="M 29 69 L 51 69 L 49 84 L 41 82 L 39 82 L 31 84 Z" {...shorts} />
          <path d="M 31 83 Q 27 98 30 114 L 37 114 Q 40 98 38 83 Z" {...getStyle("quads")} />
          <path d="M 49 83 Q 53 98 50 114 L 43 114 Q 40 98 42 83 Z" {...getStyle("quads")} />
          <path d="M 31 118 Q 28 132 31 146 L 36 146 Q 37 132 36 118 Z" {...getStyle("calves")} />
          <path d="M 49 118 Q 52 132 49 146 L 44 146 Q 43 132 44 118 Z" {...getStyle("calves")} />
          <path d="M 29 146 L 36 146 L 35 152 L 27 152 Z" {...neutral} />
          <path d="M 51 146 L 44 146 L 45 152 L 53 152 Z" {...neutral} />
        </>
      ) : (
        <>
          <path d="M 40 28 L 52 37 L 40 52 L 28 37 Z" {...getStyle("traps")} />
          <path d="M 26 33 Q 18 37 18 47 Q 25 47 28 38 Z" {...getStyle("shoulders")} />
          <path d="M 54 33 Q 62 37 62 47 Q 55 47 52 38 Z" {...getStyle("shoulders")} />
          <path d="M 19 47 Q 17 57 20 65 Q 25 61 25 49 Z" {...getStyle("triceps")} />
          <path d="M 61 47 Q 63 57 60 65 Q 55 61 55 49 Z" {...getStyle("triceps")} />
          <path d="M 19 65 L 15 86 L 20 86 L 23 65 Z" {...getStyle("forearms")} />
          <path d="M 61 65 L 65 86 L 60 86 L 57 65 Z" {...getStyle("forearms")} />
          <path d="M 28 41 Q 38 45 38 64 L 32 66 Q 27 54 28 41 Z" {...getStyle("lats")} />
          <path d="M 52 41 Q 42 45 42 64 L 48 66 Q 53 54 52 41 Z" {...getStyle("lats")} />
          <path d="M 37 59 L 43 59 L 43 71 L 37 71 Z" {...getStyle("lats")} />
          <path d="M 30 71 Q 38 70 40 74 Q 40 87 31 87 Q 28 81 30 71 Z" {...(primary === "glutes" || secondary.includes("glutes") ? getStyle("glutes") : shorts)} />
          <path d="M 50 71 Q 42 70 40 74 Q 40 87 49 87 Q 52 81 50 71 Z" {...(primary === "glutes" || secondary.includes("glutes") ? getStyle("glutes") : shorts)} />
          <path d="M 31 88 Q 27 102 30 114 L 37 114 Q 40 102 38 88 Z" {...getStyle("hamstrings")} />
          <path d="M 49 88 Q 53 102 50 114 L 43 114 Q 40 102 42 88 Z" {...getStyle("hamstrings")} />
          <path d="M 31 118 Q 26 130 30 146 L 36 146 Q 38 130 36 118 Z" {...getStyle("calves")} />
          <path d="M 49 118 Q 54 130 50 146 L 44 146 Q 42 130 44 118 Z" {...getStyle("calves")} />
          <path d="M 28 146 L 35 146 L 34 152 L 27 152 Z" {...neutral} />
          <path d="M 52 146 L 45 146 L 46 152 L 53 152 Z" {...neutral} />
        </>
      )}
    </svg>
  );
}
