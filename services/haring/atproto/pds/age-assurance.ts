import { ContainerService } from "~lib/service";

const CADDYFILE = `
  :80 {
    handle /xrpc/app.bsky.ageassurance.getState {
      respond {"state":{"lastInitiatedAt":"2025-07-14T14:22:43.912Z","status":"assured","access":"full"},"metadata":{"accountCreatedAt":"2022-11-17T00:35:16.391Z"}} 200
    }
  }
`;

export const ageAssuranceCaddyService = new ContainerService("caddy-age-assurance", {
  image: "caddy",
  servicePort: 80,
  hostRule:
    "(Host(`pds.bas.sh`) || Host(`pegasus.bas.sh`)) && Path(`/xrpc/app.bsky.ageassurance.getState`)",
  hostRulePriority: 1000,
  command: ["/bin/sh", "-c", `echo '${CADDYFILE}' | caddy run --config - --adapter caddyfile`],
  middlewares: ["cors"],
});
