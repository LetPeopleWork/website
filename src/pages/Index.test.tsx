import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/plausible", () => ({ trackEvent: vi.fn(), trackDownload: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: vi.fn() } } }));
// The blog section loads its posts from the network; it is not what this test is about.
vi.mock("@/components/BlogSection", () => ({ default: () => null }));

import Index from "./Index";
import { HOME_TEST, HOME_VARIANT_STORAGE_KEY } from "@/lib/homeVariant";

const openHome = (search = "") => {
  window.history.replaceState(null, "", `/${search}`);
  return render(
    <MemoryRouter>
      <Index />
    </MemoryRouter>,
  );
};

describe("the home page and its A/B switch", () => {
  const wasRunning = HOME_TEST.running;
  afterEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
    HOME_TEST.running = wasRunning;
    vi.restoreAllMocks();
  });

  it("shows page A to everyone while the test is switched off", () => {
    HOME_TEST.running = false;
    openHome();
    expect(screen.getByTestId("hero-subhead")).toBeInTheDocument();
    expect(screen.queryByTestId("home-b")).toBeNull();
    expect(window.localStorage.getItem(HOME_VARIANT_STORAGE_KEY)).toBeNull();
  });

  it("shows page B for a ?home=b link, and A again after ?home=a", async () => {
    const first = openHome("?home=b");
    expect(await screen.findByTestId("home-b")).toBeInTheDocument();
    expect(screen.queryByTestId("hero-subhead")).toBeNull();
    first.unmount();

    // The same visitor comes back without the link: still B.
    const second = openHome();
    expect(await screen.findByTestId("home-b")).toBeInTheDocument();
    second.unmount();

    openHome("?home=a");
    expect(screen.getByTestId("hero-subhead")).toBeInTheDocument();
    expect(screen.queryByTestId("home-b")).toBeNull();
  });

  it("gives a new visitor B by chance once the test runs, and keeps it", async () => {
    HOME_TEST.running = true;
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    const first = openHome();
    expect(await screen.findByTestId("home-b")).toBeInTheDocument();
    expect(window.localStorage.getItem(HOME_VARIANT_STORAGE_KEY)).toBe("b");
    first.unmount();

    vi.spyOn(Math, "random").mockReturnValue(0.9);
    openHome();
    expect(await screen.findByTestId("home-b")).toBeInTheDocument();
  });

  it("gives the other half page A once the test runs", () => {
    HOME_TEST.running = true;
    vi.spyOn(Math, "random").mockReturnValue(0.9);
    openHome();
    expect(screen.getByTestId("hero-subhead")).toBeInTheDocument();
    expect(window.localStorage.getItem(HOME_VARIANT_STORAGE_KEY)).toBe("a");
  });
});
