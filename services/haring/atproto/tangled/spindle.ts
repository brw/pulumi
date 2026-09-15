import { DnsRecord } from "@pulumi/cloudflare";
import { remote } from "@pulumi/command";
import { Image } from "@pulumi/docker-build";
import { getEnv } from "~lib/env";
import { ContainerService, defaultConnection } from "~lib/service";
import { confMount, dockerSocket, nvmeMount } from "~lib/service/mounts";
import { getLatestTangledCommit } from "~lib/util";

const spindleImage = new Image(
  "spindle",
  {
    tags: ["spindle:latest"],
    context: {
      // location: "https://tangled.org/tangled.org/knot-docker.git",
      // location: "https://tangled.org/bas.sh/knot-docker.git#fork",
      location: "https://tangled.org/bas.sh/knot-docker.git#unstable",
    },
    target: "spindle",
    buildArgs: {
      BUILDKIT_CONTEXT_KEEP_GIT_DIR: "true",
    },
    exports: [{ docker: {} }],
    push: false,
    buildOnPreview: false,
  },
  {
    replacementTrigger: await Promise.all([
      getLatestTangledCommit("https://tangled.org/tangled.org/core/commits/master"),
      getLatestTangledCommit("https://tangled.org/bas.sh/knot-docker/commits/unstable"),
    ]),
  },
);

const spindleMicrovmImages = new remote.Command(
  "spindle-images",
  {
    create: `cd /mnt/nvme1/spindle/images && nix build git+https://tangled.org/tangled.org/core#spindle-{nixos,alpine,almalinux10}-image --print-out-paths | parallel 'set image (echo {} | grep -Po "spindle-\\K.+" | string replace -- "-image" "") && rm -rf $image && cp -rL --no-preserve=all {} $image && ln -sfT $image (string replace -- "-x86_64" "" $image)' && jaq '.memoryMiB=32768 | .vcpus="16,sockets=1,cores=8,threads=2" | .volumes.[0].sizeMiB=49152 | del(.runnerConfig.extraArgs) | .runnerConfig |= (.machine |= sub("mem-merge=on";"mem-merge=off") | .cpu = "host,-x2apic,topoext=on")' *-x86_64/spec.json -i`,
    addPreviousOutputInEnv: false,
    connection: defaultConnection,
  },
  {
    replaceWith: [spindleImage],
  },
);

export const spindleService = new ContainerService("spindle", {
  localImage: spindleImage.digest,
  servicePort: 6555,
  ports: [6767],
  mounts: [
    confMount("spindle/logs", "/var/log/spindle"),
    nvmeMount("spindle/app", "/app"),
    nvmeMount("spindle/images", "/images"),
    nvmeMount("spindle/overlays", "/overlays"),
    dockerSocket,
  ],
  devices: ["/dev/kvm", "/dev/vhost-vsock", "/dev/vsock", "/dev/net/tun"].map((dev) => ({
    containerPath: dev,
    hostPath: dev,
    permissions: "r",
  })),
  envs: {
    SPINDLE_SERVER_HOSTNAME: "spindle.bas.sh",
    SPINDLE_SERVER_OWNER: getEnv("ATPROTO_DID"),
    SPINDLE_PIPELINES_WORKFLOW_TIMEOUT: "24h",
    SPINDLE_MICROVM_PIPELINES_WORKFLOW_TIMEOUT: "24h",
    SPINDLE_MICROVM_PIPELINES_IMAGE_DIR: "/images",
    SPINDLE_MICROVM_PIPELINES_OVERLAY_DIR: "/overlays",
    SPINDLE_MICROVM_PIPELINES_DEBUG_SSH_ENABLED: "false",
    SPINDLE_MICROVM_PIPELINES_DEBUG_SSH_LISTEN_ADDR: "0.0.0.0:6767",
    SPINDLE_MICROVM_PIPELINES_DEBUG_SSH_HOST: "spindle.bas.sh",
    SPINDLE_MICROVM_PIPELINES_DEBUG_SSH_GRACE_PERIOD: "1h",
    SPINDLE_NIX_CACHE_READ_URLS: "http://ncps:8501?priority=1,https://cache.nixos.org?priority=2",
    SPINDLE_NIX_CACHE_TRUSTED_PUBLIC_KEYS:
      "cache.bas.sh:HR5UV8Png8fmmG1vCPHmNHyV+lwZPjP3Sk/BjxfGOFk=,cache.nixos.org-1:6NCHdD59X431o0gWypbMrAURkbJ16ZPMQFGspcDShjY=",
    SPINDLE_NIX_CACHE_UPLOAD_URL: "http://ncps:8501/upload",
  },
  cpuShares: 512,
  capabilities: ["NET_ADMIN", "SYS_ADMIN"],
  securityOpts: ["apparmor=unconfined", "seccomp=unconfined", "label=disable"],
  privileged: true, // TODO: remove
});

const SPINDLE_MOTD = `
           ⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⡀
           ⠀⠀⠀⠀⠀⠀⠀⠀⠀⣾⠙⠻⢶⣄⡀⠀⠀⠀⢀⣤⠶⠛⠛⡇
           ⠀⠀⠀⠀⠀⠀⠀⠀⠀⢹⣇⠀⠀⣙⣿⣦⣤⣴⣿⣁⠀⠀⣸⠇
           ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠙⣡⣾⣿⣿⣿⣿⣿⣿⣿⣷⣌⠋⠀
           ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣴⣿⣷⣄⡈⢻⣿⡟⢁⣠⣾⣿⣦⠀
           ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢹⣿⣿⣿⣿⠘⣿⠃⣿⣿⣿⣿⡏⠀
           ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⠀⠈⠛⣰⠿⣆⠛⠁⠀⡀⠀⠀
           ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣼⣿⣦⠀⠘⠛⠋⠀⣴⣿⠁⠀⠀
           ⠀⠀⠀⠀⠀⠀⣀⣤⣶⣾⣿⣿⣿⣿⡇⠀⠀⠀⢸⣿⣏⠀⠀⠀
           ⠀⠀⠀⣠⣶⣿⣿⣿⣿⣿⣿⣿⣿⠿⠿⠀⠀⠀⠾⢿⣿⠀⠀⠀
           ⠀⣠⣿⣿⣿⣿⣿⣿⡿⠟⠋⣁⣠⣤⣤⡶⠶⠶⣤⣄⠈⠀⠀⠀
           ⢰⣿⣿⣮⣉⣉⣉⣤⣴⣶⣿⣿⣋⡥⠄⠀⠀⠀⠀⠉⢻⣄⠀⠀
           ⠸⣿⣿⣿⣿⣿⣿⣿⣿⣿⣟⣋⣁⣤⣀⣀⣤⣤⣤⣤⣄⣿⡄⠀
           ⠀⠙⠿⣿⣿⣿⣿⣿⣿⣿⡿⠿⠛⠋⠉⠁⠀⠀⠀⠀⠈⠛⠃⠀
           ⠀⠀⠀⠀⠉⠉⠉⠉⠉

This is a spindle server. More info at https://docs.tangled.org/spindles#spindles

Most API routes are under /xrpc/
`.slice(1);

const CADDYFILE = `
  :80 {
    respond "${SPINDLE_MOTD}" 200
  }
`;

export const spindleCaddyService = new ContainerService("spindle-web", {
  image: "caddy",
  servicePort: 80,
  hostRule: "Host(`spindle.bas.sh`) && Path(`/`)",
  hostRulePriority: 1000,
  command: ["/bin/sh", "-c", `echo '${CADDYFILE}' | caddy run --config - --adapter caddyfile`],
  middlewares: ["cors"],
  labels: {
    "traefik.http.middlewares.spindle-favicon.redirectregex.regex":
      "^https://spindle\\.bas\\.sh/favicon\\.ico$",
    "traefik.http.middlewares.spindle-favicon.redirectregex.replacement":
      "https://tranquil.bas.sh/favicon.ico",
    "traefik.http.routers.spindle-favicon.entrypoints": "https",
    "traefik.http.routers.spindle-favicon.rule": "Host(`spindle.bas.sh`) && Path(`/favicon.ico`)",
    "traefik.http.routers.spindle-favicon.middlewares": "cloudflare,spindle-favicon",
  },
});

export const spindleDnsRecord = new DnsRecord("spindle", {
  zoneId: getEnv("CLOUDFLARE_ZONE_ID"),
  name: "spindle",
  ttl: 1,
  type: "CNAME",
  content: "haring.bas.sh",
  proxied: false,
});
