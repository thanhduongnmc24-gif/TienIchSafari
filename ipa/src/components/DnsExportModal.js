import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  StyleSheet,
  SafeAreaView,
  Alert,
  Share,
  NativeModules,
  ActivityIndicator,
} from "react-native";
import { DNS_PROVIDERS, buildDnsMobileConfig } from "../dns/mobileConfig";

export default function DnsExportModal({ visible, onClose }) {
  const [selectedId, setSelectedId] = useState("adguard");
  const [customInput, setCustomInput] = useState("");
  const [exporting, setExporting] = useState(false);

  async function handleExport() {
    setExporting(true);
    try {
      const { filename, xml, serverUrl } = buildDnsMobileConfig({
        providerId: selectedId,
        customInput,
      });

      const nativeMod = NativeModules.Safari2Native;
      if (nativeMod && typeof nativeMod.exportMobileConfig === "function") {
        await nativeMod.exportMobileConfig(filename, xml);
      } else {
        await Share.share({
          title: filename,
          message: xml,
        });
      }

      Alert.alert(
        "Đã tạo file DNS",
        `Đã xuất ${filename} (${serverUrl}).\n\nChọn "Lưu vào Tệp", mở file trong app Tệp rồi vào Cài đặt → Đã tải về hồ sơ để cài đặt.`
      );
    } catch (err) {
      Alert.alert(
        "Không thể xuất file DNS",
        err && err.message ? err.message : "Đã xảy ra lỗi khi tạo hồ sơ .mobileconfig."
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={styles.backdropDismiss}
          activeOpacity={1}
          onPress={onClose}
        />

        <SafeAreaView style={styles.sheetContainer}>
          <View style={styles.handleRow}>
            <View style={styles.handleBar} />
          </View>

          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.dnsBadgeBox}>
                <Text style={styles.dnsBadgeText}>DNS</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.headerTitle}>DNS Chặn Quảng Cáo iPhone</Text>
                <Text style={styles.headerSubtitle}>
                  Xuất hồ sơ .mobileconfig cho mọi app trên máy
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.sectionLabel}>Chọn máy chủ DNS chặn quảng cáo</Text>

            {DNS_PROVIDERS.map((provider) => {
              const isSelected = selectedId === provider.id;
              return (
                <TouchableOpacity
                  key={provider.id}
                  style={[
                    styles.providerCard,
                    isSelected && styles.providerCardActive,
                  ]}
                  activeOpacity={0.8}
                  onPress={() => setSelectedId(provider.id)}
                >
                  <View style={styles.providerTopRow}>
                    <View style={styles.radioOuter}>
                      {isSelected && <View style={styles.radioInner} />}
                    </View>
                    <Text style={styles.providerName}>{provider.name}</Text>
                    <View style={styles.badgePill}>
                      <Text style={styles.badgePillText}>{provider.badge}</Text>
                    </View>
                  </View>
                  <Text style={styles.providerDesc}>{provider.description}</Text>
                  {Boolean(provider.serverUrl) && (
                    <Text style={styles.providerUrl} numberOfLines={1}>
                      {provider.serverUrl}
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}

            {selectedId === "custom" && (
              <View style={styles.customBox}>
                <Text style={styles.customLabel}>NextDNS ID hoặc link DoH</Text>
                <TextInput
                  style={styles.customInput}
                  value={customInput}
                  onChangeText={setCustomInput}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="Ví dụ: a1b2c3 hoặc https://dns.nextdns.io/a1b2c3"
                  placeholderTextColor="#64748b"
                />
              </View>
            )}

            <TouchableOpacity
              style={styles.exportButton}
              onPress={handleExport}
              disabled={exporting}
            >
              {exporting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.exportButtonText}>
                  Xuất file DNS (.mobileconfig)
                </Text>
              )}
            </TouchableOpacity>

            <View style={styles.guideCard}>
              <Text style={styles.guideTitle}>Cách cài đặt trên iPhone (3 bước)</Text>
              <Text style={styles.guideStep}>
                1. Bấm nút "Xuất file DNS (.mobileconfig)" ở trên rồi chọn "Lưu vào Tệp" (Save to Files).
              </Text>
              <Text style={styles.guideStep}>
                2. Mở ứng dụng Tệp (Files) và chạm vào file .mobileconfig vừa lưu để nạp hồ sơ.
              </Text>
              <Text style={styles.guideStep}>
                3. Vào Cài đặt → Đã tải về hồ sơ (hoặc Cài đặt chung → Quản lý VPN & Thiết bị) → bấm Cài đặt.
              </Text>
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.58)",
    justifyContent: "flex-end",
  },
  backdropDismiss: {
    flex: 1,
  },
  sheetContainer: {
    backgroundColor: "#12161f",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderColor: "#252c3b",
  },
  handleRow: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 8,
  },
  handleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#64748b",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
    gap: 10,
  },
  headerLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  dnsBadgeBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#1e3a5f",
    alignItems: "center",
    justifyContent: "center",
  },
  dnsBadgeText: {
    color: "#93c5fd",
    fontSize: 12,
    fontWeight: "800",
  },
  headerTitle: {
    color: "#f8fafc",
    fontSize: 16.5,
    fontWeight: "700",
  },
  headerSubtitle: {
    color: "#94a3b8",
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#1e2534",
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: {
    color: "#cbd5e1",
    fontSize: 14,
    fontWeight: "700",
  },
  scrollBody: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingBottom: 16,
    gap: 10,
  },
  sectionLabel: {
    color: "#94a3b8",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 2,
  },
  providerCard: {
    backgroundColor: "#1a202c",
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: "#262f40",
  },
  providerCardActive: {
    borderColor: "#3b82f6",
    backgroundColor: "#1b263b",
  },
  providerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#60a5fa",
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#60a5fa",
  },
  providerName: {
    flex: 1,
    color: "#f8fafc",
    fontSize: 14,
    fontWeight: "700",
  },
  badgePill: {
    backgroundColor: "#263248",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgePillText: {
    color: "#93c5fd",
    fontSize: 10.5,
    fontWeight: "700",
  },
  providerDesc: {
    color: "#94a3b8",
    fontSize: 12,
    lineHeight: 17,
    marginTop: 6,
  },
  providerUrl: {
    color: "#60a5fa",
    fontSize: 11.5,
    marginTop: 5,
  },
  customBox: {
    backgroundColor: "#1a202c",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  customLabel: {
    color: "#cbd5e1",
    fontSize: 12.5,
    fontWeight: "600",
    marginBottom: 8,
  },
  customInput: {
    backgroundColor: "#12161f",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2b3548",
    color: "#f8fafc",
    paddingHorizontal: 12,
    height: 40,
    fontSize: 13,
  },
  exportButton: {
    backgroundColor: "#2563eb",
    borderRadius: 14,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  exportButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  guideCard: {
    backgroundColor: "#161b26",
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: "#242d3e",
    gap: 6,
  },
  guideTitle: {
    color: "#e2e8f0",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 2,
  },
  guideStep: {
    color: "#94a3b8",
    fontSize: 12,
    lineHeight: 17,
  },
});
