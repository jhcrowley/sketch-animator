import { SketchLine } from "@/components/sketch-line";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6">
      <header className="flex h-16 items-center justify-between">
        <span className="text-sm font-medium tracking-tight">sketch animator</span>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 flex-col justify-center gap-10 pb-24">
        <div className="space-y-3">
          <h1 className="text-4xl font-semibold tracking-tight">Video in, line drawing out.</h1>
          <SketchLine />
          <p className="max-w-md text-foreground/60">
            Capture the motion in a video and replay it as a 2D hand-drawn character.
          </p>
        </div>

        <ol className="flex flex-wrap items-center gap-3 font-mono text-xs text-foreground/50">
          <li className="rounded-full border border-foreground/10 px-3 py-1">video</li>
          <li aria-hidden>→</li>
          <li className="rounded-full border border-foreground/10 px-3 py-1">mocap</li>
          <li aria-hidden>→</li>
          <li className="rounded-full border border-foreground/15 bg-foreground/5 px-3 py-1 text-foreground/80">
            PoseFrame[]
          </li>
          <li aria-hidden>→</li>
          <li className="rounded-full border border-foreground/10 px-3 py-1">character</li>
        </ol>
      </main>
    </div>
  );
}
