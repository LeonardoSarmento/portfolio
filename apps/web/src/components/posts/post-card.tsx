import { CoverImage } from "@/components/ui/cover-image";
import { Link } from "@tanstack/react-router";

import type { Post } from "@/lib/posts";

/** A post as a card: its cover (or the green gradient), title, preview and labels. */
export function PostCard({ post }: { post: Post }) {
  return (
    <Link to="/posts/$slug" params={{ slug: post.slug }} data-press className="border-line bg-card hover:[@media(hover:hover)]:border-line-3 flex min-w-0 flex-col overflow-hidden rounded-[14px] border transition-colors">
      {post.cover ? (
        <CoverImage src={post.cover} alt="" sizes="(min-width: 768px) 50vw, 100vw" loading="lazy" className="aspect-[16/8] w-full object-cover" />
      ) : (
        <div aria-hidden="true" className="aspect-[16/8] w-full bg-[linear-gradient(135deg,#14532d_0%,#0a2e18_50%,#0a0a0a_100%)]" />
      )}
      <div className="flex flex-col gap-1.5 p-4">
        <h3 className="font-display m-0 line-clamp-2 text-[15px] leading-snug font-extrabold">{post.subject}</h3>
        <p className="text-dim m-0 line-clamp-3 text-[13px] leading-normal">{post.preview}</p>
      </div>
    </Link>
  );
}
