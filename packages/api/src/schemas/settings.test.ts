import { describe, expect, it } from "vite-plus/test";

import { settingsSave } from "./settings";

const companion = (path = "M0 0 L10 0 L10 10 Z") => ({
  definition: {
    version: 1,
    id: "bot-azul",
    name: "Bot azul",
    body: { path },
    eyes: { x: 30, y: 40, spacing: 12, scale: 1 },
  },
  color: "#1a73e8",
});

describe("settingsSave: profile", () => {
  it("accepts every text field and https links", () => {
    const result = settingsSave.safeParse({
      profile: {
        name: "Leonardo",
        headline: "Engenheiro",
        tagline: "Feito com cuidado",
        role: "Engenheiro de software",
        intro: "Primeira linha.\nSegunda linha.",
        focus: "Frontend",
        work: "Trabalhos\nrecentes",
        availableFor: "Freelas",
        city: "São Paulo",
        links: {
          github: "https://github.com/leo",
          linkedin: "https://www.linkedin.com/in/leo",
          instagram: "https://instagram.com/leo",
          email: "leo@example.com",
        },
      },
    });
    expect(result.success).toBe(true);
  });

  it("trims text before it measures it", () => {
    const result = settingsSave.parse({ profile: { name: "  Ana  " } });
    expect(result.profile?.name).toBe("Ana");
  });

  it("refuses a text longer than its limit", () => {
    expect(settingsSave.safeParse({ profile: { name: "x".repeat(81) } }).success).toBe(false);
    expect(settingsSave.safeParse({ profile: { name: "x".repeat(80) } }).success).toBe(true);
    expect(settingsSave.safeParse({ profile: { intro: "x".repeat(1201) } }).success).toBe(false);
    expect(settingsSave.safeParse({ profile: { availableFor: "x".repeat(121) } }).success).toBe(
      false,
    );
  });

  it("refuses control and bidirectional characters in one-line fields", () => {
    expect(settingsSave.safeParse({ profile: { name: "Ana‮B" } }).success).toBe(false);
    expect(settingsSave.safeParse({ profile: { headline: "Linha\nDois" } }).success).toBe(false);
    // Multi-line fields keep line breaks.
    expect(settingsSave.safeParse({ profile: { intro: "Linha\nDois" } }).success).toBe(true);
  });

  it("accepts only https links", () => {
    for (const github of [
      "http://github.com/leo",
      "javascript:alert(1)",
      "github.com/leo",
      "ftp://x.test",
    ]) {
      expect(settingsSave.safeParse({ profile: { links: { github } } }).success).toBe(false);
    }
    expect(
      settingsSave.safeParse({ profile: { links: { github: "https://github.com/leo" } } }).success,
    ).toBe(true);
  });

  it("refuses a link longer than 200 characters", () => {
    const long = `https://example.com/${"a".repeat(200)}`;
    expect(settingsSave.safeParse({ profile: { links: { linkedin: long } } }).success).toBe(false);
  });

  it("accepts a valid e-mail and refuses an invalid one or one over 120 characters", () => {
    expect(
      settingsSave.safeParse({ profile: { links: { email: "leo@example.com" } } }).success,
    ).toBe(true);
    expect(settingsSave.safeParse({ profile: { links: { email: "não é email" } } }).success).toBe(
      false,
    );
    // A valid address, only longer than the 120 characters allowed.
    const long = `leo@${"a".repeat(60)}.${"b".repeat(60)}.io`;
    expect(long.length).toBeGreaterThan(120);
    expect(settingsSave.safeParse({ profile: { links: { email: long } } }).success).toBe(false);
  });

  it("reads an empty string or null as 'remove my override'", () => {
    const result = settingsSave.parse({
      profile: { name: "", headline: null, links: { github: "", email: null } },
    });
    expect(result.profile).toEqual({
      name: "",
      headline: null,
      links: { github: "", email: null },
    });
  });

  it("treats a whitespace-only text as empty", () => {
    expect(settingsSave.parse({ profile: { tagline: "   " } }).profile?.tagline).toBe("");
    expect(
      settingsSave.parse({ profile: { links: { instagram: "   " } } }).profile?.links?.instagram,
    ).toBe("");
  });

  it("refuses unknown keys, at the top level, in the profile and in the links", () => {
    expect(settingsSave.safeParse({ profile: { nome: "x" } }).success).toBe(false);
    expect(
      settingsSave.safeParse({ profile: { links: { twitter: "https://x.com/leo" } } }).success,
    ).toBe(false);
    expect(settingsSave.safeParse({ extra: true }).success).toBe(false);
  });
});

describe("settingsSave: companion", () => {
  it("accepts a companion and a null companion (the default)", () => {
    expect(settingsSave.safeParse({ companion: companion() }).success).toBe(true);
    expect(settingsSave.safeParse({ companion: null }).success).toBe(true);
    expect(settingsSave.safeParse({ companion: { ...companion(), color: null } }).success).toBe(
      true,
    );
  });

  it("accepts path data with commands, numbers, spaces, commas, dots and minus signs", () => {
    const path = "M 10.5,-20 C 0 0, 5 5, 9 9 Z h-3 v4.25 a1 1 0 0 1 2 2";
    expect(settingsSave.safeParse({ companion: companion(path) }).success).toBe(true);
  });

  it("refuses path data with anything else", () => {
    for (const path of [
      "M0 0 <script>",
      "M0 0 L10 0 url(#x)",
      "M0 0 L10 0 e",
      'M0 0 L10 0 "',
      "M0 0\nL10 0",
      "M0 0;L1 1",
      "",
    ]) {
      expect(settingsSave.safeParse({ companion: companion(path) }).success, path).toBe(false);
    }
  });

  it("refuses a path over 4000 characters", () => {
    expect(settingsSave.safeParse({ companion: companion(`M${"1 ".repeat(2000)}`) }).success).toBe(
      false,
    );
  });

  it("keeps eyes inside their ranges", () => {
    const withEyes = (eyes: Record<string, number>) => ({
      ...companion(),
      definition: {
        ...companion().definition,
        eyes: { x: 30, y: 40, spacing: 12, scale: 1, ...eyes },
      },
    });
    expect(settingsSave.safeParse({ companion: withEyes({ x: 101 }) }).success).toBe(false);
    expect(settingsSave.safeParse({ companion: withEyes({ y: -1 }) }).success).toBe(false);
    expect(settingsSave.safeParse({ companion: withEyes({ spacing: 61 }) }).success).toBe(false);
    expect(settingsSave.safeParse({ companion: withEyes({ scale: 0.1 }) }).success).toBe(false);
    expect(settingsSave.safeParse({ companion: withEyes({ scale: 3.1 }) }).success).toBe(false);
    expect(settingsSave.safeParse({ companion: withEyes({ scale: Number.NaN }) }).success).toBe(
      false,
    );
    expect(
      settingsSave.safeParse({ companion: withEyes({ scale: 0.2, x: 0, y: 100 }) }).success,
    ).toBe(true);
  });

  it("refuses a bad id, name, version or colour", () => {
    const base = companion();
    expect(
      settingsSave.safeParse({
        companion: { ...base, definition: { ...base.definition, id: "Bot Azul" } },
      }).success,
    ).toBe(false);
    expect(
      settingsSave.safeParse({
        companion: { ...base, definition: { ...base.definition, id: "x".repeat(41) } },
      }).success,
    ).toBe(false);
    expect(
      settingsSave.safeParse({
        companion: { ...base, definition: { ...base.definition, name: "" } },
      }).success,
    ).toBe(false);
    expect(
      settingsSave.safeParse({
        companion: { ...base, definition: { ...base.definition, version: 2 } },
      }).success,
    ).toBe(false);
    expect(settingsSave.safeParse({ companion: { ...base, color: "azul" } }).success).toBe(false);
    expect(settingsSave.safeParse({ companion: { ...base, color: "#fff" } }).success).toBe(false);
  });

  it("refuses unknown keys in the companion", () => {
    const base = companion();
    expect(settingsSave.safeParse({ companion: { ...base, extra: 1 } }).success).toBe(false);
    expect(
      settingsSave.safeParse({
        companion: { ...base, definition: { ...base.definition, extra: 1 } },
      }).success,
    ).toBe(false);
  });
});

describe("settingsSave: background", () => {
  const ok = { mode: "dots", pulses: true, pointer: false };

  it("accepts a background and null (the default)", () => {
    expect(settingsSave.safeParse({ background: ok }).success).toBe(true);
    expect(settingsSave.safeParse({ background: null }).success).toBe(true);
  });

  it("refuses an unknown mode, a missing flag and extra keys", () => {
    expect(settingsSave.safeParse({ background: { ...ok, mode: "confetti" } }).success).toBe(false);
    expect(settingsSave.safeParse({ background: { mode: "dots", pulses: true } }).success).toBe(false);
    expect(settingsSave.safeParse({ background: { ...ok, speed: 3 } }).success).toBe(false);
  });
});

describe("settingsSave: festive backgrounds", () => {
  it("accepts the automatic mode and each festivity", () => {
    for (const mode of ["auto", "natal", "ano-novo", "carnaval", "junina", "halloween", "namorados"]) {
      expect(settingsSave.safeParse({ background: { mode, pulses: true, pointer: true } }).success).toBe(true);
    }
  });

  it("refuses a festivity that does not exist", () => {
    expect(settingsSave.safeParse({ background: { mode: "pascoa", pulses: true, pointer: true } }).success).toBe(false);
  });
});

describe("settingsSave: companion options", () => {
  const base = { definition: companion()!.definition, color: "#4ade80" };
  const options = { follow: true, eyeColor: "#112233", depth: 8, material: "glass" };

  it("accepts the options, or none", () => {
    expect(settingsSave.safeParse({ companion: { ...base, options } }).success).toBe(true);
    expect(settingsSave.safeParse({ companion: { ...base, options: { ...options, eyeColor: null } } }).success).toBe(true);
    expect(settingsSave.safeParse({ companion: base }).success).toBe(true);
  });

  it("refuses a depth out of range, an unknown material, a bad colour and extra keys", () => {
    for (const bad of [{ depth: 15 }, { depth: -1 }, { material: "gold" }, { eyeColor: "red" }, { speed: 2 }]) {
      expect(settingsSave.safeParse({ companion: { ...base, options: { ...options, ...bad } } }).success).toBe(false);
    }
  });
});
