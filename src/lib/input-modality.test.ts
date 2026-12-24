import { describe, expect, it } from "vitest";
import { modalityFor } from "./input-modality";

describe("input modality", () => {
  it("marks pointer and touch input without touching focus", () => {
    expect(modalityFor({ kind: "pointer", pointerType: "touch" })).toBe("pointer");
    expect(modalityFor({ kind: "pointer", pointerType: "mouse" })).toBe("pointer");
    expect(modalityFor({ kind: "touch" })).toBe("pointer");
  });

  it("marks keyboard input and ignores modifier-only presses", () => {
    expect(modalityFor({ kind: "key", key: "Tab" })).toBe("keyboard");
    expect(modalityFor({ kind: "key", key: "Escape" })).toBe("keyboard");
    expect(modalityFor({ kind: "key", key: "Shift" })).toBeNull();
    expect(modalityFor({ kind: "key", key: "Meta" })).toBeNull();
    expect(modalityFor({ kind: "key", key: "Control" })).toBeNull();
  });
});
