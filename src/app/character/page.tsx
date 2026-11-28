import type { Metadata } from "next";
import Link from "next/link";
import { CharacterStage } from "@/character/character-stage";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = { title: "Character · Sketch Animator" };

export default function CharacterPage() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-6">
      <header className="flex h-16 items-center justify-between">
        <Link href="/" className="text-sm font-medium tracking-tight">
          sketch animator
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 flex-col justify-center gap-6 pb-16">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Character</h1>
          <p className="max-w-lg text-sm text-foreground/60">
            A line-drawn stick figure rigged to PoseFrame keypoints. It plays a built-in walk and wave until you
            import a PoseFrame[] JSON file.
          </p>
        </div>
        <CharacterStage />
      </main>
    </div>
  );
}
