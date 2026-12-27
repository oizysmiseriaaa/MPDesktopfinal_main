import { describe, expect, it } from "vitest";
import {
  getMissingOfficialUnits,
  getRequestedUnitOrderIndex,
  normalizeUnitKey,
  sortUnitsByRequestedOrder,
} from "../official-units";

describe("official units helpers", () => {
  it("matches existing units case-insensitively and skips duplicates", () => {
    const existingUnits = [
      { id: "1", name: "438 B", unitNumber: "438 B" },
      { id: "2", name: "1586 C2", unitNumber: "1586 C2" },
    ];

    const missing = getMissingOfficialUnits(existingUnits as any[]);

    expect(missing.map((entry) => entry.name)).toContain("447 B");
    expect(missing.map((entry) => entry.name)).not.toContain("438 B");
    expect(missing.map((entry) => entry.name)).not.toContain("1586 C2");
  });

  it("normalizes unit labels consistently", () => {
    expect(normalizeUnitKey("438 B")).toBe("438b");
    expect(normalizeUnitKey("Parking 109-A")).toBe("parking109a");
    expect(normalizeUnitKey("S3T1-372")).toBe("s3t1372");
    expect(normalizeUnitKey("B 1550")).toBe("b1550");
  });

  it("keeps B 1550 aligned with the requested B-unit order regardless of label format", () => {
    expect(getRequestedUnitOrderIndex("B 1550")).toBe(
      getRequestedUnitOrderIndex("1550 B"),
    );
    expect(getRequestedUnitOrderIndex("B 1550")).toBe(3);
  });

  it("keeps the exact requested unit order for display lists", () => {
    const requestedOrder = [
      "447 B",
      "438 B",
      "1532 B",
      "1550 B",
      "1586 C2",
      "1585 C2",
      "1583 C2",
      "1571 C2",
      "1569 C2",
      "1567 C2",
      "1556 C2",
      "1537 C2",
      "1539 C2",
      "1839 C2",
      "595 C2",
      "908 D",
      "953 D",
      "963 D",
      "S2T2 - 516",
      "S2T3 - 1821",
      "S3T1 - 372",
      "S3T1 - 525",
      "S3T1 - 855",
      "PARKING 109-A",
      "PARKING 109-B",
      "PARKING 762 (Basement)",
    ];

    const shuffled = [...requestedOrder].reverse();
    const sorted = sortUnitsByRequestedOrder(
      shuffled.map((name, index) => ({ id: String(index + 1), name })),
    );

    expect(sorted.map((unit) => unit.name)).toEqual(requestedOrder);
  });
});
