import { useEffect, useRef, useState } from "react";

import type { Post } from "@/lib/posts";

/**
 * "N novo(s) post(s)" (board 07): counts the posts that were not in the list before. The first load
 * sets the baseline and counts nothing; `clear` is called when the author goes to the new ones.
 */
export function useNewPostsCount(posts: Array<Post>) {
  const known = useRef<Set<string> | null>(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const seen = known.current;
    known.current = new Set(posts.map((p) => p.slug));
    if (seen === null) {return;}
    const added = posts.filter((p) => !seen.has(p.slug)).length;
    if (added > 0) {setCount((n) => n + added);}
  }, [posts]);

  return { count, clear: () => setCount(0) };
}
