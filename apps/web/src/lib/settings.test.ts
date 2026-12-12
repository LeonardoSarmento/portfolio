import { describe, expect, it } from "vite-plus/test";

import { PROFILE_DEFAULTS, mergeProfile } from "./settings";

describe("mergeProfile", () => {
  it("returns the site's defaults when the author changed nothing", () => {
    expect(mergeProfile(undefined)).toEqual(PROFILE_DEFAULTS);
    expect(mergeProfile({})).toEqual(PROFILE_DEFAULTS);
  });

  it("puts the author's values over the defaults, field by field", () => {
    const merged = mergeProfile({ name: "Ana", city: "Serra, ES", links: { github: "https://github.com/ana" } });
    expect(merged.name).toBe("Ana");
    expect(merged.city).toBe("Serra, ES");
    expect(merged.links.github).toBe("https://github.com/ana");
    expect(merged.headline).toBe(PROFILE_DEFAULTS.headline);
    expect(merged.links.linkedin).toBe(PROFILE_DEFAULTS.links.linkedin);
  });

  it("treats an empty or blank value as 'use the default'", () => {
    const merged = mergeProfile({ name: "   ", intro: "", links: { email: "" } });
    expect(merged.name).toBe(PROFILE_DEFAULTS.name);
    expect(merged.intro).toBe(PROFILE_DEFAULTS.intro);
    expect(merged.links.email).toBe(PROFILE_DEFAULTS.links.email);
  });
});
