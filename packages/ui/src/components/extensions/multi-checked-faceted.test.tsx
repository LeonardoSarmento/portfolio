import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { MultiCheckedFaceted } from "./multi-checked-faceted";

describe("MultiCheckedFaceted", () => {
  it("keeps selected values inside a single compact trigger", () => {
    const markup = renderToStaticMarkup(
      <MultiCheckedFaceted
        onChange={() => undefined}
        options={[
          { id: "paid", label: "Pago" },
          { id: "waiting-payment", label: "Aguardando pagamento" },
        ]}
        title="Pagamento"
        value={["paid", "waiting-payment"]}
      />,
    );

    expect(markup.match(/<button/g)).toHaveLength(1);
  });
});
