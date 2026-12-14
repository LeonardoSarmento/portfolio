const EMAIL = /[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+/;

/** The design has one "De" field ("Seu nome e e-mail"); the API wants a name and an e-mail. */
export function splitFrom(text: string) {
  const email = EMAIL.exec(text)?.[0] ?? "";
  const name = text.replace(email, "").replaceAll(/[<>]/g, "").trim() || email.split("@")[0] || "";
  return { name, email };
}
