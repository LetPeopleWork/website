import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: vi.fn() } } }));

import App from "./App";
import { HOME_TEST } from "@/lib/homeVariant";

// Which design a visitor gets on /lighthouse and /ai. The rule itself is tested
// in src/lib/homeVariant.test.ts; this checks that the routes follow it.

class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

const open = (url: string) => {
  window.history.pushState(null, "", url);
  return render(<App />);
};
const LOAD = { timeout: 15000 };

describe("the A/B switch on the Lighthouse page and the AI page", () => {
  const wasRunning = HOME_TEST.running;
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }));
    vi.stubGlobal("IntersectionObserver", NoopObserver);
    vi.stubGlobal("ResizeObserver", NoopObserver);
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));
    Element.prototype.scrollIntoView = vi.fn();
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    HOME_TEST.running = wasRunning;
    window.localStorage.clear();
    window.history.pushState(null, "", "/");
  });

  it.each([
    ["/lighthouse", "lighthouse-b"],
    ["/ai", "ai-b"],
  ])("shows the current page on %s while the test is off", async (url, testIdOfB) => {
    HOME_TEST.running = false;
    open(url);

    expect(await screen.findByRole("heading", { level: 1 }, LOAD)).toBeInTheDocument();
    expect(screen.queryByTestId(testIdOfB)).not.toBeInTheDocument();
  }, 20000);

  it("gives a new visitor of /lighthouse one of the two designs by chance while the test runs", async () => {
    HOME_TEST.running = true;
    const random = vi.spyOn(Math, "random").mockReturnValue(0.1);
    open("/lighthouse");
    expect(await screen.findByTestId("lighthouse-b", {}, LOAD)).toBeInTheDocument();
    cleanup();

    // The next new visitor draws the other half.
    window.localStorage.clear();
    random.mockReturnValue(0.9);
    open("/lighthouse");

    expect(await screen.findByRole("heading", { level: 1 }, LOAD)).toBeInTheDocument();
    expect(screen.queryByTestId("lighthouse-b")).not.toBeInTheDocument();
  }, 30000);

  it.each([
    ["/lighthouse?home=b", "lighthouse-b"],
    ["/ai?home=b", "ai-b"],
  ])("shows page B on %s", async (url, testIdOfB) => {
    open(url);

    expect(await screen.findByTestId(testIdOfB, {}, LOAD)).toBeInTheDocument();
  }, 20000);

  it("keeps a choice made by link on the next page", async () => {
    open("/lighthouse?home=b");
    expect(await screen.findByTestId("lighthouse-b", {}, LOAD)).toBeInTheDocument();
    cleanup();

    open("/ai");

    expect(await screen.findByTestId("ai-b", {}, LOAD)).toBeInTheDocument();
  }, 30000);

  it("goes back to the current page with ?home=a", async () => {
    open("/ai?home=b");
    expect(await screen.findByTestId("ai-b", {}, LOAD)).toBeInTheDocument();
    cleanup();

    open("/ai?home=a");

    expect(await screen.findByRole("heading", { level: 1 }, LOAD)).toBeInTheDocument();
    expect(screen.queryByTestId("ai-b")).not.toBeInTheDocument();
  }, 30000);
});
