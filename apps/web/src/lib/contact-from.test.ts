import { describe, expect, it } from "vite-plus/test";

import { splitFrom } from "./contact-from";

describe("splitFrom", () => {
  it("separates the name from the address", () => {
    expect(splitFrom("Ana Souza <ana@exemplo.com>")).toEqual({ name: "Ana Souza", email: "ana@exemplo.com" });
    expect(splitFrom("Ana Souza ana@exemplo.com")).toEqual({ name: "Ana Souza", email: "ana@exemplo.com" });
  });
  it("uses the part before the @ when only an address is given", () => {
    expect(splitFrom("ana@exemplo.com")).toEqual({ name: "ana", email: "ana@exemplo.com" });
  });
  it("leaves the address empty when there is none", () => {
    expect(splitFrom("só um nome")).toEqual({ name: "só um nome", email: "" });
  });
});
