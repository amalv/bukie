import { parseArgs } from "node:util";
import { persistPilot } from "../../src/db/catalog/enrichment/persist-pilot";

const { values } = parseArgs({
  options: {
    target: { type: "string" },
    "confirm-disposable": { type: "boolean" },
    apply: { type: "boolean" },
  },
});

persistPilot({
  rawTarget: values.target,
  confirmDisposable: values["confirm-disposable"] === true,
  apply: values.apply,
}).then(
  (status) => console.log(`Dune and The Hobbit — ${status}`),
  (error) => {
    console.error(error instanceof Error ? error.message : "Pilot update failed");
    process.exitCode = 1;
  },
);
