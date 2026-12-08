import { NotFoundState } from "@/components/states";

/** A page or record that does not exist (design 15, "E-mail não encontrado"). */
export function NotFound({ title, hint }: { title: string; hint?: string }) {
  return <NotFoundState title={title} hint={hint} />;
}
