import type { Messages } from "../pt-BR";

export const landing: Messages["landing"] = {
  intro: (count) => (count === 1 ? "There is 1 post waiting here. Pick it from the list!" : `There are ${count} posts waiting here. Pick one from the list or start with the newest!`),
  introEmpty: "No posts here yet, but news is coming soon.",
  latest: "Latest:",
  readLatest: "Read the latest",
  searchAll: "Search all posts",
  start: "To get started",
  startHeading: "Start here",
  archiveByMonth: "Archive by month",
  seeAll: "See all",
};
