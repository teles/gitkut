import { describe, expect, it } from "vitest";
import { chooseLevel, NO_COMPLIMENTS, shownCompliments } from "./compliments";

describe("shownCompliments", () => {
  it("leaves out what nobody said", () => {
    expect(shownCompliments(NO_COMPLIMENTS)).toEqual([]);
    expect(shownCompliments({ trusty: 0, cool: 2, sexy: 3 })).toEqual([
      { name: "cool", icon: "ice", level: 2 },
      { name: "sexy", icon: "heart", level: 3 },
    ]);
  });
});

describe("chooseLevel", () => {
  it("changes one quality, and takes it back when chosen again", () => {
    const given = { trusty: 1, cool: 2, sexy: 0 };

    expect(chooseLevel(given, "trusty", 3)).toEqual({ trusty: 3, cool: 2, sexy: 0 });
    expect(chooseLevel(given, "cool", 2)).toEqual({ trusty: 1, cool: 0, sexy: 0 });
  });
});
