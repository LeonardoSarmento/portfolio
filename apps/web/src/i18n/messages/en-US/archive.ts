import type { Messages } from "../pt-BR";

export const archive: Messages["archive"] = {
  thisMonth: "this month",
  monthsAgo: (months) => (months === 1 ? "1 month ago" : `${months} months ago`),
  yearsAgo: (years, rest) => {
    const y = years === 1 ? "1 year" : `${years} years`;
    return rest === 0 ? `${y} ago` : `${y} and ${rest === 1 ? "1 month" : `${rest} months`} ago`;
  },
  thisYear: "this year",
  lastYear: "last year",
  nYearsAgo: (years) => `${years} years ago`,
  count: (count) => (count === 1 ? "1 post" : `${count} posts`),
  since: (count, month, year) => `${count === 1 ? "1 post" : `${count} posts`} since ${month} ${year}`,
  title: "Archive",
  intro: "A time capsule of the blog: everything that was published, from newest to oldest, on a single line. Scroll to go back in time.",
  empty: "No posts have been published yet. When there are, they appear here, in the order they were written.",
  today: "Today",
  lastPost: (when) => ` · the latest post came out ${when}`,
  quiet: (months) => `${months === 1 ? "1 month" : `${months} months`} without posts, in silence`,
  beginning: "The beginning",
  started: (when) => `It all started ${when}, with`,
  map: "Archive map",
  glance: "The blog at a glance",
  less: "fewer",
  morePosts: "more posts",
  noPosts: "no posts",
  monthYearCount: (month, year, count) => `${month} ${year}: ${count === 1 ? "1 post" : `${count} posts`}`,
  monthYearNone: (month, year) => `${month} ${year}: no posts`,
  longDate: (day, month, year) => `${month} ${day}, ${year}`,
  monthFull: (month) => ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][month - 1]!,
  monthShort: (month) => ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][month - 1]!,
  initial: (month) => ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"][month - 1]!,
  offlineSaved: "Saved to read offline",
  offlineNeedConnection: "Need a connection",
  groupToday: "Today",
  groupWeek: "This week",
  groupOlder: "Older",
};
