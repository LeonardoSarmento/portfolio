import { toast } from "@portfolio/ui/components/toast";
import { useT } from "@/i18n/react";
import { useMutation } from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";
import { useEffect, useRef } from "react";

import { clearQueue, queuedMessage, useQueuedMessage } from "@/lib/contact-queue";
import { useOnline } from "@/lib/list-state";
import { useTRPC } from "@/utils/trpc";

/**
 * Sends the contact message that was queued offline (board 52) once the page is online. It only
 * works while the site is open: there is no service worker to retry with the app closed.
 * One try per change of connection or of the queue, so a failing send does not loop.
 */
export function ContactQueueFlusher() {
  const t = useT();
  const trpc = useTRPC();
  const { mutateAsync } = useMutation(trpc.contact.send.mutationOptions());
  const sendRef = useRef(mutateAsync);
  useEffect(() => {
    sendRef.current = mutateAsync;
  }, [mutateAsync]);
  const online = useOnline();
  const waiting = useQueuedMessage();
  const busy = useRef(false);
  useEffect(() => {
    const message = queuedMessage();
    if (!online || !message || busy.current) {return;}
    busy.current = true;
    sendRef
      .current(message)
      .then(() => {
        clearQueue();
        toast.success(t("contact.sentToast"));
      })
      .catch((error: unknown) => {
        // The server answered and refused (limit, invalid): it will not succeed later, so it leaves the
        // queue and the person is told. A network failure stays queued for the next change of connection.
        if (error instanceof TRPCClientError && error.data) {
          clearQueue();
          toast.error(t("contact.queueFailed"));
        }
      })
      .finally(() => {
        busy.current = false;
      });
  }, [online, waiting]);
  return null;
}
