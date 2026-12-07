import { post } from "@portfolio/db/schema/post";
import { describe, expect, it } from "vite-plus/test";

import { authorSession, createTestContext, otherSession } from "../testing/context";
import { appRouter } from "./index";

type Session = ReturnType<typeof createTestContext>["session"];

const valid = { slug: "ola-mundo", subject: "Olá", body: "Corpo", labels: ["Notas", "notas", "stack"] };

/** One shared database per test; callers differ only by session. */
function setup() {
  const base = createTestContext();
  const as = (session: Session) => appRouter.createCaller({ ...base, session }).post;
  return { db: base.db, anon: as(null), other: as(otherSession), author: as(authorSession) };
}

async function published(author: ReturnType<typeof setup>["author"], slug = "pub") {
  const { id } = await author.create({ ...valid, slug });
  await author.publish({ id });
  return id;
}

describe("public procedures", () => {
  it("list and bySlug only show published posts", async () => {
    const { anon, author } = setup();
    await author.create({ ...valid, slug: "rascunho" });
    await published(author, "publicado");

    expect((await anon.list()).items.map((p) => p.slug)).toEqual(["publicado"]);
    await expect(anon.bySlug({ slug: "publicado" })).resolves.toMatchObject({ slug: "publicado" });
    await expect(anon.bySlug({ slug: "rascunho" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("does not leak drafts through the list shape either", async () => {
    const { anon, author } = setup();
    const { id } = await author.create({ ...valid, slug: "rascunho" });
    const everything = JSON.stringify(await anon.list());
    expect(everything).not.toContain(id);
    expect(everything).not.toContain("rascunho");
  });

  it("rejects a malformed slug before touching the database", async () => {
    const { anon } = setup();
    await expect(anon.bySlug({ slug: "Não Válido" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

/** ADR 0030: every author procedure is tried without a session, as another account, and as the author. */
describe("author procedures: security matrix", () => {
  const id = crypto.randomUUID();
  type Caller = ReturnType<typeof setup>["anon"];
  const calls: Array<[string, (p: Caller) => Promise<void>]> = [
    ["adminList", async (p) => void (await p.adminList())],
    ["adminById", async (p) => void (await p.adminById({ id }))],
    ["create", async (p) => void (await p.create(valid))],
    ["update", async (p) => void (await p.update({ ...valid, id }))],
    ["publish", async (p) => void (await p.publish({ id }))],
    ["unpublish", async (p) => void (await p.unpublish({ id }))],
    ["delete", async (p) => void (await p.delete({ id }))],
  ];

  it.each(calls)("%s rejects a request without session", async (_name, call) => {
    await expect(call(setup().anon)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it.each(calls)("%s rejects a signed-in account that is not the author", async (_name, call) => {
    await expect(call(setup().other)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("denied writes leave the database untouched", async () => {
    const { db, anon, other, author } = setup();
    const keep = await published(author, "keep");

    const draft = (await author.create({ ...valid, slug: "rascunho" })).id;
    for (const caller of [anon, other]) {
      await expect(caller.create({ ...valid, slug: "novo" })).rejects.toThrow();
      await expect(caller.update({ ...valid, id: keep, subject: "Invadido" })).rejects.toThrow();
      await expect(caller.publish({ id: draft })).rejects.toThrow();
      await expect(caller.unpublish({ id: keep })).rejects.toThrow();
      await expect(caller.delete({ id: keep })).rejects.toThrow();
    }

    const rows = await db.select().from(post);
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.slug === "keep")).toMatchObject({
      status: "published",
      subject: valid.subject,
    });
    expect(rows.find((r) => r.slug === "rascunho")).toMatchObject({ status: "draft" });
  });

  it("lets the author do the whole cycle", async () => {
    const { author, anon } = setup();
    const { id: newId } = await author.create({ ...valid, slug: "ciclo" });
    expect((await author.adminById({ id: newId })).status).toBe("draft");
    await author.update({ ...valid, slug: "ciclo", id: newId, subject: "Editado" });
    await author.publish({ id: newId });
    expect((await anon.bySlug({ slug: "ciclo" })).subject).toBe("Editado");
    await author.unpublish({ id: newId });
    await expect(anon.bySlug({ slug: "ciclo" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect((await author.adminList()).items.map((p) => p.slug)).toEqual(["ciclo"]);
    await author.delete({ id: newId });
    expect((await author.adminList()).items).toEqual([]);
  });
});

describe("author input and errors", () => {
  it("answers UNAUTHORIZED, not BAD_REQUEST, to an unauthenticated caller with malformed input", async () => {
    const { anon } = setup();
    // Authorization runs before validation, so nothing is learned about ids or input rules.
    await expect(anon.update({ ...valid, id: "nao-e-uuid" })).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  it("pages lists with a server-side ceiling", async () => {
    const { anon, author } = setup();
    for (const slug of ["a", "b", "c"]) {
      await published(author, slug);
    }
    const first = await anon.list({ limit: 2 });
    expect(first.items).toHaveLength(2);
    expect(first.nextCursor).not.toBeNull();
    const second = await anon.list({ limit: 2, cursor: first.nextCursor ?? undefined });
    expect(second.items).toHaveLength(1);
    expect(second.nextCursor).toBeNull();
    await expect(anon.list({ limit: 51 })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(anon.list({ limit: 0 })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(author.adminList({ limit: 51 })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("publishes with the original date, but never a date in the future", async () => {
    const { author, anon } = setup();
    const { id } = await author.create({ ...valid, slug: "importado" });
    await author.publish({ id, at: "2024-12-27T12:00:00.000Z" });
    const [first] = (await anon.list({ limit: 5 })).items;
    expect(first?.publishedAt?.toISOString()).toBe("2024-12-27T12:00:00.000Z");
    const other = await author.create({ ...valid, slug: "do-futuro" });
    await expect(
      author.publish({ id: other.id, at: new Date(Date.now() + 86_400_000).toISOString() }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(author.publish({ id: other.id, at: "ontem" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("refuses bidi marks in the subject and NUL in the body", async () => {
    const { author } = setup();
    await expect(
      author.create({ ...valid, slug: "a", subject: `${String.fromCodePoint(0x20_2e)}evil` }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    // Short on purpose: only the NUL rule can reject this, not the size limit.
    await expect(
      author.create({ ...valid, slug: "b", body: `ok${String.fromCodePoint(0)}` }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(author.create({ ...valid, slug: "c", body: "linha 1\n\tlinha 2" })).resolves.toBeTruthy();
  });

  it("normalizes labels to unique lowercase values", async () => {
    const { author } = setup();
    const { id } = await author.create(valid);
    expect((await author.adminById({ id })).labels).toEqual(["notas", "stack"]);
  });

  it("answers CONFLICT for a taken slug on create and on update", async () => {
    const { author } = setup();
    await author.create({ ...valid, slug: "a" });
    const { id } = await author.create({ ...valid, slug: "b" });
    await expect(author.create({ ...valid, slug: "a" })).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(author.update({ ...valid, slug: "a", id })).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("answers NOT_FOUND for ids that do not exist", async () => {
    const { author } = setup();
    const id = crypto.randomUUID();
    await expect(author.adminById({ id })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(author.update({ ...valid, id })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(author.publish({ id })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(author.unpublish({ id })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(author.delete({ id })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("rejects invalid input with BAD_REQUEST", async () => {
    const { author } = setup();
    const bad = [
      { ...valid, slug: "Com Espaço" },
      { ...valid, slug: "" },
      { ...valid, subject: "   " },
      { ...valid, subject: `quebra${String.fromCodePoint(0)}` },
      { ...valid, body: "x".repeat(100_001) },
      { ...valid, labels: Array.from({ length: 9 }, (_, i) => `l${i}`) },
      { ...valid, labels: ["tem espaço"] },
    ];
    for (const value of bad) {
      await expect(author.create(value)).rejects.toMatchObject({ code: "BAD_REQUEST" });
    }
    await expect(author.adminById({ id: "nao-e-uuid" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
