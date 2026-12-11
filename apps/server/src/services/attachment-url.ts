import { ENV } from "../env.server";

/** Absolute URL of an attachment as the server serves it. Built from the object key, never from a name. */
export const attachmentUrl = (key: string) => new URL(`/attachments/${key}`, ENV.BETTER_AUTH_URL).toString();
