import {
  CORE_BLOCKED_DOMAINS,
  CORE_COSMETIC_SELECTORS,
} from "./filterLists";
import {
  ADGUARD_SDNS_BLOCKED_DOMAINS,
  ADGUARD_SDNS_WILDCARD_DOMAINS,
  ADGUARD_SDNS_PATH_RULES,
  ADGUARD_SDNS_WHITELIST_DOMAINS,
  ADGUARD_SDNS_EXACT_WHITELIST_HOSTS,
  ADGUARD_SDNS_WILDCARD_WHITELIST_DOMAINS,
} from "./adguardSdnsBuiltIn";

export function extractHostname(url) {
  if (!url || typeof url !== "string") return "";
  try {
    const cleaned = url.trim();
    if (!/^https?:\/\//i.test(cleaned)) {
      return "";
    }
    const afterProto = cleaned.replace(/^https?:\/\//i, "");
    const hostPort = afterProto.split(/[/?#]/)[0];
    return hostPort.split(":")[0].toLowerCase();
  } catch (_e) {
    return "";
  }
}

export function isDomainInSet(hostname, domainSet) {
  if (!hostname || !domainSet || domainSet.size === 0) return false;
  let current = hostname.toLowerCase();
  while (current) {
    if (domainSet.has(current)) return true;
    const dotIndex = current.indexOf(".");
    if (dotIndex === -1) break;
    current = current.slice(dotIndex + 1);
  }
  return false;
}

function compileWildcardDomainRegex(pattern) {
  try {
    const escaped = String(pattern || "")
      .trim()
      .toLowerCase()
      .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\*/g, "[^/]*");
    if (!escaped) return null;
    return new RegExp(`(^|\\.)${escaped}$`, "i");
  } catch (_e) {
    return null;
  }
}

function matchesAnyRegex(hostname, regexList) {
  if (!hostname || !regexList || regexList.length === 0) return false;
  for (let i = 0; i < regexList.length; i++) {
    if (regexList[i].test(hostname)) return true;
  }
  return false;
}

function matchesAnyPathRule(url, pathRules) {
  if (!url || !pathRules || pathRules.length === 0) return false;
  const lower = url.toLowerCase().replace(/^https?:\/\//, "");
  for (let i = 0; i < pathRules.length; i++) {
    const rule = pathRules[i];
    if (lower.startsWith(rule) || lower.includes(`.${rule}`)) {
      return true;
    }
  }
  return false;
}

export function buildActiveRuleBundle({
  adguardSdnsEnabled = true,
  remoteDomains = [],
  remoteWildcardDomains = [],
  remoteWhitelist = [],
  remoteExactWhitelist = [],
  remoteWildcardWhitelist = [],
  remoteCosmetic = [],
  customParsed = {
    blockedDomains: [],
    wildcardDomains: [],
    whitelistDomains: [],
    exactWhitelistHosts: [],
    cosmeticSelectors: [],
  },
}) {
  const blockedSet = new Set(CORE_BLOCKED_DOMAINS);
  const wildcardSet = new Set();
  const pathRuleSet = new Set();
  const whitelistSet = new Set();
  const exactWhitelistSet = new Set();
  const wildcardWhitelistSet = new Set();

  if (adguardSdnsEnabled) {
    for (let i = 0; i < ADGUARD_SDNS_BLOCKED_DOMAINS.length; i++) {
      blockedSet.add(ADGUARD_SDNS_BLOCKED_DOMAINS[i]);
    }
    for (let i = 0; i < ADGUARD_SDNS_WILDCARD_DOMAINS.length; i++) {
      wildcardSet.add(ADGUARD_SDNS_WILDCARD_DOMAINS[i]);
    }
    for (let i = 0; i < ADGUARD_SDNS_PATH_RULES.length; i++) {
      pathRuleSet.add(ADGUARD_SDNS_PATH_RULES[i]);
    }
    for (let i = 0; i < ADGUARD_SDNS_WHITELIST_DOMAINS.length; i++) {
      whitelistSet.add(ADGUARD_SDNS_WHITELIST_DOMAINS[i]);
    }
    for (let i = 0; i < ADGUARD_SDNS_EXACT_WHITELIST_HOSTS.length; i++) {
      exactWhitelistSet.add(ADGUARD_SDNS_EXACT_WHITELIST_HOSTS[i]);
    }
    for (let i = 0; i < ADGUARD_SDNS_WILDCARD_WHITELIST_DOMAINS.length; i++) {
      wildcardWhitelistSet.add(ADGUARD_SDNS_WILDCARD_WHITELIST_DOMAINS[i]);
    }
  }

  for (let i = 0; i < remoteDomains.length; i++) {
    blockedSet.add(remoteDomains[i]);
  }
  for (let i = 0; i < (customParsed.blockedDomains || []).length; i++) {
    blockedSet.add(customParsed.blockedDomains[i]);
  }

  for (let i = 0; i < remoteWildcardDomains.length; i++) {
    wildcardSet.add(remoteWildcardDomains[i]);
  }
  for (let i = 0; i < (customParsed.wildcardDomains || []).length; i++) {
    wildcardSet.add(customParsed.wildcardDomains[i]);
  }

  for (let i = 0; i < remoteWhitelist.length; i++) {
    whitelistSet.add(remoteWhitelist[i]);
  }
  for (let i = 0; i < (customParsed.whitelistDomains || []).length; i++) {
    whitelistSet.add(customParsed.whitelistDomains[i]);
  }

  for (let i = 0; i < remoteExactWhitelist.length; i++) {
    exactWhitelistSet.add(remoteExactWhitelist[i]);
  }
  for (let i = 0; i < (customParsed.exactWhitelistHosts || []).length; i++) {
    exactWhitelistSet.add(customParsed.exactWhitelistHosts[i]);
  }

  for (let i = 0; i < remoteWildcardWhitelist.length; i++) {
    wildcardWhitelistSet.add(remoteWildcardWhitelist[i]);
  }

  const cosmeticSet = new Set(CORE_COSMETIC_SELECTORS);
  for (let i = 0; i < remoteCosmetic.length; i++) {
    cosmeticSet.add(remoteCosmetic[i]);
  }
  for (let i = 0; i < (customParsed.cosmeticSelectors || []).length; i++) {
    cosmeticSet.add(customParsed.cosmeticSelectors[i]);
  }

  const wildcardArray = Array.from(wildcardSet);
  const wildcardWhitelistArray = Array.from(wildcardWhitelistSet);
  const pathRulesArray = Array.from(pathRuleSet);

  const wildcardRegexes = wildcardArray
    .map(compileWildcardDomainRegex)
    .filter(Boolean);
  const wildcardWhitelistRegexes = wildcardWhitelistArray
    .map(compileWildcardDomainRegex)
    .filter(Boolean);

  return {
    blockedSet,
    wildcardSet,
    wildcardRegexes,
    pathRulesArray,
    whitelistSet,
    exactWhitelistSet,
    wildcardWhitelistRegexes,
    blockedArray: Array.from(blockedSet),
    wildcardArray,
    whitelistArray: Array.from(whitelistSet),
    exactWhitelistArray: Array.from(exactWhitelistSet),
    wildcardWhitelistArray,
    cosmeticArray: Array.from(cosmeticSet),
  };
}

function isHostWhitelisted(hostname, ruleBundle) {
  if (!hostname || !ruleBundle) return false;
  const lower = hostname.toLowerCase();
  if (ruleBundle.exactWhitelistSet && ruleBundle.exactWhitelistSet.has(lower)) {
    return true;
  }
  if (isDomainInSet(lower, ruleBundle.whitelistSet)) {
    return true;
  }
  if (matchesAnyRegex(lower, ruleBundle.wildcardWhitelistRegexes)) {
    return true;
  }
  return false;
}

export function shouldBlockNavigationUrl(url, currentHost, config, ruleBundle) {
  if (!config.enabled) return false;
  if (!url) return false;

  if (url === "about:blank") {
    return Boolean(config.blockRedirectsAndClickjack);
  }

  const targetHost = extractHostname(url);
  if (!targetHost) return false;

  if (isHostWhitelisted(currentHost, ruleBundle)) {
    return false;
  }
  if (isHostWhitelisted(targetHost, ruleBundle)) {
    return false;
  }

  if (isDomainInSet(targetHost, ruleBundle.blockedSet)) {
    return true;
  }
  if (matchesAnyRegex(targetHost, ruleBundle.wildcardRegexes)) {
    return true;
  }
  if (matchesAnyPathRule(url, ruleBundle.pathRulesArray)) {
    return true;
  }

  return false;
}

export function getAdBlockInjectedJS(config, ruleBundle) {
  const payload = {
    enabled: Boolean(config.enabled),
    blockRedirectsAndClickjack: Boolean(config.blockRedirectsAndClickjack),
    collapseAdSpaces: Boolean(config.collapseAdSpaces),
    blockPopupsAndSticky: Boolean(config.blockPopupsAndSticky),
    blockedDomains: ruleBundle ? ruleBundle.blockedArray : CORE_BLOCKED_DOMAINS,
    wildcardDomains: ruleBundle ? ruleBundle.wildcardArray : [],
    pathRules: ruleBundle ? ruleBundle.pathRulesArray : [],
    whitelistDomains: ruleBundle ? ruleBundle.whitelistArray : [],
    exactWhitelistHosts: ruleBundle ? ruleBundle.exactWhitelistArray : [],
    wildcardWhitelistDomains: ruleBundle ? ruleBundle.wildcardWhitelistArray : [],
    cosmeticSelectors: ruleBundle ? ruleBundle.cosmeticArray : CORE_COSMETIC_SELECTORS,
  };

  const serialized = JSON.stringify(payload);

  return `
    (function() {
      var CFG = ${serialized};
      window.__SAFARI2_ADBLOCK_CFG__ = CFG;

      function toSet(arr) {
        var s = Object.create(null);
        if (!arr) return s;
        for (var i = 0; i < arr.length; i++) {
          s[arr[i]] = 1;
        }
        return s;
      }

      function toWildcardRegexList(arr) {
        var out = [];
        if (!arr) return out;
        for (var i = 0; i < arr.length; i++) {
          try {
            var escaped = String(arr[i] || "")
              .trim()
              .toLowerCase()
              .replace(/[.+?^$()|[\\]\\\\{}]/g, "\\\\$&")
              .replace(/\\*/g, "[^/]*");
            if (escaped) {
              out.push(new RegExp("(^|\\\\.)" + escaped + "$", "i"));
            }
          } catch (e) {}
        }
        return out;
      }

      window.__SAFARI2_BLOCKED_SET__ = toSet(CFG.blockedDomains);
      window.__SAFARI2_WILDCARD_BLOCK_RE__ = toWildcardRegexList(CFG.wildcardDomains);
      window.__SAFARI2_PATH_RULES__ = CFG.pathRules || [];
      window.__SAFARI2_WHITELIST_SET__ = toSet(CFG.whitelistDomains);
      window.__SAFARI2_EXACT_WHITELIST_SET__ = toSet(CFG.exactWhitelistHosts);
      window.__SAFARI2_WILDCARD_WHITELIST_RE__ = toWildcardRegexList(CFG.wildcardWhitelistDomains);

      var VAST_URL_RE = /(\\/vast(\\.xml|\\?|$)|\\/vmap|\\/vpaid|preroll|midroll|adtag|adserver|pubads\\.g\\.doubleclick|imasdk\\.googleapis|syndication\\.exdynsrv|realsrv\\.com|magsrv\\.com|tsyndicate\\.com|vast_url|vastTag)/i;
      var SKIP_TEXT_RE = /^(bỏ qua(\\s+quảng cáo)?(\\s+sau.*)?|skip\\s*ad(s)?|skip\\s+in\\s*\\d+|đóng\\s+quảng cáo|tắt\\s+quảng cáo|skip\\s*»?|»\\s*skip)/i;
      var COUNTDOWN_AD_RE = /(bỏ qua sau\\s*\\d+|quảng cáo sẽ kết thúc|skip\\s+ad\\s+in\\s*\\d+|skip\\s+in\\s*\\d+s?|advertisement\\s*\\d+|đang phát quảng cáo)/i;

      function getHost(urlStr) {
        try {
          if (!urlStr || typeof urlStr !== "string") return "";
          if (urlStr.indexOf("//") === 0) urlStr = window.location.protocol + urlStr;
          var u = new URL(urlStr, window.location.href);
          return (u.hostname || "").toLowerCase();
        } catch (e) {
          return "";
        }
      }

      function hostInMap(host, map) {
        if (!host || !map) return false;
        var cur = host;
        while (cur) {
          if (map[cur]) return true;
          var idx = cur.indexOf(".");
          if (idx === -1) break;
          cur = cur.slice(idx + 1);
        }
        return false;
      }

      function hostMatchesRegexList(host, list) {
        if (!host || !list || list.length === 0) return false;
        for (var i = 0; i < list.length; i++) {
          if (list[i].test(host)) return true;
        }
        return false;
      }

      function urlMatchesPathRules(urlStr) {
        var rules = window.__SAFARI2_PATH_RULES__;
        if (!urlStr || !rules || rules.length === 0) return false;
        var cleaned = String(urlStr).toLowerCase().replace(/^https?:\\/\\//, "");
        for (var i = 0; i < rules.length; i++) {
          var r = rules[i];
          if (cleaned.indexOf(r) === 0 || cleaned.indexOf("." + r) !== -1) {
            return true;
          }
        }
        return false;
      }

      function isHostWhitelisted(host) {
        if (!host) return false;
        if (window.__SAFARI2_EXACT_WHITELIST_SET__ && window.__SAFARI2_EXACT_WHITELIST_SET__[host]) {
          return true;
        }
        if (hostInMap(host, window.__SAFARI2_WHITELIST_SET__)) {
          return true;
        }
        if (hostMatchesRegexList(host, window.__SAFARI2_WILDCARD_WHITELIST_RE__)) {
          return true;
        }
        return false;
      }

      function isSiteWhitelisted() {
        var host = (window.location.hostname || "").toLowerCase();
        return isHostWhitelisted(host);
      }

      function isVastUrl(urlStr) {
        if (!urlStr || typeof urlStr !== "string") return false;
        return VAST_URL_RE.test(urlStr);
      }

      function isBlockedUrl(urlStr) {
        var cfg = window.__SAFARI2_ADBLOCK_CFG__;
        if (!cfg || !cfg.enabled || isSiteWhitelisted()) return false;
        if (!urlStr || typeof urlStr !== "string") return false;
        if (isVastUrl(urlStr)) return true;
        var host = getHost(urlStr);
        if (!host) return false;
        if (isHostWhitelisted(host)) return false;
        if (hostInMap(host, window.__SAFARI2_BLOCKED_SET__)) return true;
        if (hostMatchesRegexList(host, window.__SAFARI2_WILDCARD_BLOCK_RE__)) return true;
        if (urlMatchesPathRules(urlStr)) return true;
        return false;
      }

      var pendingReport = 0;
      var reportTimer = null;
      function reportBlocked(n) {
        pendingReport += (n || 1);
        if (reportTimer) return;
        reportTimer = setTimeout(function() {
          var count = pendingReport;
          pendingReport = 0;
          reportTimer = null;
          try {
            if (window.ReactNativeWebView && count > 0) {
              window.ReactNativeWebView.postMessage(
                JSON.stringify({ type: "AD_BLOCKED", count: count })
              );
            }
          } catch (e) {}
        }, 250);
      }

      function applyCosmeticStyle() {
        var styleId = "__safari2_adblock_cosmetic__";
        var existing = document.getElementById(styleId);
        var cfg = window.__SAFARI2_ADBLOCK_CFG__;
        if (!cfg || !cfg.enabled || !cfg.collapseAdSpaces || isSiteWhitelisted()) {
          if (existing && existing.parentNode) {
            existing.parentNode.removeChild(existing);
          }
          return;
        }
        var selectors = cfg.cosmeticSelectors || [];
        if (selectors.length === 0) return;
        var css = selectors.join(", ") + " { display: none !important; height: 0 !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; visibility: hidden !important; }";
        if (!existing) {
          existing = document.createElement("style");
          existing.id = styleId;
          (document.head || document.documentElement).appendChild(existing);
        }
        if (existing.textContent !== css) {
          existing.textContent = css;
        }
      }

      function isProtectedElement(el) {
        if (!el || el.nodeType !== 1) return true;
        var tag = el.tagName ? el.tagName.toLowerCase() : "";
        if (tag === "html" || tag === "body" || tag === "main" || tag === "article" || tag === "video" || tag === "header" || tag === "nav") {
          return true;
        }
        if (el.querySelector && el.querySelector("main, article")) {
          return true;
        }
        return false;
      }

      // Kill 5-second skip ads, pre-roll video ads & countdown overlays on movie sites
      function killVideoAndSkipAds() {
        var cfg = window.__SAFARI2_ADBLOCK_CFG__;
        if (!cfg || !cfg.enabled || isSiteWhitelisted()) return;

        // A. Auto-unlock & click "Bỏ qua quảng cáo" / "Skip Ad" buttons immediately
        var skipSelectors = [
          ".skip-ad",
          ".skip-ads",
          ".btn-skip",
          "#skip-ad",
          "#btn-skip",
          ".vast-skip-button",
          ".jw-skip",
          ".ytp-ad-skip-button",
          ".ytp-skip-ad-button",
          ".videoAdUiSkipButton",
          "[class*='skip-ad']",
          "[class*='skipAd']",
          "[id*='skip_ad']",
          "[id*='skip-ad']",
          "[class*='btn-skip']"
        ];

        var skipNodes = document.querySelectorAll(skipSelectors.join(", "));
        for (var s = 0; s < skipNodes.length; s++) {
          var btn = skipNodes[s];
          if (!btn || (btn.dataset && btn.dataset.s2Skipped === "1")) continue;
          var cs = window.getComputedStyle(btn);
          if (cs && cs.display === "none") continue;
          try {
            btn.removeAttribute("disabled");
            btn.disabled = false;
            btn.style.pointerEvents = "auto";
            btn.style.opacity = "1";
            btn.click();
            btn.dataset.s2Skipped = "1";
            reportBlocked(1);
          } catch (e) {}
        }

        // B. Text-based scan for Vietnamese / English 5s skip buttons & countdown overlays
        var clickables = document.querySelectorAll("button, a, div, span");
        var maxScan = Math.min(clickables.length, 400);
        for (var k = 0; k < maxScan; k++) {
          var node = clickables[k];
          if (!node || (node.dataset && node.dataset.s2Skipped === "1")) continue;
          if (node.children && node.children.length > 3) continue;
          var txt = (node.innerText || node.textContent || "").trim();
          if (!txt || txt.length > 48) continue;

          if (SKIP_TEXT_RE.test(txt)) {
            var ncs = window.getComputedStyle(node);
            if (!ncs || ncs.display === "none" || ncs.visibility === "hidden") continue;
            try {
              node.removeAttribute("disabled");
              node.disabled = false;
              node.style.pointerEvents = "auto";
              node.click();
              node.dataset.s2Skipped = "1";
              reportBlocked(1);
            } catch (e) {}
          } else if (cfg.blockPopupsAndSticky && COUNTDOWN_AD_RE.test(txt)) {
            // Walk up to find the ad overlay wrapper covering the player (never hide body/main)
            var wrapper = node;
            for (var up = 0; up < 4; up++) {
              if (!wrapper.parentElement || isProtectedElement(wrapper.parentElement)) break;
              var pcs = window.getComputedStyle(wrapper.parentElement);
              if (pcs && (pcs.position === "absolute" || pcs.position === "fixed")) {
                wrapper = wrapper.parentElement;
              } else {
                break;
              }
            }
            if (!isProtectedElement(wrapper) && (!wrapper.querySelector || !wrapper.querySelector("video:not([data-s2-ad='1'])"))) {
              wrapper.dataset.s2Skipped = "1";
              wrapper.style.setProperty("display", "none", "important");
              reportBlocked(1);
            }
          }
        }

        // C. Fast-forward / end pre-roll ad <video> elements inside ad containers
        var videos = document.querySelectorAll("video");
        for (var v = 0; v < videos.length; v++) {
          var vid = videos[v];
          var vSrc = vid.currentSrc || vid.getAttribute("src") || "";
          var inAdContainer = Boolean(
            vid.closest &&
              vid.closest(".jw-flag-ads, .vjs-ad-playing, .ad-showing, .vast-container, .preroll-container, [class*='video-ad'], [class*='preroll'], [id*='preroll']")
          );
          if (inAdContainer || (vSrc && isBlockedUrl(vSrc))) {
            vid.dataset.s2Ad = "1";
            try {
              vid.muted = true;
              if (isFinite(vid.duration) && vid.duration > 0 && vid.currentTime < vid.duration - 0.2) {
                vid.currentTime = vid.duration;
              }
              vid.dispatchEvent(new Event("ended"));
              reportBlocked(1);
            } catch (e) {}
          }
        }
      }

      function cleanDomAds() {
        var cfg = window.__SAFARI2_ADBLOCK_CFG__;
        if (!cfg || !cfg.enabled || isSiteWhitelisted()) return;

        // 1. Block ad iframes & collapse their empty wrappers accurately
        var iframes = document.querySelectorAll("iframe");
        for (var i = 0; i < iframes.length; i++) {
          var fr = iframes[i];
          if (fr.dataset && fr.dataset.s2Checked === "1") continue;
          var src = fr.getAttribute("src") || fr.getAttribute("data-src") || "";
          if (src && isBlockedUrl(src)) {
            fr.dataset.s2Checked = "1";
            fr.style.setProperty("display", "none", "important");
            fr.style.setProperty("height", "0px", "important");
            reportBlocked(1);

            if (cfg.collapseAdSpaces && fr.parentElement && !isProtectedElement(fr.parentElement)) {
              var parent = fr.parentElement;
              var textLen = (parent.innerText || "").trim().length;
              var imgs = parent.querySelectorAll("img").length;
              if (textLen < 20 && imgs === 0) {
                parent.style.setProperty("display", "none", "important");
                parent.style.setProperty("min-height", "0px", "important");
                parent.style.setProperty("height", "0px", "important");
              }
            }
          }
        }

        // 2. Kill video pre-roll / 5s skip ads
        if (cfg.blockPopupsAndSticky || cfg.blockRedirectsAndClickjack) {
          killVideoAndSkipAds();
        }

        // 3. Shield 3: Block popups, GIF/betting floating banners, catfish bars & fake overlays
        if (cfg.blockPopupsAndSticky) {
          var vw = window.innerWidth || 390;
          var vh = window.innerHeight || 844;
          var candidates = document.querySelectorAll("div, section, aside, a, ins");
          var limit = Math.min(candidates.length, 350);

          for (var j = 0; j < limit; j++) {
            var el = candidates[j];
            if (!el || (el.dataset && el.dataset.s2Hidden === "1") || isProtectedElement(el)) {
              continue;
            }
            if (el.querySelector && el.querySelector("video")) {
              continue;
            }
            var cs = window.getComputedStyle(el);
            if (!cs || cs.display === "none" || cs.visibility === "hidden") continue;

            var pos = cs.position;
            if (pos !== "fixed" && pos !== "sticky") continue;

            var zIndex = parseInt(cs.zIndex, 10) || 0;
            var rect = el.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) continue;

            var clsId = ((el.className || "") + " " + (el.id || "")).toLowerCase();
            var hasCatfishHint = /(catfish|float-ad|floating-ad|popup-ad|banner-ad|ads-fixed|sticky-ad|qc-|quangcao|nhacai|bet-banner)/.test(clsId);

            var gifImg = el.querySelector ? el.querySelector("img[src*='.gif'], img[src*='banner'], img[src*='ads']") : null;
            var linkEl = el.tagName.toLowerCase() === "a" ? el : (el.querySelector ? el.querySelector("a[href]") : null);
            var isExternalLink = false;
            if (linkEl && linkEl.href) {
              var lh = getHost(linkEl.href);
              isExternalLink = Boolean(lh && lh !== window.location.hostname.toLowerCase());
            }

            var isBottomOrTopStrip =
              rect.width >= vw * 0.65 &&
              rect.height <= 180 &&
              (rect.bottom >= vh - 20 || rect.top <= 10);

            if (hasCatfishHint || (gifImg && (isExternalLink || zIndex >= 50)) || (isBottomOrTopStrip && isExternalLink && zIndex >= 99)) {
              el.dataset.s2Hidden = "1";
              el.style.setProperty("display", "none", "important");
              reportBlocked(1);
              continue;
            }

            if (cfg.blockRedirectsAndClickjack && zIndex >= 999 && rect.width >= vw * 0.7 && rect.height >= vh * 0.45) {
              var opacity = parseFloat(cs.opacity);
              var bg = cs.backgroundColor || "";
              var isTransparent = opacity < 0.08 || bg === "rgba(0, 0, 0, 0)" || bg === "transparent";
              if (isTransparent && (el.innerText || "").trim().length === 0) {
                el.dataset.s2Hidden = "1";
                el.style.setProperty("display", "none", "important");
                el.style.setProperty("pointer-events", "none", "important");
                reportBlocked(1);
              }
            }
          }

          if (document.body && window.getComputedStyle(document.body).overflow === "hidden") {
            document.body.style.overflow = "auto";
          }
        }
      }

      applyCosmeticStyle();
      cleanDomAds();

      if (window.__SAFARI2_ADBLOCK_INSTALLED__) {
        return true;
      }
      window.__SAFARI2_ADBLOCK_INSTALLED__ = true;

      // Block dynamic ad <script> injection before execution
      var origAppendChild = Node.prototype.appendChild;
      Node.prototype.appendChild = function(child) {
        try {
          if (child && child.tagName && child.tagName.toLowerCase() === "script") {
            var src = child.src || (child.getAttribute && child.getAttribute("src")) || "";
            if (src && isBlockedUrl(src)) {
              reportBlocked(1);
              return child;
            }
          }
        } catch (e) {}
        return origAppendChild.apply(this, arguments);
      };

      var origInsertBefore = Node.prototype.insertBefore;
      Node.prototype.insertBefore = function(child, ref) {
        try {
          if (child && child.tagName && child.tagName.toLowerCase() === "script") {
            var src = child.src || (child.getAttribute && child.getAttribute("src")) || "";
            if (src && isBlockedUrl(src)) {
              reportBlocked(1);
              return child;
            }
          }
        } catch (e) {}
        return origInsertBefore.apply(this, arguments);
      };

      // Intercept window.open
      var origOpen = window.open;
      window.open = function(url) {
        var cfg = window.__SAFARI2_ADBLOCK_CFG__;
        if (cfg && cfg.enabled && !isSiteWhitelisted()) {
          if (cfg.blockRedirectsAndClickjack || isBlockedUrl(url)) {
            reportBlocked(1);
            return null;
          }
        }
        return origOpen.apply(window, arguments);
      };

      // Intercept fetch (returns empty VAST XML for VAST/preroll so player doesn't hang!)
      if (window.fetch) {
        var origFetch = window.fetch;
        window.fetch = function(input) {
          var url = typeof input === "string" ? input : (input && input.url ? input.url : "");
          if (isBlockedUrl(url)) {
            reportBlocked(1);
            if (isVastUrl(url)) {
              return Promise.resolve(
                new Response("<VAST version=\\"3.0\\"></VAST>", {
                  status: 200,
                  headers: { "Content-Type": "application/xml" }
                })
              );
            }
            return Promise.resolve(new Response("", { status: 204 }));
          }
          return origFetch.apply(window, arguments);
        };
      }

      // Intercept XMLHttpRequest
      if (window.XMLHttpRequest && window.XMLHttpRequest.prototype) {
        var origXhrOpen = window.XMLHttpRequest.prototype.open;
        window.XMLHttpRequest.prototype.open = function(method, url) {
          this.__s2Blocked = isBlockedUrl(url);
          if (this.__s2Blocked) {
            reportBlocked(1);
            if (isVastUrl(url)) {
              return origXhrOpen.call(
                this,
                "GET",
                "data:application/xml;charset=utf-8," + encodeURIComponent("<VAST version=\\"3.0\\"></VAST>")
              );
            }
            return origXhrOpen.call(this, method, "about:blank");
          }
          return origXhrOpen.apply(this, arguments);
        };
      }

      function findAnchor(el) {
        while (el && el !== document) {
          if (el.tagName && el.tagName.toLowerCase() === "a") return el;
          el = el.parentNode;
        }
        return null;
      }

      document.addEventListener(
        "click",
        function(event) {
          var cfg = window.__SAFARI2_ADBLOCK_CFG__;
          if (!cfg || !cfg.enabled || !cfg.blockRedirectsAndClickjack || isSiteWhitelisted()) {
            return true;
          }

          var target = event.target;

          if (target && target.nodeType === 1) {
            var cs = window.getComputedStyle(target);
            var z = parseInt(cs.zIndex, 10) || 0;
            var op = parseFloat(cs.opacity);
            if ((cs.position === "fixed" || cs.position === "absolute") && z >= 900 && op < 0.08 && !(target.innerText || "").trim()) {
              event.preventDefault();
              event.stopPropagation();
              event.stopImmediatePropagation();
              target.style.setProperty("display", "none", "important");
              reportBlocked(1);
              return false;
            }
          }

          var link = findAnchor(target);
          if (!link) return true;

          var href = link.getAttribute("href") || "";
          var linkTarget = (link.getAttribute("target") || "").toLowerCase();

          if (isBlockedUrl(href)) {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            reportBlocked(1);
            return false;
          }

          if (linkTarget === "_blank") {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            reportBlocked(1);
            return false;
          }

          return true;
        },
        true
      );

      var scheduled = false;
      function scheduleClean() {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(function() {
          scheduled = false;
          applyCosmeticStyle();
          cleanDomAds();
        });
      }

      if (typeof MutationObserver !== "undefined") {
        var obs = new MutationObserver(scheduleClean);
        if (document.documentElement) {
          obs.observe(document.documentElement, { childList: true, subtree: true });
        }
      }

      // Periodic lightweight sweep for 5s countdown skip ads
      setInterval(function() {
        var cfg = window.__SAFARI2_ADBLOCK_CFG__;
        if (cfg && cfg.enabled && (cfg.blockPopupsAndSticky || cfg.blockRedirectsAndClickjack)) {
          killVideoAndSkipAds();
        }
      }, 450);

      document.addEventListener("DOMContentLoaded", function() {
        applyCosmeticStyle();
        cleanDomAds();
      });
    })();
    true;
  `;
}
