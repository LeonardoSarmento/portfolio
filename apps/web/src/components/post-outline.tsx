import { outlineOf } from "@portfolio/ui/lib/markdown-outline";

// The table of contents of a post (H10): h2 and h3 as in-page links (h2 only when there are more than 12). A post with fewer than three
// sections does not need one.
export function PostOutline({ body }: { body: string }) {
  const all = outlineOf(body);
  // A long post with dozens of subsections would push the text below the fold: sections only.
  const items = (all.length > 12 ? all.filter((item) => item.depth === 2) : all).slice(0, 20);
  if (items.length < 3) {return null;}
  return (
    <nav aria-label="Sumário" className="bg-muted/40 mb-6 max-w-[42em] rounded-md border p-3 text-sm">
      <p className="text-muted-foreground mb-2 text-xs uppercase">Neste post</p>
      <ol className="space-y-1">
        {items.map((item) => (
          <li key={item.id} className={item.depth === 3 ? "pl-4" : ""}>
            <a href={`#${item.id}`} className="hover:underline">
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
