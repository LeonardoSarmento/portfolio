import { describe, expect, it } from "vite-plus/test";

import { maskCep, maskCnpj, maskCpf, maskCurrency, maskPhone, unmask } from "./masks";

const typed = (mask: (v: string) => string, digits: string) => {
  let shown = "";
  for (const digit of digits) {
    shown = mask(shown + digit);
  }
  return shown;
};

describe("masks", () => {
  it("formats as the digits are typed, one at a time", () => {
    expect(typed(maskCep, "01310100")).toBe("01310-100");
    expect(typed(maskCpf, "52998224725")).toBe("529.982.247-25");
    expect(typed(maskCnpj, "11222333000181")).toBe("11.222.333/0001-81");
    expect(typed(maskPhone, "27999887766")).toBe("(27) 99988-7766");
    expect(typed(maskPhone, "2733224455")).toBe("(27) 3322-4455");
  });

  it("gives the same result for a pasted formatted value", () => {
    expect(maskCpf("529.982.247-25")).toBe("529.982.247-25");
    expect(maskPhone("(27) 99988-7766")).toBe("(27) 99988-7766");
  });

  it("drops what does not fit and what is not a digit", () => {
    expect(maskCep("0131010099abc")).toBe("01310-100");
    expect(maskCpf("52998224725999")).toBe("529.982.247-25");
    expect(maskPhone("")).toBe("");
  });

  it("writes money in cents and unmask gives the digits back", () => {
    expect(maskCurrency("1")).toBe("R$ 0,01");
    expect(maskCurrency("123456")).toBe("R$ 1.234,56");
    expect(maskCurrency("")).toBe("");
    // Backspace from R$ 0,01 must be able to reach an empty field.
    expect(maskCurrency("R$ 0,0")).toBe("");
    expect(maskCurrency("R$ 0,10")).toBe("R$ 0,10");
    expect(unmask("R$ 1.234,56")).toBe("123456");
  });
});
