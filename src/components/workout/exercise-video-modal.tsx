"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronRight, ExternalLink, Play } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { ExerciseVisual } from "@/components/workout/exercise-visual";
import { resolveExerciseTutorial } from "@/lib/workout/video-tutorials";
import { cn } from "@/lib/utils";

type ExerciseProps = {
  id?: number | string | null;
  source_id?: string | null;
  name: string;
  primary_muscle?: string | null;
  secondary_muscles?: string[] | null;
  equipment?: string | null;
  tracking_mode?: string | null;
  image_url?: string | null;
  video_url?: string | null;
};

type Props = {
  exercise: ExerciseProps;
  trigger?: React.ReactNode;
  className?: string;
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const TRACKING_LABELS: Record<string, string> = {
  weight_reps: "Berat / Reps",
  reps_only: "Reps",
  duration: "Durasi",
  distance_duration: "Jarak / Durasi",
  weight_duration: "Berat / Durasi",
};

export function ExerciseVideoModal({ exercise, trigger, className }: Props) {
  const [open, setOpen] = useState(false);
  const tutorial = resolveExerciseTutorial(exercise.name, exercise.video_url);

  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(exercise.name + " exercise form tutorial")}`;

  return (
    <>
      {trigger ? (
        <span onClick={() => setOpen(true)} className={cn("inline-block cursor-pointer", className)}>
          {trigger}
        </span>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={() => setOpen(true)}
          className={cn("flex items-center gap-2 border-primary/30 text-primary hover:bg-primary/10 select-none", className)}
        >
          <Play className="size-4 fill-primary text-primary" />
          <span>Lihat Animasi &amp; Teknik</span>
        </Button>
      )}

      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title={exercise.name}
        wide
      >
        <div className="flex flex-col gap-4">
          {/* BurnFit-Style Pure White 2-Pose Anatomical Animation Stage */}
          {open && (
            <ExerciseVisual
              name={exercise.name}
              sourceId={exercise.source_id}
              primaryMuscle={exercise.primary_muscle}
              secondaryMuscles={exercise.secondary_muscles}
              equipment={exercise.equipment}
              imageUrl={exercise.image_url}
              size="xl"
              animated
            />
          )}

          {/* BurnFit-Style Clean 2-Column Metadata Card (Peralatan / Jenis) */}
          <div className="grid grid-cols-2 divide-x divide-border rounded-xl border bg-muted/30 py-3 text-center">
            <div className="px-3">
              <p className="text-[11px] font-medium text-muted-foreground">Peralatan</p>
              <p className="mt-0.5 text-sm font-semibold text-foreground">
                {exercise.equipment ? cap(exercise.equipment) : "Bodyweight"}
              </p>
            </div>
            <div className="px-3">
              <p className="text-[11px] font-medium text-muted-foreground">Jenis</p>
              <p className="mt-0.5 text-sm font-semibold text-foreground">
                {exercise.tracking_mode ? (TRACKING_LABELS[exercise.tracking_mode] ?? cap(exercise.tracking_mode)) : "Berat / Reps"}
              </p>
            </div>
          </div>

          {/* Numbered BurnFit-Style Instructions + Form Cues */}
          <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold tracking-tight text-foreground">
                Instruksi
              </h3>
              <a
                href={searchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
              >
                <span>Referensi YouTube</span>
                <ExternalLink className="size-3.5" />
              </a>
            </div>

            {/* 1. Setup & Posisi Awal */}
            <div className="space-y-1.5">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-[#1E73E8]" />
                <span>Setup &amp; Posisi Awal</span>
              </h4>
              <ol className="space-y-1.5 text-xs text-foreground/90 leading-relaxed">
                {tutorial.formCues.setup.map((s, idx) => (
                  <li key={idx} className="flex gap-2.5">
                    <span className="font-mono text-[11px] font-bold text-muted-foreground/70 shrink-0">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* 2. Eksekusi Gerakan */}
            <div className="space-y-1.5 pt-1 border-t border-border/50">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <ChevronRight className="size-3.5 text-[#1E73E8]" />
                <span>Eksekusi &amp; Pernapasan</span>
              </h4>
              <ol className="space-y-1.5 text-xs text-foreground/90 leading-relaxed">
                {tutorial.formCues.execution.map((e, idx) => (
                  <li key={idx} className="flex gap-2.5">
                    <span className="font-mono text-[11px] font-bold text-muted-foreground/70 shrink-0">
                      {String(tutorial.formCues.setup.length + idx + 1).padStart(2, "0")}
                    </span>
                    <span>{e}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* 3. Kesalahan Umum */}
            <div className="space-y-1.5 pt-1 border-t border-border/50">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="size-3.5 text-amber-500" />
                <span>Hindari Kesalahan Ini</span>
              </h4>
              <ul className="space-y-1 pl-5 text-xs text-muted-foreground list-disc leading-relaxed">
                {tutorial.formCues.mistakes.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <Button variant="outline" onClick={() => setOpen(false)} className="px-5">
              Tutup
            </Button>
          </div>
        </div>
      </BottomSheet>
    </>
  );
}
