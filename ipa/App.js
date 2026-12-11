import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  AppState,
  Keyboard,
  NativeEventEmitter,
  NativeModules,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import { WebView } from "react-native-webview";

import {
  FILTER_LIST_CATALOG,
  fetchAndUpdateFilterLists,
  parseCustomFilters,
} from "./src/adblock/filterLists";
import {
  buildActiveRuleBundle,
  extractHostname,
  getAdBlockInjectedJS,
  shouldBlockNavigationUrl,
} from "./src/adblock/blockerScript";
import AdBlockSheet from "./src/components/AdBlockSheet";
import DnsExportModal from "./src/components/DnsExportModal";

const HOME_URL = "https://www.google.com";
const SAFARI_IOS_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const STORAGE_CONFIG_KEY = "@safari2_adblock_config_v1";
const STORAGE_CACHE_KEY = "@safari2_adblock_cache_v1";

const DEFAULT_ENABLED_FILTER_IDS = FILTER_LIST_CATALOG.filter(
  (f) => f.defaultEnabled
).map((f) => f.id);

const DEFAULT_CONFIG = {
  enabled: true,
  blockRedirectsAndClickjack: true,
  collapseAdSpaces: true,
  blockPopupsAndSticky: true,
  enabledFilterIds: DEFAULT_ENABLED_FILTER_IDS,
  customFiltersText: "",
  adguardSdnsMigrated: true,
};

const DEFAULT_CACHE = {
  updatedAt: null,
  perListRuleCounts: {},
  blockedDomains: [],
  wildcardDomains: [],
  whitelistDomains: [],
  exactWhitelistHosts: [],
  wildcardWhitelistDomains: [],
  cosmeticSelectors: [],
};

function isLikelyWebUrl(text) {
  if (!text) return false;
  if (/^https?:\/\//i.test(text)) return true;
  if (/\s/.test(text)) return false;
  // Contains non-ASCII characters (e.g. Vietnamese diacritics) -> treat as search query
  if (/[^\x20-\x7E]/.test(text)) return false;
  if (/^localhost(:\d+)?(\/.*)?$/i.test(text)) return true;
  if (/^\d{1,3}(\.\d{1,3}){3}(:\d+)?(\/.*)?$/.test(text)) return true;
  // Strict domain check: label.tld with TLD 2..15 letters
  return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,15}(:\d+)?(\/.*)?$/i.test(text);
}

export default function App() {
  const webViewRef = useRef(null);
  const currentHostRef = useRef(extractHostname(HOME_URL));

  const [inputUrl, setInputUrl] = useState(HOME_URL);
  const [currentUrl, setCurrentUrl] = useState(HOME_URL);
  const [canGoBack, setCanGoBack] = useState(false);
  const [webViewKey, setWebViewKey] = useState(1);

  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [filterCache, setFilterCache] = useState(DEFAULT_CACHE);
  const [configLoaded, setConfigLoaded] = useState(false);

  const [pageBlockedCount, setPageBlockedCount] = useState(0);
  const [sessionBlockedCount, setSessionBlockedCount] = useState(0);

  const [adBlockVisible, setAdBlockVisible] = useState(false);
  const [dnsModalVisible, setDnsModalVisible] = useState(false);
  const [isUpdatingFilters, setIsUpdatingFilters] = useState(false);

  // Load persisted AdBlock config & cached filter rules (with one-time AdGuard SDNS migration)
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [rawCfg, rawCache] = await Promise.all([
          AsyncStorage.getItem(STORAGE_CONFIG_KEY),
          AsyncStorage.getItem(STORAGE_CACHE_KEY),
        ]);
        if (mounted && rawCfg) {
          const parsed = JSON.parse(rawCfg);
          const merged = { ...DEFAULT_CONFIG, ...parsed };
          if (!parsed.adguardSdnsMigrated) {
            const ids = new Set(merged.enabledFilterIds || []);
            ids.add("adguard-sdns");
            ids.add("adguard-sdns-popup");
            merged.enabledFilterIds = Array.from(ids);
            merged.adguardSdnsMigrated = true;
          }
          setConfig(merged);
        }
        if (mounted && rawCache) {
          const parsedCache = JSON.parse(rawCache);
          setFilterCache({ ...DEFAULT_CACHE, ...parsedCache });
        }
      } catch (_e) {
        // Fallback to defaults silently
      } finally {
        if (mounted) setConfigLoaded(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Persist config changes
  useEffect(() => {
    if (!configLoaded) return;
    AsyncStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config)).catch(() => {});
  }, [config, configLoaded]);

  // Screen-lock-only session exit: switching apps / Control Center keeps the webpage intact!
  useEffect(() => {
    const nativeMod = NativeModules.Safari2Native;
    let lockSubscription = null;

    if (nativeMod) {
      const emitter = new NativeEventEmitter(nativeMod);
      lockSubscription = emitter.addListener("onScreenLocked", () => {
        clearBrowserSession();
      });
    }

    const appStateSub = AppState.addEventListener("change", async (nextState) => {
      if (nextState === "active" && nativeMod && typeof nativeMod.consumeDidLock === "function") {
        try {
          const wasLocked = await nativeMod.consumeDidLock();
          if (wasLocked) {
            clearBrowserSession();
          }
        } catch (_e) {}
      }
    });

    return () => {
      if (lockSubscription) lockSubscription.remove();
      appStateSub.remove();
    };
  }, []);

  function clearBrowserSession() {
    Keyboard.dismiss();
    setAdBlockVisible(false);
    setDnsModalVisible(false);
    setInputUrl(HOME_URL);
    setCurrentUrl(HOME_URL);
    currentHostRef.current = extractHostname(HOME_URL);
    setCanGoBack(false);
    setPageBlockedCount(0);
    setSessionBlockedCount(0);
    setWebViewKey((oldKey) => oldKey + 1);
  }

  const customParsed = useMemo(
    () => parseCustomFilters(config.customFiltersText),
    [config.customFiltersText]
  );

  const adguardSdnsEnabled = useMemo(
    () =>
      config.enabledFilterIds.includes("adguard-sdns") ||
      config.enabledFilterIds.includes("adguard-sdns-popup"),
    [config.enabledFilterIds]
  );

  const ruleBundle = useMemo(
    () =>
      buildActiveRuleBundle({
        adguardSdnsEnabled,
        remoteDomains: filterCache.blockedDomains,
        remoteWildcardDomains: filterCache.wildcardDomains,
        remoteWhitelist: filterCache.whitelistDomains,
        remoteExactWhitelist: filterCache.exactWhitelistHosts,
        remoteWildcardWhitelist: filterCache.wildcardWhitelistDomains,
        remoteCosmetic: filterCache.cosmeticSelectors,
        customParsed,
      }),
    [adguardSdnsEnabled, filterCache, customParsed]
  );

  const injectedJS = useMemo(
    () => getAdBlockInjectedJS(config, ruleBundle),
    [config, ruleBundle]
  );

  const totalRuleCount = useMemo(() => {
    let total = 0;
    for (const item of FILTER_LIST_CATALOG) {
      if (config.enabledFilterIds.includes(item.id)) {
        const cachedCount =
          filterCache.perListRuleCounts && filterCache.perListRuleCounts[item.id];
        total += cachedCount || item.defaultRules;
      }
    }
    total += customParsed.count;
    return total;
  }, [config.enabledFilterIds, filterCache.perListRuleCounts, customParsed.count]);

  // Re-inject live when settings change
  useEffect(() => {
    if (!configLoaded) return;
    const timer = setTimeout(() => {
      webViewRef.current?.injectJavaScript(injectedJS);
    }, 80);
    return () => clearTimeout(timer);
  }, [injectedJS, configLoaded]);

  function normalizeUrl(raw) {
    const trimmed = (raw || "").trim();
    if (!trimmed) {
      return HOME_URL;
    }
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
    if (isLikelyWebUrl(trimmed)) {
      return `https://${trimmed}`;
    }
    return `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`;
  }

  function openUrl() {
    const nextUrl = normalizeUrl(inputUrl);
    Keyboard.dismiss();
    setPageBlockedCount(0);
    currentHostRef.current = extractHostname(nextUrl);
    setCurrentUrl(nextUrl);
  }

  function handleShouldStartLoadWithRequest(request) {
    const url = request.url || "";
    if (shouldBlockNavigationUrl(url, currentHostRef.current, config, ruleBundle)) {
      setPageBlockedCount((c) => c + 1);
      setSessionBlockedCount((c) => c + 1);
      return false;
    }
    return true;
  }

  function handleWebMessage(event) {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data && data.type === "AD_BLOCKED" && data.count > 0) {
        setPageBlockedCount((c) => c + data.count);
        setSessionBlockedCount((c) => c + data.count);
      }
    } catch (_e) {}
  }

  function handleNavigationStateChange(navState) {
    if (navState && navState.url) {
      const nextHost = extractHostname(navState.url);
      if (nextHost && nextHost !== currentHostRef.current) {
        currentHostRef.current = nextHost;
        setPageBlockedCount(0);
      }
      setInputUrl(navState.url);
    }
    setCanGoBack(Boolean(navState && navState.canGoBack));
  }

  function handleToggleMaster(value) {
    setConfig((prev) => ({ ...prev, enabled: value }));
  }

  function handleToggleShield(key, value) {
    setConfig((prev) => ({ ...prev, [key]: value }));
  }

  function handleToggleFilterList(listId, enabled) {
    setConfig((prev) => {
      const exists = prev.enabledFilterIds.includes(listId);
      let nextIds = prev.enabledFilterIds;
      if (enabled && !exists) {
        nextIds = [...prev.enabledFilterIds, listId];
      } else if (!enabled && exists) {
        nextIds = prev.enabledFilterIds.filter((id) => id !== listId);
      }
      return { ...prev, enabledFilterIds: nextIds };
    });
  }

  function handleApplyMinimalMode() {
    setConfig((prev) => ({
      ...prev,
      enabled: true,
      blockRedirectsAndClickjack: false,
      collapseAdSpaces: false,
      blockPopupsAndSticky: false,
      enabledFilterIds: ["ublock-ads"],
    }));
    Alert.alert(
      "Đã bật Chế độ Tối giản",
      "Đã tắt các lá chắn nâng cao và chỉ giữ duy nhất bộ lọc uBlock filters – Ads."
    );
  }

  async function handleUpdateFilters() {
    if (isUpdatingFilters) return;
    setIsUpdatingFilters(true);
    try {
      const result = await fetchAndUpdateFilterLists(config.enabledFilterIds);
      const nextCache = {
        updatedAt: result.updatedAt,
        perListRuleCounts: {
          ...(filterCache.perListRuleCounts || {}),
          ...result.perListRuleCounts,
        },
        blockedDomains: result.blockedDomains,
        wildcardDomains: result.wildcardDomains,
        whitelistDomains: result.whitelistDomains,
        exactWhitelistHosts: result.exactWhitelistHosts,
        wildcardWhitelistDomains: result.wildcardWhitelistDomains,
        cosmeticSelectors: result.cosmeticSelectors,
      };
      setFilterCache(nextCache);
      await AsyncStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(nextCache));
      Alert.alert(
        "Cập nhật hoàn tất",
        `Đã đồng bộ ${result.successCount}/${result.totalAttempted} bộ lọc quảng cáo.`
      );
    } catch (_err) {
      Alert.alert(
        "Cập nhật thất bại",
        "Không thể tải bộ lọc lúc này. Ứng dụng vẫn đang dùng bộ lọc đã lưu."
      );
    } finally {
      setIsUpdatingFilters(false);
    }
  }

  function handleSaveCustomFilters(nextText) {
    setConfig((prev) => ({ ...prev, customFiltersText: nextText }));
    Alert.alert("Đã lưu", "Bộ lọc cá nhân đã được áp dụng ngay lập tức.");
  }

  function handleOpenDnsFromSheet() {
    setAdBlockVisible(false);
    setTimeout(() => {
      setDnsModalVisible(true);
    }, 260);
  }

  function renderWebError(errorDomain, errorCode, errorDesc) {
    const isTlsError = errorCode === -1200 || errorCode === -1202 || errorCode === -1005;
    const canTryHttp = currentUrl.startsWith("https://");

    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Không thể tải trang web</Text>
        <Text style={styles.errorCode}>
          {errorDomain || "Network"} ({errorCode})
        </Text>
        <Text style={styles.errorDesc}>
          {isTlsError
            ? "Kết nối TLS/SSL bị gián đoạn hoặc bị nhà mạng chặn. Bạn có thể bật DNS Encrypted (DoH) hoặc thử mở lại."
            : errorDesc || "Vui lòng kiểm tra kết nối mạng và thử lại."}
        </Text>

        <View style={styles.errorActions}>
          <TouchableOpacity
            style={styles.errorPrimaryBtn}
            onPress={() => webViewRef.current?.reload()}
          >
            <Text style={styles.errorPrimaryText}>Thử tải lại</Text>
          </TouchableOpacity>

          {isTlsError && (
            <TouchableOpacity
              style={styles.errorDnsBtn}
              onPress={() => setDnsModalVisible(true)}
            >
              <Text style={styles.errorPrimaryText}>Cài DNS vượt chặn</Text>
            </TouchableOpacity>
          )}

          {canTryHttp && isTlsError && (
            <TouchableOpacity
              style={styles.errorSecondaryBtn}
              onPress={() => {
                const httpUrl = currentUrl.replace(/^https:\/\//i, "http://");
                setInputUrl(httpUrl);
                setCurrentUrl(httpUrl);
              }}
            >
              <Text style={styles.errorSecondaryText}>Thử mở bằng HTTP</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <WebView
        key={webViewKey}
        ref={webViewRef}
        source={{ uri: currentUrl }}
        userAgent={SAFARI_IOS_UA}
        style={styles.webview}
        originWhitelist={["*"]}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        sharedCookiesEnabled={false}
        thirdPartyCookiesEnabled={false}
        javaScriptCanOpenWindowsAutomatically={false}
        setSupportMultipleWindows={!(config.enabled && config.blockRedirectsAndClickjack)}
        allowsBackForwardNavigationGestures={true}
        allowsInlineMediaPlayback={true}
        incognito={true}
        cacheEnabled={false}
        injectedJavaScriptBeforeContentLoaded={injectedJS}
        injectedJavaScript={injectedJS}
        onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
        onNavigationStateChange={handleNavigationStateChange}
        onMessage={handleWebMessage}
        renderError={renderWebError}
        startInLoadingState={true}
      />

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.iconButton, !canGoBack && styles.iconButtonDisabled]}
          onPress={() => webViewRef.current?.goBack()}
          disabled={!canGoBack}
        >
          <Text style={styles.iconButtonText}>‹</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => webViewRef.current?.reload()}
        >
          <Text style={styles.reloadButtonText}>⟳</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.shieldPill,
            config.enabled ? styles.shieldPillOn : styles.shieldPillOff,
          ]}
          onPress={() => setAdBlockVisible(true)}
        >
          <Text style={styles.shieldPillIcon}>🛡</Text>
          <Text style={styles.shieldPillCount}>{pageBlockedCount}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.dnsQuickButton}
          onPress={() => setDnsModalVisible(true)}
        >
          <Text style={styles.dnsQuickText}>DNS</Text>
        </TouchableOpacity>

        <TextInput
          style={styles.input}
          value={inputUrl}
          onChangeText={setInputUrl}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="web-search"
          clearButtonMode="while-editing"
          placeholder="Tìm kiếm hoặc nhập web..."
          placeholderTextColor="#9c8a70"
          returnKeyType="search"
          onSubmitEditing={openUrl}
          selectTextOnFocus={true}
        />

        <TouchableOpacity style={styles.openButton} onPress={openUrl}>
          <Text style={styles.openButtonText}>Mở</Text>
        </TouchableOpacity>
      </View>

      <AdBlockSheet
        visible={adBlockVisible}
        onClose={() => setAdBlockVisible(false)}
        config={config}
        onToggleMaster={handleToggleMaster}
        onToggleShield={handleToggleShield}
        onToggleFilterList={handleToggleFilterList}
        onApplyMinimalMode={handleApplyMinimalMode}
        onUpdateFilters={handleUpdateFilters}
        isUpdatingFilters={isUpdatingFilters}
        lastUpdatedAt={filterCache.updatedAt}
        pageBlockedCount={pageBlockedCount}
        sessionBlockedCount={sessionBlockedCount}
        totalRuleCount={totalRuleCount}
        enabledFilterCount={config.enabledFilterIds.length}
        perListRuleCounts={filterCache.perListRuleCounts}
        customFiltersText={config.customFiltersText}
        onSaveCustomFilters={handleSaveCustomFilters}
        currentHostname={currentHostRef.current}
        onOpenDnsModal={handleOpenDnsFromSheet}
      />

      <DnsExportModal
        visible={dnsModalVisible}
        onClose={() => setDnsModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  webview: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  errorContainer: {
    flex: 1,
    backgroundColor: "#12161f",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  errorTitle: {
    color: "#f8fafc",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
  },
  errorCode: {
    color: "#f87171",
    fontSize: 12.5,
    fontWeight: "600",
    marginBottom: 10,
  },
  errorDesc: {
    color: "#94a3b8",
    fontSize: 13.5,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  errorActions: {
    width: "100%",
    gap: 10,
  },
  errorPrimaryBtn: {
    backgroundColor: "#8b5e34",
    borderRadius: 12,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  errorDnsBtn: {
    backgroundColor: "#2563eb",
    borderRadius: 12,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  errorSecondaryBtn: {
    backgroundColor: "#1e2534",
    borderRadius: 12,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  errorPrimaryText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  errorSecondaryText: {
    color: "#cbd5e1",
    fontSize: 14,
    fontWeight: "600",
  },
  bottomBar: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 6,
    backgroundColor: "#fff8ea",
    borderTopWidth: 1,
    borderTopColor: "#eadfca",
    gap: 5,
  },
  iconButton: {
    width: 30,
    height: 32,
    borderRadius: 9,
    backgroundColor: "#8b5e34",
    alignItems: "center",
    justifyContent: "center",
  },
  iconButtonDisabled: {
    opacity: 0.4,
  },
  iconButtonText: {
    color: "#ffffff",
    fontSize: 22,
    lineHeight: 24,
    fontWeight: "700",
  },
  reloadButtonText: {
    color: "#ffffff",
    fontSize: 18,
    lineHeight: 20,
    fontWeight: "900",
  },
  shieldPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 32,
    paddingHorizontal: 7,
    borderRadius: 9,
    gap: 3,
  },
  shieldPillOn: {
    backgroundColor: "#1e293b",
  },
  shieldPillOff: {
    backgroundColor: "#94a3b8",
  },
  shieldPillIcon: {
    fontSize: 13,
  },
  shieldPillCount: {
    color: "#f87171",
    fontSize: 11.5,
    fontWeight: "800",
  },
  dnsQuickButton: {
    height: 32,
    paddingHorizontal: 7,
    borderRadius: 9,
    backgroundColor: "#2563eb",
    alignItems: "center",
    justifyContent: "center",
  },
  dnsQuickText: {
    color: "#ffffff",
    fontSize: 10.5,
    fontWeight: "800",
  },
  input: {
    flex: 1,
    height: 32,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: "#d8c8aa",
    borderRadius: 9,
    backgroundColor: "#ffffff",
    color: "#2f2418",
    fontSize: 12,
  },
  openButton: {
    width: 36,
    height: 32,
    borderRadius: 9,
    backgroundColor: "#8b5e34",
    alignItems: "center",
    justifyContent: "center",
  },
  openButtonText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "900",
  },
});
