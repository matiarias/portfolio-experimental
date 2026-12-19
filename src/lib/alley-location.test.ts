import { describe, expect, it } from "vitest";
import { dictionaries } from "@/content/portfolio";
import { panelFromLocation as resolvePanel, projectHash, stopFromHash } from "./alley-location";

describe.each(["en", "es"] as const)("alley fragments (%s)", (locale) => {
  const panelFromLocation = (hash: string) => resolvePanel(hash, dictionaries[locale].experience);
  it("keeps the original chapter hashes as stops, not panels", () => {
    for (const hash of ["#about", "#experience", "#contact"]) {
      expect(stopFromHash(hash)).toBe(hash.slice(1));
      expect(panelFromLocation(hash)).toBeNull();
    }
  });

  it("recognizes the chapter detail links and legacy experience anchors", () => {
    expect(panelFromLocation("#about/details")).toBe("#about/details");
    expect(panelFromLocation("#contact/details")).toBe("#contact/details");
    expect(panelFromLocation("#experience/details")).toBe("#experience/details");
    expect(stopFromHash("#experience/details")).toBe("experience");
    expect(stopFromHash("#about/details")).toBe("about");
    expect(stopFromHash("#contact/details")).toBe("contact");
    expect(panelFromLocation(projectHash("0-2"))).toBe("#experience/0-2");
    expect(panelFromLocation(projectHash("1-2"))).toBe("#experience/1-2");
  });

  it("lands on Experience without a dialog for an unknown project", () => {
    for (const hash of [
      "#experience/",
      "#experience/0-9",
      "#experience/00-1",
      "#experience/1-3",
      "#experience/0-2/extra",
    ]) {
      expect(stopFromHash(hash)).toBe("experience");
      expect(panelFromLocation(hash)).toBeNull();
    }
  });
});
