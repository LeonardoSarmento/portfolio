import "@tanstack/react-router";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** Set when the project sheet was opened from inside the app, so closing it is going back. */
    fichaFromApp?: boolean;
  }
}
