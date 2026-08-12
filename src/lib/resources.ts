const privateHost = /^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?)$/i;

export function safeExternalUrl(value: string) {
  try {
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || privateHost.test(url.hostname))
      return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 70) || "resource"
  );
}

export function resourceTypeLabel(type: string) {
  return type
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function normalizeResourceThumbnailUrl(value?: string | null) {
  if (!value) return "";
  return value.replace(/\/tr%3A([^/]+)/gi, (_, transform: string) => `/tr:${transform.replace(/%2C/gi, ",")}`);
}

export function resourceSourceLabel(source: string) {
  if (source === "BIBLEPROJECT") return "BibleProject";
  if (source === "GLORY_TO_GOD") return "Glory to God Ministries";
  return "Official source";
}

export function resourceActionLabel(type: string, source: string) {
  if (type === "BOOK") return "Open PDF";
  const suffix = source === "BIBLEPROJECT" ? " on BibleProject" : "";
  if (type === "VIDEO") return `Watch${suffix}`;
  if (type === "PODCAST") return `Listen${suffix}`;
  if (type === "ARTICLE") return `Read${suffix}`;
  return "Open official source";
}

export function isAllowedResourceHost(value: string, source: string) {
  const safe = safeExternalUrl(value);
  if (!safe) return false;
  const host = new URL(safe).hostname.toLowerCase();
  if (source === "BIBLEPROJECT") return host === "bibleproject.com" || host.endsWith(".bibleproject.com");
  if (source === "GLORY_TO_GOD") return host === "glorytogod.org" || host.endsWith(".glorytogod.org");
  return true;
}

export function isAllowedThumbnailHost(value: string, source: string) {
  const safe = safeExternalUrl(value);
  if (!safe) return false;
  const host = new URL(safe).hostname.toLowerCase();
  if (source === "BIBLEPROJECT") return host === "ik.imagekit.io" || host.endsWith(".bibleproject.com");
  if (source === "GLORY_TO_GOD")
    return host === "glorytogod.org" || host === "data.glorytogod.org" || host.endsWith(".glorytogod.org");
  return true;
}

export function resourceEmbedUrl(value: string) {
  const safe = safeExternalUrl(value);
  if (!safe) return null;
  const url = new URL(safe);
  if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)) {
    const id =
      url.pathname === "/watch"
        ? url.searchParams.get("v")
        : url.pathname.startsWith("/shorts/")
          ? url.pathname.split("/")[2]
          : null;
    if (id && /^[\w-]{6,20}$/.test(id)) return { kind: "YouTube", url: `https://www.youtube-nocookie.com/embed/${id}` };
  }
  if (url.hostname === "youtu.be") {
    const id = url.pathname.slice(1);
    if (/^[\w-]{6,20}$/.test(id)) return { kind: "YouTube", url: `https://www.youtube-nocookie.com/embed/${id}` };
  }
  if (url.hostname === "open.spotify.com") {
    const match = url.pathname.match(/^\/(episode|show)\/([A-Za-z0-9]+)$/);
    if (match) return { kind: "Spotify", url: `https://open.spotify.com/embed/${match[1]}/${match[2]}` };
  }
  return null;
}
