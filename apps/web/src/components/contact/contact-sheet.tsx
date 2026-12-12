import { lazy, Suspense, useEffect, useState } from "react";

import { useContactSheet } from "@/lib/contact-sheet";

// The form (and the form library) is only fetched the first time someone opens the sheet.
const ContactForm = lazy(() => import("@/components/contact/contact-form").then((m) => ({ default: m.ContactForm })));

/** Mounted once, in the root: the "Nova mensagem" sheet that any screen can open. */
export function ContactSheetHost() {
  const { open } = useContactSheet();
  const [wanted, setWanted] = useState(false);
  useEffect(() => {
    if (open) {setWanted(true);}
  }, [open]);
  return wanted ? (
    <Suspense fallback={null}>
      <ContactForm />
    </Suspense>
  ) : null;
}
