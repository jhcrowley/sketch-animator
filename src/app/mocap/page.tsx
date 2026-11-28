import type { Metadata } from "next";
import { ThemeToggle } from "@/components/theme-toggle";
import { MocapView } from "@/mocap/mocap-view";

export const metadata: Metadata = { title: "Mocap · Sketch Animator" };

export default function MocapPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6">
      <header className="flex h-16 items-center justify-between">
        <span className="text-sm font-medium tracking-tight">mocap</span>
        <ThemeToggle />
      </header>
      <main className="flex-1 pb-16">
        <MocapView />
      </main>
    </div>
  );
}
