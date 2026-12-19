import { createRef } from "react";
import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import Cat from "./cat";
import { animateCat } from "./animate-cat";

it("keeps the SVG pivots and facing axis while walking, reversing and resting", () => {
  const ref = createRef<HTMLDivElement>();
  render(<Cat rootRef={ref} petLabel="Pet Paris" petFeedback="Meow" onPet={vi.fn()} />);
  const root = ref.current!;
  const rig = animateCat(root, vi.fn());
  const part = (name: string) => root.querySelector(`[data-cat-part="${name}"]`);
  const advance = (frames: number, speed: number) => {
    for (let frame = 0; frame < frames; frame++) rig.advance(1 / 60, speed / 60);
  };

  try {
    advance(30, 0.5);
    expect(root).toHaveAttribute("data-cat-state", "walk");
    expect(part("front-near")).toHaveAttribute("transform", expect.stringMatching(/^rotate\(\S+ 87 67\)$/));
    expect(part("tail-tip")).toHaveAttribute("transform", expect.stringMatching(/^rotate\(\S+ 15 48\)$/));
    advance(60, -2);
    expect(root).toHaveAttribute("data-cat-state", "run");
    expect(part("facing")).toHaveAttribute("transform", "matrix(-1 0 0 1 128 0)");
    advance(90, 0);
    expect(root).toHaveAttribute("data-cat-state", "idle");
    expect(part("front-near")).toHaveAttribute("transform", "rotate(0 87 67)");
    rig.pet();
    advance(60, 0);
    expect(root).toHaveAttribute("data-cat-state", "pet");
    expect(part("head")).toHaveAttribute("transform", "rotate(-12 87 57)");
    expect(part("closed-eyes")).toHaveStyle({ opacity: "1" });
  } finally {
    rig.destroy();
  }
});
