import { beforeEach, describe, expect, it, vi } from "vitest";

import { previousPageIsInApp, rememberEntryPage } from "./entryPage";

type NavigationType = PerformanceNavigationTiming["type"];

function loadDocument(type: NavigationType, pathname: string) {
  vi.stubGlobal("performance", { getEntriesByType: () => [{ type }] });
  goTo(pathname);
  rememberEntryPage();
}

function goTo(pathname: string) {
  vi.stubGlobal("window", { sessionStorage: storage, location: { pathname } });
}

let storage: Pick<Storage, "getItem" | "setItem">;

beforeEach(() => {
  const items = new Map<string, string>();
  storage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
  };
});

describe("previousPageIsInApp", () => {
  it("is false on the page the visitor opened directly", () => {
    loadDocument("navigate", "/people/a");
    expect(previousPageIsInApp()).toBe(false);
  });

  it("is true after moving to another page of the app", () => {
    loadDocument("navigate", "/r/032/1-333-1");
    goTo("/people/a");
    expect(previousPageIsInApp()).toBe(true);
  });

  it("is false again after going back to the page opened directly", () => {
    loadDocument("navigate", "/people/a");
    goTo("/places/b");
    goTo("/people/a");
    expect(previousPageIsInApp()).toBe(false);
  });

  it("survives a reload", () => {
    loadDocument("navigate", "/r/032/1-333-1");
    loadDocument("reload", "/people/a");
    expect(previousPageIsInApp()).toBe(true);
  });

  it("starts over when a link from another site opens the app in the same tab", () => {
    loadDocument("navigate", "/r/032/1-333-1");
    loadDocument("navigate", "/people/a");
    expect(previousPageIsInApp()).toBe(false);
  });

  it("is false when the browser blocks session storage", () => {
    vi.stubGlobal("window", {
      get sessionStorage(): Storage {
        throw new Error("blocked");
      },
      location: { pathname: "/people/a" },
    });
    expect(() => rememberEntryPage()).not.toThrow();
    expect(previousPageIsInApp()).toBe(false);
  });
});
