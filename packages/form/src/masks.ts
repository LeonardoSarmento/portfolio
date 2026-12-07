// Brazilian input masks as pure functions: text typed in, text shown out. Each one keeps only the
// digits that fit, so pasting a formatted value and typing digits give the same result, and
// `unmask` takes the digits back for storage.
const digits = (value: string) => value.replaceAll(/\D/g, "");

export const unmask = digits;

export function maskCep(value: string) {
  const d = digits(value).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export function maskCpf(value: string) {
  const d = digits(value).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4");
}

export function maskCnpj(value: string) {
  const d = digits(value).slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/^(\d{2})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3/$4")
    .replace(/^(\d{2})\.(\d{3})\.(\d{3})\/(\d{4})(\d)/, "$1.$2.$3/$4-$5");
}

export function maskPhone(value: string) {
  const d = digits(value).slice(0, 11);
  if (d.length === 0) {
    return "";
  }
  if (d.length <= 2) {
    return `(${d}`;
  }
  const area = `(${d.slice(0, 2)}) `;
  const rest = d.slice(2);
  // 11 digits is a mobile (9 + 8), 10 a landline (8 + 4 after the area code).
  return rest.length > 8
    ? `${area}${rest.slice(0, 5)}-${rest.slice(5)}`
    : rest.length > 4
      ? `${area}${rest.slice(0, 4)}-${rest.slice(4)}`
      : `${area}${rest}`;
}

export function maskCurrency(value: string) {
  const d = digits(value).replace(/^0+/, "");
  if (d === "") {
    return "";
  }
  const padded = d.padStart(3, "0");
  const cents = padded.slice(-2);
  const whole = padded.slice(0, -2).replaceAll(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `R$ ${whole},${cents}`;
}

export const masks = {
  cep: maskCep,
  cpf: maskCpf,
  cnpj: maskCnpj,
  phone: maskPhone,
  currency: maskCurrency,
} as const;

export type MaskName = keyof typeof masks;
