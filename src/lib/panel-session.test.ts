import { describe, expect, it } from "vitest";
import { panelStopHash, reducePanelSession, type PanelEvent, type PanelSession } from "./panel-session";

const entry = "es:panel";
const idle: PanelSession = { status: "idle" };

function run(current: PanelSession, events: PanelEvent[]) {
  let state = current;
  const commands = [];
  for (const event of events) {
    const result = reducePanelSession(state, event);
    state = result.state;
    commands.push(...result.commands);
  }
  return { state, commands };
}

describe("panel session", () => {
  it("opens from a stop by pushing one panel entry", () => {
    const result = reducePanelSession(idle, {
      type: "open",
      hash: "#experience/details",
      locationHash: "#experience",
      dialogOpen: false,
    });
    expect(result.state).toEqual({ status: "open", hash: "#experience/details" });
    expect(result.commands).toEqual([{ type: "push", hash: "#experience/details" }]);
  });

  it("does not push or reopen a panel that is already open", () => {
    const open: PanelSession = { status: "open", hash: "#about/details" };
    const result = reducePanelSession(open, {
      type: "open",
      hash: "#about/details",
      locationHash: "#about/details",
      dialogOpen: true,
    });
    expect(result.state).toBe(open);
    expect(result.commands).toEqual([]);
  });

  it("reopens the dialog when the hash is already on the panel but it is closed", () => {
    const result = reducePanelSession(idle, {
      type: "open",
      hash: "#about/details",
      locationHash: "#about/details",
      dialogOpen: false,
    });
    expect(result.state).toEqual({ status: "open", hash: "#about/details" });
    expect(result.commands).toEqual([{ type: "reopen" }]);
  });

  it("closes a pushed panel with history.back", () => {
    const open: PanelSession = { status: "open", hash: "#experience/details" };
    const result = reducePanelSession(open, {
      type: "dismiss",
      hash: "#experience/details",
      locationHash: "#experience/details",
      historyEntry: entry,
      entry,
    });
    expect(result.state).toEqual({
      status: "closing",
      hash: "#experience/details",
      queued: null,
    });
    expect(result.commands).toEqual([{ type: "back" }]);
  });

  it("canonicalizes a deep-linked panel in place on close", () => {
    const open: PanelSession = { status: "open", hash: "#experience/1-1" };
    const result = reducePanelSession(open, {
      type: "dismiss",
      hash: "#experience/1-1",
      locationHash: "#experience/1-1",
      historyEntry: null,
      entry,
    });
    expect(result.state).toEqual({ status: "idle" });
    expect(result.commands).toEqual([{ type: "replace", hash: "#experience" }]);
  });

  it("queues a reopen while history.back is still pending and flushes it after the location changes", () => {
    const open: PanelSession = { status: "open", hash: "#contact/details" };
    const closed = reducePanelSession(open, {
      type: "dismiss",
      hash: "#contact/details",
      locationHash: "#contact/details",
      historyEntry: entry,
      entry,
    });
    const queued = reducePanelSession(closed.state, {
      type: "open",
      hash: "#contact/details",
      locationHash: "#contact/details",
      dialogOpen: false,
    });
    expect(queued.state).toEqual({
      status: "closing",
      hash: "#contact/details",
      queued: "#contact/details",
    });
    expect(queued.commands).toEqual([]);

    const settled = reducePanelSession(queued.state, {
      type: "location",
      locationHash: "#contact",
    });
    expect(settled.state).toEqual({ status: "open", hash: "#contact/details" });
    expect(settled.commands).toEqual([{ type: "push", hash: "#contact/details" }]);
  });

  it("keeps repeated close and reopen cycles working in sequence", () => {
    let state: PanelSession = idle;
    for (let cycle = 0; cycle < 5; cycle++) {
      const opened = reducePanelSession(state, {
        type: "open",
        hash: "#experience/details",
        locationHash: "#experience",
        dialogOpen: false,
      });
      expect(opened.commands).toEqual([{ type: "push", hash: "#experience/details" }]);

      const closed = reducePanelSession(opened.state, {
        type: "dismiss",
        hash: "#experience/details",
        locationHash: "#experience/details",
        historyEntry: entry,
        entry,
      });
      expect(closed.commands).toEqual([{ type: "back" }]);

      const queued = reducePanelSession(closed.state, {
        type: "open",
        hash: "#experience/details",
        locationHash: "#experience/details",
        dialogOpen: false,
      });

      const back = reducePanelSession(queued.state, {
        type: "location",
        locationHash: "#experience",
      });
      expect(back.state).toEqual({ status: "open", hash: "#experience/details" });
      expect(back.commands).toEqual([{ type: "push", hash: "#experience/details" }]);

      // Close once more to return the simulated URL to the stop before the next cycle.
      state = reducePanelSession(back.state, {
        type: "location",
        locationHash: "#experience",
      }).state;
      expect(state).toEqual({ status: "idle" });
    }
  });

  it("flushes a queued reopen to a different panel after closing finishes", () => {
    const closing: PanelSession = {
      status: "closing",
      hash: "#about/details",
      queued: "#experience/details",
    };
    const result = reducePanelSession(closing, { type: "location", locationHash: "#about" });
    expect(result.state).toEqual({ status: "open", hash: "#experience/details" });
    expect(result.commands).toEqual([{ type: "push", hash: "#experience/details" }]);
  });

  it("tracks Back and Forward through the dialog hash", () => {
    let state: PanelSession = { status: "open", hash: "#about/details" };
    const back = reducePanelSession(state, { type: "location", locationHash: "#about" });
    expect(back).toEqual({ state: idle, commands: [] });

    state = back.state;
    const forward = reducePanelSession(state, { type: "location", locationHash: "#about/details" });
    expect(forward.state).toEqual({ status: "open", hash: "#about/details" });
    expect(forward.commands).toEqual([]);
  });

  it("opens a different panel once the close URL has settled", () => {
    const closing: PanelSession = {
      status: "closing",
      hash: "#about/details",
      queued: null,
    };
    const result = reducePanelSession(closing, {
      type: "open",
      hash: "#experience/details",
      locationHash: "#about",
      dialogOpen: false,
    });
    expect(result.state).toEqual({ status: "open", hash: "#experience/details" });
    expect(result.commands).toEqual([{ type: "push", hash: "#experience/details" }]);
  });

  it("opens a direct deep link from the current location", () => {
    const result = reducePanelSession(idle, {
      type: "location",
      locationHash: "#experience/0-2",
    });
    expect(result.state).toEqual({ status: "open", hash: "#experience/0-2" });
    expect(result.commands).toEqual([]);
  });

  it("canonicalizes with the watchdog when back never completes", () => {
    const closing: PanelSession = {
      status: "closing",
      hash: "#contact/details",
      queued: null,
    };
    const result = reducePanelSession(closing, {
      type: "watchdog",
      locationHash: "#contact/details",
    });
    expect(result.state).toEqual({ status: "idle" });
    expect(result.commands).toEqual([{ type: "replace", hash: "#contact" }]);
  });

  it("recovers a queued reopen with the watchdog", () => {
    const closing: PanelSession = {
      status: "closing",
      hash: "#experience/details",
      queued: "#experience/details",
    };
    const result = reducePanelSession(closing, {
      type: "watchdog",
      locationHash: "#experience/details",
    });
    expect(result.state).toEqual({ status: "open", hash: "#experience/details" });
    expect(result.commands).toEqual([
      { type: "replace", hash: "#experience" },
      { type: "push", hash: "#experience/details" },
    ]);
  });

  it("waits while the dismissed URL is still current", () => {
    const closing: PanelSession = {
      status: "closing",
      hash: "#about/details",
      queued: "#about/details",
    };
    const result = reducePanelSession(closing, {
      type: "location",
      locationHash: "#about/details",
    });
    expect(result.state).toBe(closing);
    expect(result.commands).toEqual([]);
  });

  it("ignores a repeated dismiss while a close is pending and keeps the queued reopen", () => {
    const closing: PanelSession = {
      status: "closing",
      hash: "#about/details",
      queued: "#about/details",
    };
    const result = reducePanelSession(closing, {
      type: "dismiss",
      hash: "#about/details",
      locationHash: "#about/details",
      historyEntry: entry,
      entry,
    });
    expect(result.state).toBe(closing);
    expect(result.commands).toEqual([]);
  });

  it("resolves the canonical stop for every panel hash", () => {
    expect(panelStopHash("#about/details")).toBe("#about");
    expect(panelStopHash("#contact/details")).toBe("#contact");
    expect(panelStopHash("#experience/details")).toBe("#experience");
    expect(panelStopHash("#experience/1-1")).toBe("#experience");
  });

  it("surfaces queued state only when reopening during the pending close", () => {
    const result = run({ status: "open", hash: "#about/details" }, [
      {
        type: "dismiss",
        hash: "#about/details",
        locationHash: "#about/details",
        historyEntry: entry,
        entry,
      },
      {
        type: "open",
        hash: "#about/details",
        locationHash: "#about/details",
        dialogOpen: false,
      },
      { type: "open", hash: "#about/details", locationHash: "#about/details", dialogOpen: false },
    ]);
    expect(result.state).toEqual({
      status: "closing",
      hash: "#about/details",
      queued: "#about/details",
    });
    expect(result.commands).toEqual([{ type: "back" }]);
  });
});
