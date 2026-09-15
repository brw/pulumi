import { getEnv } from "~lib/env";
import { ContainerService } from "~lib/service";
import { confMount, ssdcacheMount } from "~lib/service/mounts";

import { qbittorrentService } from "../downloaders/qbittorrent";
import { plexService } from "./plex";

export const onepacerrService = new ContainerService("onepacerr", {
  image: "ghcr.io/eltharynd/onepacerr",
  mounts: [confMount("onepacerr", "/app/config"), ssdcacheMount()],
  envs: {
    LIBRARY_MEDIA_SERVER: "plex",
    PIPELINE_INCLUDE_SPECIALS: true,
    PIPELINE_PREFER_EXTENDED: true,
    PIPELINE_PREFER_ALTERNATE: true,
    LIBRARY_USE_HARDLINKS: true,
    PLEX_URL: plexService.localUrl,
    PLEX_TOKEN: getEnv("PLEX_TOKEN"),
    PLEX_LIBRARY_NAME: "TV Anime",
    TORRENT_CLIENT: "qbittorrent",
    TORRENT_URL: qbittorrentService.localUrl,
    TORRENT_USER: getEnv("USERNAME"),
    TORRENT_PASSWORD: getEnv("QBITTORRENT_PASSWORD"),
    TORRENT_CLIENT_TIMEOUT: 300,
    TORRENT_CATEGORY_FORCE: true,
    TORRENT_CATEGORY_ONCE_COMPLETED: "onepacerr-completed",
  },
});
