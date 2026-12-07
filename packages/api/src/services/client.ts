/**
 * Rate-limit key for a client IP. Missing IPs share one key (on Cloudflare the header is always set,
 * so that only happens in local development). IPv6 clients are grouped by /64, since a single
 * subscriber controls the whole prefix and could otherwise rotate addresses to dodge the limit.
 */
export function clientIpKey(ip: string | null | undefined): string {
  const value = ip?.trim().toLowerCase();
  if (!value) {
    return "unknown";
  }
  if (!value.includes(":")) {
    return value;
  }
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(value);
  if (mapped?.[1]) {
    return mapped[1];
  }
  const mappedHex = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(value);
  if (mappedHex?.[1] && mappedHex[2]) {
    const high = Number.parseInt(mappedHex[1], 16);
    const low = Number.parseInt(mappedHex[2], 16);
    return `${high >> 8}.${high & 0xff}.${low >> 8}.${low & 0xff}`;
  }
  const [head = "", tail = ""] = value.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups = value.includes("::")
    ? [
        ...left,
        ...Array.from({ length: Math.max(8 - left.length - right.length, 0) }, () => "0"),
        ...right,
      ]
    : left;
  return `${groups
    .slice(0, 4)
    .map((group) => group.padStart(4, "0"))
    .join(":")}::/64`;
}
