import {
  CORE_BLOCKED_DOMAINS,
  CORE_COSMETIC_SELECTORS,
} from "./filterLists";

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

export function buildActiveRuleBundle({
  remoteDomains = [],
  remoteWhitelist = [],
  remoteCosmetic = [],
  customParsed = { blockedDomains: [], whitelistDomains: [], cosmeticSelectors: [] },
}) {
  const blockedSet = new Set(CORE_BLOCKED_DOMAINS);
  for (let i = 0; i < remoteDomains.length; i++) {
    blockedSet.add(remoteDomains[i]);
  }
  for (let i = 0; i < customParsed.blockedDomains.length; i++) {
    blockedSet.add(customParsed.blockedDomains[i]);
  }

  const whitelistSet = new Set();
  for (let i = 0; i < remoteWhitelist.length; i++) {
    whitelistSet.add(remoteWhitelist[i]);
  }
  for (let i = 0; i < customParsed.whitelistDomains.length; i++) {
    whitelistSet.add(customParsed.whitelistDomains[i]);
  }

  const cosmeticSet = new Set(CORE_COSMETIC_SELECTORS);
  for (let i = 0; i < remoteCosmetic.length; i++) {
    cosmeticSet.add(remoteCosmetic[i]);
  }
  for (let i = 0; i < customParsed.cosmeticSelectors.length; i++) {
    cosmeticSet.add(customParsed.cosmeticSelectors[i]);
  }

  return {
    blockedSet,
    whitelistSet,
    blockedArray: Array.from(blockedSet),
    whitelistArray: Array.from(whitelistSet),
    cosmeticArray: Array.from(cosmeticSet),
  };
}

export function shouldBlockNavigationUrl(url, currentHost, config, ruleBundle) {
  if (!config.enabled) return false;
  if (!url) return false;

  if (url === "about:blank") {
    return Boolean(config.blockRedirectsAndClickjack);
  }

  const targetHost = extractHostname(url);
  if (!targetHost) return false;

  if (isDomainInSet(currentHost, ruleBundle.whitelistSet)) {
    return false;
  }
  if (isDomainInSet(targetHost, ruleBundle.whitelistSet)) {
    return false;
  }

  if (isDomainInSet(targetHost, ruleBundle.blockedSet)) {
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
    whitelistDomains: ruleBundle ? ruleBundle.whitelistArray : [],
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

      window.__SAFARI2_BLOCKED_SET__ = toSet(CFG.blockedDomains);
      window.__SAFARI2_WHITELIST_SET__ = toSet(CFG.whitelistDomains);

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

      function isSiteWhitelisted() {
        var host = (window.location.hostname || "").toLowerCase();
        return hostInMap(host, window.__SAFARI2_WHITELIST_SET__);
      }

      function isBlockedUrl(urlStr) {
        var cfg = window.__SAFARI2_ADBLOCK_CFG__;
        if (!cfg || !cfg.enabled || isSiteWhitelisted()) return false;
        var host = getHost(urlStr);
        if (!host) return false;
        if (hostInMap(host, window.__SAFARI2_WHITELIST_SET__)) return false;
        return hostInMap(host, window.__SAFARI2_BLOCKED_SET__);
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
        if (el.querySelector && el.querySelector("video, main, article")) {
          return true;
        }
        return false;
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

        // 2. Shield 3: Block popups, GIF/betting floating banners, catfish bars & fake overlays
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
            var cs = window.getComputedStyle(el);
            if (!cs || cs.display === "none" || cs.visibility === "hidden") continue;

            var pos = cs.position;
            if (pos !== "fixed" && pos !== "sticky") continue;

            var zIndex = parseInt(cs.zIndex, 10) || 0;
            var rect = el.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) continue;

            var clsId = ((el.className || "") + " " + (el.id || "")).toLowerCase();
            var hasCatfishHint = /(catfish|float-ad|floating-ad|popup-ad|banner-ad|ads-fixed|sticky-ad|qc-|quangcao|nhacai|bet-banner)/.test(clsId);

            // Detect GIF / betting floating banners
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

            // Detect transparent clickjacking overlay covering viewport or video player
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

          // Unlock scroll if blocked by fake popup
          if (document.body && window.getComputedStyle(document.body).overflow === "hidden") {
            document.body.style.overflow = "auto";
          }
        }
      }

      // Apply immediately on every re-injection
      applyCosmeticStyle();
      cleanDomAds();

      if (window.__SAFARI2_ADBLOCK_INSTALLED__) {
        return true;
      }
      window.__SAFARI2_ADBLOCK_INSTALLED__ = true;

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

      // Intercept fetch
      if (window.fetch) {
        var origFetch = window.fetch;
        window.fetch = function(input) {
          var url = typeof input === "string" ? input : (input && input.url ? input.url : "");
          if (isBlockedUrl(url)) {
            reportBlocked(1);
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
            return origXhrOpen.call(this, method, "about:blank");
          }
          return origXhrOpen.apply(this, arguments);
        };
      }

      // Shield 1: Clickjack & redirect guard on click/touch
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

          // Remove invisible clickjacking layer over video/elements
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

      // Throttled MutationObserver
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

      document.addEventListener("DOMContentLoaded", function() {
        applyCosmeticStyle();
        cleanDomAds();
      });
    })();
    true;
  `;
}
