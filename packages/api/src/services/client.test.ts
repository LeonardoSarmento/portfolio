import { describe, expect, it } from "vite-plus/test";

import { clientIpKey } from "./client";

describe("clientIpKey", () => {
  it("keeps IPv4 as is", () => {
    expect(clientIpKey("203.0.113.7")).toBe("203.0.113.7");
  });

  it("treats a missing or blank IP as one shared key", () => {
    expect(clientIpKey(null)).toBe("unknown");
    expect(clientIpKey(undefined)).toBe("unknown");
    expect(clientIpKey("")).toBe("unknown");
    expect(clientIpKey("   ")).toBe("unknown");
  });

  it("groups IPv6 addresses of the same /64", () => {
    const a = clientIpKey("2001:db8:abcd:12::1");
    const b = clientIpKey("2001:DB8:abcd:12:ffff:ffff:ffff:ffff");
    expect(a).toBe(b);
    expect(a).toBe("2001:0db8:abcd:0012::/64");
  });

  it("separates different /64 prefixes", () => {
    expect(clientIpKey("2001:db8:abcd:12::1")).not.toBe(clientIpKey("2001:db8:abcd:13::1"));
  });

  it("unwraps IPv4-mapped IPv6", () => {
    expect(clientIpKey("::ffff:198.51.100.2")).toBe("198.51.100.2");
  });

  it("unwraps IPv4-mapped IPv6 written in hex", () => {
    expect(clientIpKey("::ffff:c633:6402")).toBe("198.51.100.2");
  });
});
