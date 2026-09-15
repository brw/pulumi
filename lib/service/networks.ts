import { Network } from "@pulumi/docker";
import type { NetworkIpamConfig } from "@pulumi/docker/types/input";
import type { UnwrappedArray } from "@pulumi/pulumi";

import { haringDockerProvider } from "./providers";

export const IPAM_CONFIGS = [
  {
    gateway: "2001:db8::1",
    subnet: "2001:db8::/64",
  },
  {
    auxAddress: {},
    gateway: "172.18.0.1",
    ipRange: "",
    subnet: "172.18.0.0/16",
  },
] satisfies UnwrappedArray<NetworkIpamConfig>;

export const defaultNetwork = new Network(
  "haring",
  {
    name: "haring",
    driver: "bridge",
    options: {
      // "com.docker.network.bridge.gateway_mode_ipv6": "routed",
      "com.docker.network.bridge.host_binding_ipv4": "0.0.0.0",
      // "com.docker.network.driver.mtu": "1468",
    },
    ipv6: true,
    ipamConfigs: IPAM_CONFIGS,
  },
  { provider: haringDockerProvider },
);
