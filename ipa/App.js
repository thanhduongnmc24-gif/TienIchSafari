import React, { useEffect, useRef, useState } from "react";
import {
  AppState,
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Keyboard,
  Switch
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { WebView } from "react-native-webview";

const HOME_URL = "https://www.google.com";

function getBlockNewTabJS(blockEnabled) {
  return `
    window.__BLOCK_NEW_TAB_ENABLED__ = ${blockEnabled ? "true" : "false"};

    (function() {
      if (window.__NEW_TAB_BLOCKER_INSTALLED__) {
        return true;
      }

      window.__NEW_TAB_BLOCKER_INSTALLED__ = true;

      function findLinkElement(element) {
        while (element && element !== document) {
          if (element.tagName && element.tagName.toLowerCase() === "a") {
            return element;
          }

          element = element.parentNode;
        }

        return null;
      }

      document.addEventListener(
        "click",
        function(event) {
          if (!window.__BLOCK_NEW_TAB_ENABLED__) {
            return true;
          }

          var link = findLinkElement(event.target);

          if (!link) {
            return true;
          }

          var target = link.getAttribute("target");

          if (target && target.toLowerCase() === "_blank") {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            return false;
          }

          return true;
        },
        true
      );

      var originalWindowOpen = window.open;

      window.open = function() {
        if (window.__BLOCK_NEW_TAB_ENABLED__) {
          return null;
        }

        return originalWindowOpen.apply(window, arguments);
      };
    })();

    true;
  `;
}

export default function App() {
  const webViewRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);

  const [inputUrl, setInputUrl] = useState(HOME_URL);
  const [currentUrl, setCurrentUrl] = useState(HOME_URL);
  const [blockEnabled, setBlockEnabled] = useState(true);
  const [webViewKey, setWebViewKey] = useState(1);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, []);

  function handleAppStateChange(nextAppState) {
    const previousAppState = appStateRef.current;
    appStateRef.current = nextAppState;

    if (
      previousAppState === "active" &&
      (nextAppState === "inactive" || nextAppState === "background")
    ) {
      clearBrowserSession();
    }
  }

  function clearBrowserSession() {
    Keyboard.dismiss();

    setInputUrl(HOME_URL);
    setCurrentUrl(HOME_URL);
    setBlockEnabled(true);
    setWebViewKey((oldKey) => oldKey + 1);
  }

  function normalizeUrl(url) {
    const trimmed = url.trim();

    if (!trimmed) {
      return HOME_URL;
    }

    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      return trimmed;
    }

    return `https://${trimmed}`;
  }

  function openUrl() {
    const nextUrl = normalizeUrl(inputUrl);

    Keyboard.dismiss();
    setCurrentUrl(nextUrl);
  }

  function handleShouldStartLoadWithRequest(request) {
    const url = request.url || "";

    if (!blockEnabled) {
      return true;
    }

    if (url === "about:blank") {
      return false;
    }

    return true;
  }

  function reload() {
    webViewRef.current?.reload();
  }

  function toggleBlock(value) {
    setBlockEnabled(value);

    setTimeout(() => {
      webViewRef.current?.injectJavaScript(getBlockNewTabJS(value));
    }, 100);
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <WebView
        key={webViewKey}
        ref={webViewRef}
        source={{ uri: currentUrl }}
        style={styles.webview}
        originWhitelist={["*"]}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        sharedCookiesEnabled={false}
        thirdPartyCookiesEnabled={false}
        javaScriptCanOpenWindowsAutomatically={true}
        setSupportMultipleWindows={!blockEnabled}
        allowsBackForwardNavigationGestures={true}
        incognito={true}
        cacheEnabled={false}
        injectedJavaScriptBeforeContentLoaded={getBlockNewTabJS(blockEnabled)}
        injectedJavaScript={getBlockNewTabJS(blockEnabled)}
        onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
        onNavigationStateChange={(navState) => {
          setInputUrl(navState.url);
        }}
        startInLoadingState={true}
      />

      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.iconButton} onPress={reload}>
          <Text style={styles.iconButtonText}>⟳</Text>
        </TouchableOpacity>

        <View style={styles.switchBox}>
          <Switch
            value={blockEnabled}
            onValueChange={toggleBlock}
            trackColor={{
              false: "#c9b99a",
              true: "#8b5e34"
            }}
            thumbColor="#ffffff"
          />
        </View>

        <TextInput
          style={styles.input}
          value={inputUrl}
          onChangeText={setInputUrl}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="Nhập link..."
          returnKeyType="go"
          onSubmitEditing={openUrl}
          selectTextOnFocus={true}
        />

        <TouchableOpacity style={styles.openButton} onPress={openUrl}>
          <Text style={styles.openButtonText}>Mở</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff"
  },
  webview: {
    flex: 1,
    backgroundColor: "#ffffff"
  },
  bottomBar: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 6,
    paddingTop: 5,
    paddingBottom: 5,
    backgroundColor: "#fff8ea",
    borderTopWidth: 1,
    borderTopColor: "#eadfca",
    gap: 5
  },
  iconButton: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: "#8b5e34",
    alignItems: "center",
    justifyContent: "center"
  },
  iconButtonText: {
    color: "#ffffff",
    fontSize: 20,
    lineHeight: 22,
    fontWeight: "900"
  },
  switchBox: {
    width: 44,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ scaleX: 0.7 }, { scaleY: 0.7 }]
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
    fontSize: 12
  },
  openButton: {
    width: 36,
    height: 32,
    borderRadius: 9,
    backgroundColor: "#8b5e34",
    alignItems: "center",
    justifyContent: "center"
  },
  openButtonText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "900"
  }
});