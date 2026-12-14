import { Link } from "@tanstack/react-router";

import { useT } from "@/i18n/react";
import { section } from "@/components/about/about-styles";
import { PostCard } from "@/components/posts/post-card";
import type { Post } from "@/lib/posts";

export function AboutRecentPosts({ posts }: { posts: Array<Post> }) {
  const t = useT();
  return (
    <section id="posts" className="scroll-mt-6" aria-label={t("about.sectionPosts")}>
      <div className="mb-4 flex items-baseline">
        <h2 className={`${section} mb-0 flex-1`}>{t("about.sectionPosts")}</h2>
        <Link to="/posts" className="text-signal-soft text-[13px] hover:underline">{t("about.seeAll")}</Link>
      </div>
      <div className="grid gap-4 @2xl:grid-cols-3">
        {posts.slice(0, 3).map((post) => <PostCard key={post.slug} post={post} />)}
      </div>
    </section>
  );
}
