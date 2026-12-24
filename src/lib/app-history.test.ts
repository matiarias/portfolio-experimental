import { describe, expect, it } from "vitest";
import { historyStateWithNext } from "./app-history";

describe("app history state", () => {
  it("keeps Next router internals and the app custom state", () => {
    const tree = { tree: ["", {}], renderedSearch: "" };
    const state = historyStateWithNext(
      { __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: tree },
      { alleyPanel: "es:panel" },
    );
    expect(state).toEqual({
      alleyPanel: "es:panel",
      __NA: true,
      __PRIVATE_NEXTJS_INTERNALS_TREE: tree,
    });
  });

  it("drops the panel marker when replacing with a canonical stop", () => {
    const state = historyStateWithNext(
      { alleyPanel: "es:panel", __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: { tree: [] } },
      null,
    );
    expect(state).toEqual({ __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: { tree: [] } });
    expect(state).not.toHaveProperty("alleyPanel");
  });

  it("remains compatible when an entry has no Next state yet", () => {
    expect(historyStateWithNext(null, { alleyPanel: "en:panel" })).toEqual({
      alleyPanel: "en:panel",
      __NA: true,
    });
  });
});
