import { describe, expect, it } from "vitest";
import { KI_WORKSHOP, signUpOpen } from "@shared/kiWorkshop";
import { prices } from "@/lib/pricing";
import { WORKSHOP, signUpClosed } from "./workshop";

// The page and the edge functions state the same workshop: the same day, the
// same place, the same seats and terms, and Stripe charges what the page says.
describe("the workshop facts on the page and in the edge functions", () => {
  it("name the same date, time, place, seats, contact and cancellation terms", () => {
    expect(WORKSHOP.dateLabel).toBe(KI_WORKSHOP.dateLabel);
    expect(WORKSHOP.timeLabel).toBe(KI_WORKSHOP.timeLabel);
    expect(WORKSHOP.placeLabel).toBe(KI_WORKSHOP.placeLabel);
    expect(WORKSHOP.seats).toBe(KI_WORKSHOP.seats);
    expect(WORKSHOP.contact).toBe(KI_WORKSHOP.contact);
    expect(WORKSHOP.cancellation).toEqual(KI_WORKSHOP.cancellation);
    expect(WORKSHOP.guarantee).toBe(KI_WORKSHOP.guarantee);
  });

  it("close the sign-up at the same moment", () => {
    expect(WORKSHOP.closesAtIso).toBe(KI_WORKSHOP.closesAtIso);
    expect(WORKSHOP.closesLabel).toBe(KI_WORKSHOP.closesLabel);
    const deadline = Date.parse(KI_WORKSHOP.closesAtIso);
    for (const now of [deadline - 1, deadline, deadline + 1]) {
      expect(signUpClosed(now)).toBe(!signUpOpen(now));
    }
  });

  it("close the sign-up at midnight Swiss time, after Wednesday 3 February", () => {
    const deadline = new Date(KI_WORKSHOP.closesAtIso);
    const swiss = (date: Date) =>
      Object.fromEntries(
        new Intl.DateTimeFormat("en-GB", {
          timeZone: "Europe/Zurich",
          weekday: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23",
        })
          .formatToParts(date)
          .map((part) => [part.type, part.value]),
      );
    expect(swiss(deadline)).toMatchObject({ weekday: "Thursday", day: "4", hour: "00", minute: "00" });
    expect(swiss(new Date(deadline.getTime() - 1))).toMatchObject({ weekday: "Wednesday", day: "3" });
    expect(KI_WORKSHOP.closesLabel).toBe("Mittwoch, 3. Februar 2027");
  });

  it("charges the price from the price list", () => {
    const pageFrancs = Number(prices.kiWorkshopPerPerson.replace(/[^0-9]/g, ""));
    expect(KI_WORKSHOP.amountRappen).toBe(pageFrancs * 100);
  });

  it("names the date in the slug, so a second run cannot share the first run's seats", () => {
    expect(KI_WORKSHOP.slug).toBe("ki-sinnvoll-nutzen-2027-02-05");
    expect(KI_WORKSHOP.dateLabel).toContain("5. Februar 2027");
  });
});
