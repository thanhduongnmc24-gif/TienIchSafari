export const FILTER_LIST_CATALOG = [
  // Tích hợp sẵn (uBlock)
  {
    id: "ublock-ads",
    group: "Tích hợp sẵn",
    name: "uBlock filters – Ads",
    url: "https://ublockorigin.github.io/uAssetsCDN/filters/filters.min.txt",
    defaultEnabled: true,
    defaultRules: 38400,
  },
  {
    id: "ublock-badware",
    group: "Tích hợp sẵn",
    name: "uBlock filters – Badware risks",
    url: "https://ublockorigin.github.io/uAssetsCDN/filters/badware.min.txt",
    defaultEnabled: true,
    defaultRules: 6200,
  },
  {
    id: "ublock-privacy",
    group: "Tích hợp sẵn",
    name: "uBlock filters – Privacy",
    url: "https://ublockorigin.github.io/uAssetsCDN/filters/privacy.min.txt",
    defaultEnabled: true,
    defaultRules: 11200,
  },
  {
    id: "ublock-quick-fixes",
    group: "Tích hợp sẵn",
    name: "uBlock filters – Quick fixes",
    url: "https://ublockorigin.github.io/uAssetsCDN/filters/quick-fixes.min.txt",
    defaultEnabled: true,
    defaultRules: 1450,
  },
  {
    id: "ublock-unbreak",
    group: "Tích hợp sẵn",
    name: "uBlock filters – Unbreak",
    url: "https://ublockorigin.github.io/uAssetsCDN/filters/unbreak.min.txt",
    defaultEnabled: true,
    defaultRules: 2900,
  },
  // AdGuard DNS (SDNS)
  {
    id: "adguard-sdns",
    group: "AdGuard DNS",
    name: "AdGuard DNS filter (SDNS)",
    url: "https://adguardteam.github.io/AdGuardSDNSFilter/Filters/filter.txt",
    defaultEnabled: true,
    defaultRules: 115000,
    maxDomains: 15000,
    isDnsFilter: true,
  },
  {
    id: "adguard-sdns-popup",
    group: "AdGuard DNS",
    name: "AdGuard DNS – Popup Hosts",
    url: "https://adguardteam.github.io/AdGuardSDNSFilter/Filters/adguard_popup_filter.txt",
    defaultEnabled: true,
    defaultRules: 12000,
    maxDomains: 8000,
    isDnsFilter: true,
  },
  // Quảng cáo
  {
    id: "easylist",
    group: "Quảng cáo",
    name: "EasyList",
    url: "https://easylist.to/easylist/easylist.txt",
    defaultEnabled: true,
    defaultRules: 74500,
  },
  {
    id: "adguard-mobile",
    group: "Quảng cáo",
    name: "AdGuard – Mobile Ads",
    url: "https://filters.adtidy.org/extension/ublock/filters/11.txt",
    defaultEnabled: true,
    defaultRules: 9800,
  },
  {
    id: "adguard-base",
    group: "Quảng cáo",
    name: "AdGuard – Base Ads",
    url: "https://filters.adtidy.org/extension/ublock/filters/2_without_easylist.txt",
    defaultEnabled: false,
    defaultRules: 42000,
  },
  // Quyền riêng tư
  {
    id: "easyprivacy",
    group: "Quyền riêng tư",
    name: "EasyPrivacy",
    url: "https://easylist.to/easylist/easyprivacy.txt",
    defaultEnabled: true,
    defaultRules: 48600,
  },
  {
    id: "peter-lowe",
    group: "Quyền riêng tư",
    name: "Peter Lowe's Ad & Tracking List",
    url: "https://pgl.yoyo.org/adservers/serverlist.php?hostformat=adblockplus&showintro=0&mimetype=plaintext",
    defaultEnabled: true,
    defaultRules: 3750,
  },
  {
    id: "adguard-tracking",
    group: "Quyền riêng tư",
    name: "AdGuard – Tracking Protection",
    url: "https://filters.adtidy.org/extension/ublock/filters/3.txt",
    defaultEnabled: false,
    defaultRules: 31500,
  },
  // Phiền nhiễu & Popup
  {
    id: "ublock-annoyances-popups",
    group: "Phiền nhiễu & Popup",
    name: "uBlock filters – Annoyances (Popups)",
    url: "https://ublockorigin.github.io/uAssetsCDN/filters/annoyances-overlays.min.txt",
    defaultEnabled: true,
    defaultRules: 7900,
  },
  {
    id: "adguard-popups",
    group: "Phiền nhiễu & Popup",
    name: "AdGuard – Popups",
    url: "https://filters.adtidy.org/extension/ublock/filters/19.txt",
    defaultEnabled: false,
    defaultRules: 18400,
  },
  // Khu vực Việt Nam
  {
    id: "abpvn",
    group: "Việt Nam",
    name: "ABPVN List (Chặn quảng cáo VN)",
    url: "https://raw.githubusercontent.com/abpvn/abpvn/master/filter/abpvn_ublock.txt",
    defaultEnabled: true,
    defaultRules: 12800,
  },
];

// Core built-in blocked domains (ads, trackers, movie VAST/preroll, popunders, VN ad networks)
export const CORE_BLOCKED_DOMAINS = [
  "doubleclick.net",
  "googlesyndication.com",
  "googleadservices.com",
  "adservice.google.com",
  "pagead2.googlesyndication.com",
  "tpc.googlesyndication.com",
  "imasdk.googleapis.com",
  "2mdn.net",
  "googletagmanager.com",
  "google-analytics.com",
  "analytics.google.com",
  "adnxs.com",
  "adsrvr.org",
  "taboola.com",
  "outbrain.com",
  "mgid.com",
  "revcontent.com",
  "criteo.com",
  "criteo.net",
  "pubmatic.com",
  "rubiconproject.com",
  "openx.net",
  "casalemedia.com",
  "smartadserver.com",
  "amazon-adsystem.com",
  "moatads.com",
  "scorecardresearch.com",
  "quantserve.com",
  "zedo.com",
  "vidoomy.com",
  "teads.tv",
  "spotxchange.com",
  "springserve.com",
  // Popunder / Movie / Streaming ad networks
  "popads.net",
  "popcash.net",
  "propellerads.com",
  "propu.sh",
  "adsterra.com",
  "highcpmgate.com",
  "profitablegatecpm.com",
  "topcreativeformat.com",
  "effectivegatecpm.com",
  "exoclick.com",
  "exosrv.com",
  "exdynsrv.com",
  "syndication.exdynsrv.com",
  "realsrv.com",
  "magsrv.com",
  "tsyndicate.com",
  "juicyads.com",
  "trafficjunky.net",
  "trafficstars.com",
  "hilltopads.net",
  "clickadu.com",
  "ad-maven.com",
  "admaven.com",
  "onclickalgo.com",
  "onclkds.com",
  "pushame.com",
  "monetag.com",
  "galaksion.com",
  "adspyglass.com",
  "ero-advertising.com",
  "plugrush.com",
  "bidgear.com",
  "adskeeper.com",
  "adskeeper.co.uk",
  "vidcpm.com",
  "acscdn.com",
  "dtscout.com",
  "betteradsystem.com",
  "pushground.com",
  "richpush.co",
  "evadav.com",
  "rollerads.com",
  "a-ads.com",
  // Vietnam ad networks
  "admicro.vn",
  "vcmedia.vn",
  "eclick.vn",
  "ants.vn",
  "anthill.vn",
  "novanet.vn",
  "ambientdigitalgroup.com",
  "blueseed.tv",
  "urekamedia.com",
  "yomedia.vn",
  "polyad.net",
  "adtimaserver.vn",
  "adtima.vn",
  "adsplay.net",
  "fptad.com",
  "mc.yandex.ru",
  "connect.facebook.net",
  "ads-twitter.com",
  "analytics.tiktok.com",
  "ads.tiktok.com",
];

// High-precision cosmetic selectors for ad containers & video pre-roll overlays
export const CORE_COSMETIC_SELECTORS = [
  "ins.adsbygoogle",
  ".adsbygoogle",
  "[id^='google_ads_iframe']",
  "[id^='div-gpt-ad']",
  ".admicro-box",
  ".adm-banner",
  ".eclick-ads",
  ".mgbox",
  "[id^='M'][id*='ScriptRootC']",
  ".taboola-container",
  "#taboola-below-article-thumbnails",
  ".OUTBRAIN",
  ".ad-banner-top",
  ".ad-banner-bottom",
  ".catfish-banner",
  "#catfish",
  ".catfish",
  ".banner-catfish",
  ".floating-ads",
  ".float-ads",
  ".ads-floating",
  ".popup-ads",
  ".ad-overlay",
  ".vast-blocker",
  ".jw-ad-media-container",
  ".vjs-ad-control-bar",
  ".preroll-overlay",
  "#preroll-overlay",
  ".video-ad-overlay",
  ".player-ad-overlay",
];

export function formatRuleCount(count) {
  if (!count || count <= 0) return "0";
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M`;
  }
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}K`;
  }
  return String(count);
}

export function formatRelativeUpdateTime(timestamp) {
  if (!timestamp) {
    return "Dùng bộ lọc tích hợp sẵn";
  }
  const diffMs = Math.max(0, Date.now() - timestamp);
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Vừa cập nhật";
  if (diffMin < 60) return `Cập nhật ${diffMin} phút trước`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Cập nhật ${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  return `Cập nhật ${diffDays} ngày trước`;
}

export function parseFilterListText(
  rawText,
  limits = { maxDomains: 4500, maxCosmetic: 350, maxWhitelist: 1000, maxWildcards: 120 }
) {
  const maxDomains = limits.maxDomains || 4500;
  const maxCosmetic = limits.maxCosmetic || 350;
  const maxWhitelist = limits.maxWhitelist || 1000;
  const maxWildcards = limits.maxWildcards || 120;

  const lines = (rawText || "").split(/\r?\n/);
  const blockedDomains = [];
  const wildcardDomains = [];
  const whitelistDomains = [];
  const exactWhitelistHosts = [];
  const wildcardWhitelistDomains = [];
  const cosmeticSelectors = [];
  let totalRuleCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith("!") || line.startsWith("[") || line.startsWith("# ")) {
      continue;
    }

    totalRuleCount += 1;

    if (line.includes("$badfilter") || line.includes("$elemhide")) {
      continue;
    }

    // Subdomain whitelist: @@||domain.com^ or @@||domain.com^|
    if (line.startsWith("@@||")) {
      const m = line.match(/^@@\|\|([a-z0-9.-]+\.[a-z]{2,})(?:\^\|?(?:\$.*)?)?$/i);
      if (m) {
        if (whitelistDomains.length < maxWhitelist) {
          whitelistDomains.push(m[1].toLowerCase());
        }
        continue;
      }
      const mw = line.match(/^@@\|\|([a-z0-9.*-]+\.[a-z]{2,})(?:\^\|?(?:\$.*)?)?$/i);
      if (mw && mw[1].includes("*") && wildcardWhitelistDomains.length < maxWildcards) {
        wildcardWhitelistDomains.push(mw[1].toLowerCase());
      }
      continue;
    }

    // Exact-host whitelist used by AdGuardSDNSFilter: @@|api.taboola.com^|
    if (line.startsWith("@@|")) {
      const m = line.match(/^@@\|([a-z0-9.-]+\.[a-z]{2,})(?:\^\|?(?:\$.*)?)?$/i);
      if (m && exactWhitelistHosts.length < maxWhitelist) {
        exactWhitelistHosts.push(m[1].toLowerCase());
      }
      continue;
    }

    // Domain blocking rules: ||domain.com^, ||domain.com^|, ||domain.com^$dnsrewrite=...
    if (line.startsWith("||")) {
      const m = line.match(/^\|\|([a-z0-9.-]+\.[a-z]{2,})\^\|?(?:\$.*)?$/i);
      if (m) {
        if (blockedDomains.length < maxDomains) {
          blockedDomains.push(m[1].toLowerCase());
        }
        continue;
      }
      // Wildcard domain rules: ||mobileanalytics.*.amazonaws.com^
      const mw = line.match(/^\|\|([a-z0-9.*-]+\.[a-z]{2,})\^\|?(?:\$.*)?$/i);
      if (mw && mw[1].includes("*") && wildcardDomains.length < maxWildcards) {
        wildcardDomains.push(mw[1].toLowerCase());
      }
      continue;
    }

    if (line.startsWith("0.0.0.0 ") || line.startsWith("127.0.0.1 ")) {
      const parts = line.split(/\s+/);
      if (parts[1] && parts[1].includes(".") && blockedDomains.length < maxDomains) {
        blockedDomains.push(parts[1].toLowerCase());
      }
      continue;
    }

    if (
      line.startsWith("##") &&
      !line.startsWith("##+js") &&
      !line.includes(":has(") &&
      !line.includes(":xpath(")
    ) {
      const sel = line.slice(2).trim();
      if (sel && sel.length <= 80 && cosmeticSelectors.length < maxCosmetic) {
        cosmeticSelectors.push(sel);
      }
    }
  }

  return {
    totalRuleCount,
    blockedDomains,
    wildcardDomains,
    whitelistDomains,
    exactWhitelistHosts,
    wildcardWhitelistDomains,
    cosmeticSelectors,
  };
}

export function parseCustomFilters(rawText) {
  const lines = (rawText || "").split(/\r?\n/);
  const blockedDomains = [];
  const wildcardDomains = [];
  const whitelistDomains = [];
  const exactWhitelistHosts = [];
  const cosmeticSelectors = [];
  let count = 0;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("!") || line.startsWith("# ")) {
      continue;
    }
    count += 1;

    if (line.startsWith("@@||")) {
      const m = line.match(/^@@\|\|([a-z0-9.-]+\.[a-z]{2,})/i);
      if (m) whitelistDomains.push(m[1].toLowerCase());
    } else if (line.startsWith("@@|")) {
      const m = line.match(/^@@\|([a-z0-9.-]+\.[a-z]{2,})/i);
      if (m) exactWhitelistHosts.push(m[1].toLowerCase());
    } else if (line.startsWith("@@")) {
      const d = line.slice(2).replace(/^https?:\/\//i, "").split("/")[0].toLowerCase();
      if (d.includes(".")) whitelistDomains.push(d);
    } else if (line.startsWith("||")) {
      const m = line.match(/^\|\|([a-z0-9.-]+\.[a-z]{2,})/i);
      if (m) {
        blockedDomains.push(m[1].toLowerCase());
      } else {
        const mw = line.match(/^\|\|([a-z0-9.*-]+\.[a-z]{2,})/i);
        if (mw && mw[1].includes("*")) {
          wildcardDomains.push(mw[1].toLowerCase());
        }
      }
    } else if (line.startsWith("##")) {
      const sel = line.slice(2).trim();
      if (sel) cosmeticSelectors.push(sel);
    } else if (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(line)) {
      blockedDomains.push(line.toLowerCase());
    }
  }

  return {
    count,
    blockedDomains,
    wildcardDomains,
    whitelistDomains,
    exactWhitelistHosts,
    cosmeticSelectors,
  };
}

export async function fetchAndUpdateFilterLists(enabledIds) {
  // Prioritize DNS filter lists first so AdGuard SDNS gets full domain capacity
  const targets = FILTER_LIST_CATALOG.filter((item) => enabledIds.includes(item.id)).sort(
    (a, b) => (b.isDnsFilter ? 1 : 0) - (a.isDnsFilter ? 1 : 0)
  );

  const perListRuleCounts = {};
  const mergedDomains = new Set();
  const mergedWildcardDomains = new Set();
  const mergedWhitelist = new Set();
  const mergedExactWhitelist = new Set();
  const mergedWildcardWhitelist = new Set();
  const mergedCosmetic = new Set();
  let successCount = 0;

  await Promise.all(
    targets.map(async (list) => {
      const controller = new AbortController();
      const timeoutMs = list.isDnsFilter ? 18000 : 12000;
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(list.url, { signal: controller.signal });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const text = await res.text();
        const parsed = parseFilterListText(text, {
          maxDomains: list.maxDomains || 1800,
          maxCosmetic: list.isDnsFilter ? 0 : 80,
          maxWhitelist: list.isDnsFilter ? 1200 : 400,
          maxWildcards: 120,
        });
        perListRuleCounts[list.id] = parsed.totalRuleCount || list.defaultRules;
        parsed.blockedDomains.forEach((d) => {
          if (mergedDomains.size < 35000) mergedDomains.add(d);
        });
        parsed.wildcardDomains.forEach((w) => {
          if (mergedWildcardDomains.size < 200) mergedWildcardDomains.add(w);
        });
        parsed.whitelistDomains.forEach((d) => {
          if (mergedWhitelist.size < 2000) mergedWhitelist.add(d);
        });
        parsed.exactWhitelistHosts.forEach((h) => {
          if (mergedExactWhitelist.size < 500) mergedExactWhitelist.add(h);
        });
        parsed.wildcardWhitelistDomains.forEach((w) => {
          if (mergedWildcardWhitelist.size < 100) mergedWildcardWhitelist.add(w);
        });
        parsed.cosmeticSelectors.forEach((s) => {
          if (mergedCosmetic.size < 400) mergedCosmetic.add(s);
        });
        successCount += 1;
      } catch (_err) {
        perListRuleCounts[list.id] = list.defaultRules;
      } finally {
        clearTimeout(timer);
      }
    })
  );

  return {
    successCount,
    totalAttempted: targets.length,
    updatedAt: Date.now(),
    perListRuleCounts,
    blockedDomains: Array.from(mergedDomains),
    wildcardDomains: Array.from(mergedWildcardDomains),
    whitelistDomains: Array.from(mergedWhitelist),
    exactWhitelistHosts: Array.from(mergedExactWhitelist),
    wildcardWhitelistDomains: Array.from(mergedWildcardWhitelist),
    cosmeticSelectors: Array.from(mergedCosmetic),
  };
}
