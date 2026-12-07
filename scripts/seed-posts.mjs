#!/usr/bin/env node
// Seeds the local D1 with the Markdown posts. Run it after `pnpm dev` has applied the migrations.
//   node scripts/seed-posts.mjs
import { seedPosts } from "./lib/seed-posts.mjs";

const created = await seedPosts();
console.log(`${created} post(s) novo(s) no D1 local`);
