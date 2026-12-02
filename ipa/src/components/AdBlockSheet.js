import React, { useMemo, useState } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Switch,
  ScrollView,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  SafeAreaView,
} from "react-native";
import {
  FILTER_LIST_CATALOG,
  formatRuleCount,
  formatRelativeUpdateTime,
} from "../adblock/filterLists";

export default function AdBlockSheet({
  visible,
  onClose,
  config,
  onToggleMaster,
  onToggleShield,
  onToggleFilterList,
  onApplyMinimalMode,
  onUpdateFilters,
  isUpdatingFilters,
  lastUpdatedAt,
  pageBlockedCount,
  sessionBlockedCount,
  totalRuleCount,
  enabledFilterCount,
  perListRuleCounts,
  customFiltersText,
  onSaveCustomFilters,
  currentHostname,
  onOpenDnsModal,
}) {
  const [activeTab, setActiveTab] = useState("overview"); // overview | lists | custom
  const [draftCustom, setDraftCustom] = useState(customFiltersText || "");
  const [listSearch, setListSearch] = useState("");

  React.useEffect(() => {
    setDraftCustom(customFiltersText || "");
  }, [customFiltersText, visible]);

  const groupedLists = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    const groups = {};
    for (const item of FILTER_LIST_CATALOG) {
      if (q && !item.name.toLowerCase().includes(q) && !item.group.toLowerCase().includes(q)) {
        continue;
      }
      if (!groups[item.group]) {
        groups[item.group] = [];
      }
      groups[item.group].push(item);
    }
    return Object.entries(groups);
  }, [listSearch]);

  const formattedRules = formatRuleCount(totalRuleCount);
  const totalFilterCount = FILTER_LIST_CATALOG.length;

  function appendCustomRule(ruleLine) {
    const trimmed = (draftCustom || "").trim();
    const next = trimmed ? `${trimmed}\n${ruleLine}` : ruleLine;
    setDraftCustom(next);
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
          {/* Drag Handle */}
          <View style={styles.handleRow}>
            <View style={styles.handleBar} />
          </View>

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.shieldIconBox}>
                <Text style={styles.shieldIconText}>🛡</Text>
              </View>
              <View>
                <Text style={styles.headerTitle}>uBlock Origin</Text>
                <Text style={styles.headerSubtitle}>
                  {formattedRules} quy tắc • {enabledFilterCount}/{totalFilterCount} bộ lọc
                </Text>
              </View>
            </View>

            <Switch
              value={config.enabled}
              onValueChange={onToggleMaster}
              trackColor={{ false: "#334155", true: "#e2e8f0" }}
              thumbColor={config.enabled ? "#0f172a" : "#94a3b8"}
              ios_backgroundColor="#334155"
            />
          </View>

          {/* Segmented Control */}
          <View style={styles.tabBar}>
            <TouchableOpacity
              style={[styles.tabItem, activeTab === "overview" && styles.tabItemActive]}
              onPress={() => setActiveTab("overview")}
            >
              <Text
                style={[styles.tabText, activeTab === "overview" && styles.tabTextActive]}
                numberOfLines={1}
              >
                Tổng quan
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabItem, activeTab === "lists" && styles.tabItemActive]}
              onPress={() => setActiveTab("lists")}
            >
              <Text
                style={[styles.tabText, activeTab === "lists" && styles.tabTextActive]}
                numberOfLines={1}
              >
                Danh sách bộ lọc
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabItem, activeTab === "custom" && styles.tabItemActive]}
              onPress={() => setActiveTab("custom")}
            >
              <Text
                style={[styles.tabText, activeTab === "custom" && styles.tabTextActive]}
                numberOfLines={1}
              >
                Bộ lọc cá nhân
              </Text>
            </TouchableOpacity>
          </View>

          {/* Tab Body */}
          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {activeTab === "overview" && (
              <>
                {/* Power & Stats Card */}
                <View style={styles.card}>
                  <TouchableOpacity
                    style={styles.statusRow}
                    activeOpacity={0.75}
                    onPress={() => onToggleMaster(!config.enabled)}
                  >
                    <View
                      style={[
                        styles.powerCircle,
                        config.enabled ? styles.powerCircleOn : styles.powerCircleOff,
                      ]}
                    >
                      <Text
                        style={[
                          styles.powerGlyph,
                          config.enabled ? styles.powerGlyphOn : styles.powerGlyphOff,
                        ]}
                      >
                        ⏻
                      </Text>
                    </View>
                    <View style={styles.statusTextWrap}>
                      <Text style={styles.statusTitle}>
                        {config.enabled
                          ? "Đang bật toàn trình duyệt"
                          : "Đã tắt trình chặn quảng cáo"}
                      </Text>
                      <Text style={styles.statusSub}>
                        {formatRelativeUpdateTime(lastUpdatedAt)}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <View style={styles.statsRow}>
                    <View style={styles.statBox}>
                      <Text style={[styles.statValue, styles.statValueRed]}>
                        {pageBlockedCount}
                      </Text>
                      <Text style={styles.statLabel}>Trang này</Text>
                    </View>

                    <View style={styles.statBox}>
                      <Text style={styles.statValue}>{sessionBlockedCount}</Text>
                      <Text style={styles.statLabel}>Phiên này</Text>
                    </View>

                    <View style={styles.statBox}>
                      <Text style={styles.statValue}>{formattedRules}</Text>
                      <Text style={styles.statLabel}>Quy tắc</Text>
                    </View>
                  </View>
                </View>

                {/* Lá chắn bảo vệ */}
                <View style={styles.card}>
                  <Text style={styles.sectionLabel}>Lá chắn bảo vệ</Text>

                  <View style={styles.shieldRow}>
                    <View style={styles.shieldTextCol}>
                      <Text style={styles.shieldTitle}>
                        Chặn chuyển hướng & Clickjack
                      </Text>
                      <Text style={styles.shieldDesc}>
                        Chặn nhảy trang quảng cáo khi bấm Play video hoặc chạm phần tử trên web
                      </Text>
                    </View>
                    <Switch
                      value={config.blockRedirectsAndClickjack}
                      disabled={!config.enabled}
                      onValueChange={(v) =>
                        onToggleShield("blockRedirectsAndClickjack", v)
                      }
                      trackColor={{ false: "#334155", true: "#e2e8f0" }}
                      thumbColor={config.blockRedirectsAndClickjack ? "#0f172a" : "#94a3b8"}
                      ios_backgroundColor="#334155"
                    />
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.shieldRow}>
                    <View style={styles.shieldTextCol}>
                      <Text style={styles.shieldTitle}>
                        Xóa khoảng trống quảng cáo chính xác
                      </Text>
                      <Text style={styles.shieldDesc}>
                        Chỉ thu gọn khung trống của quảng cáo đã chặn, bảo vệ ảnh bìa & bố cục web
                      </Text>
                    </View>
                    <Switch
                      value={config.collapseAdSpaces}
                      disabled={!config.enabled}
                      onValueChange={(v) => onToggleShield("collapseAdSpaces", v)}
                      trackColor={{ false: "#334155", true: "#e2e8f0" }}
                      thumbColor={config.collapseAdSpaces ? "#0f172a" : "#94a3b8"}
                      ios_backgroundColor="#334155"
                    />
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.shieldRow}>
                    <View style={styles.shieldTextCol}>
                      <Text style={styles.shieldTitle}>
                        Chặn popup & widget dính màn hình
                      </Text>
                      <Text style={styles.shieldDesc}>
                        Xóa banner GIF/nhà cái nổi, thanh catfish & hộp thoại giả che màn hình
                      </Text>
                    </View>
                    <Switch
                      value={config.blockPopupsAndSticky}
                      disabled={!config.enabled}
                      onValueChange={(v) =>
                        onToggleShield("blockPopupsAndSticky", v)
                      }
                      trackColor={{ false: "#334155", true: "#e2e8f0" }}
                      thumbColor={config.blockPopupsAndSticky ? "#0f172a" : "#94a3b8"}
                      ios_backgroundColor="#334155"
                    />
                  </View>
                </View>

                {/* Chế độ Tối giản */}
                <View style={[styles.card, styles.minimalCard]}>
                  <View style={styles.minimalIconBox}>
                    <Text style={styles.minimalIconText}>☰</Text>
                  </View>
                  <View style={styles.minimalTextCol}>
                    <Text style={styles.minimalTitle}>
                      Chế độ Tối giản (Chỉ uBlock Ads)
                    </Text>
                    <Text style={styles.minimalDesc}>
                      Tắt mọi chế độ chặn nâng cao & chỉ giữ duy nhất uBlock filters – Ads
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.applyPill}
                    onPress={onApplyMinimalMode}
                  >
                    <Text style={styles.applyPillText}>Áp dụng</Text>
                  </TouchableOpacity>
                </View>

                {/* Cập nhật bộ lọc */}
                <TouchableOpacity
                  style={styles.updateButton}
                  onPress={onUpdateFilters}
                  disabled={isUpdatingFilters}
                >
                  {isUpdatingFilters ? (
                    <ActivityIndicator size="small" color="#f8fafc" />
                  ) : (
                    <Text style={styles.updateButtonIcon}>↻</Text>
                  )}
                  <Text style={styles.updateButtonText}>
                    {isUpdatingFilters ? "Đang cập nhật bộ lọc..." : "Cập nhật bộ lọc"}
                  </Text>
                </TouchableOpacity>

                {/* Xuất file DNS chặn quảng cáo toàn iPhone */}
                <View style={[styles.card, styles.dnsCard]}>
                  <View style={styles.dnsIconBox}>
                    <Text style={styles.dnsIconText}>DNS</Text>
                  </View>
                  <View style={styles.minimalTextCol}>
                    <Text style={styles.minimalTitle}>
                      DNS chặn quảng cáo toàn iPhone
                    </Text>
                    <Text style={styles.minimalDesc}>
                      Xuất file .mobileconfig để chặn quảng cáo cho tất cả app khác trên máy
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.dnsPill}
                    onPress={onOpenDnsModal}
                  >
                    <Text style={styles.dnsPillText}>Xuất DNS</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {activeTab === "lists" && (
              <>
                <TextInput
                  style={styles.searchInput}
                  value={listSearch}
                  onChangeText={setListSearch}
                  placeholder="Tìm kiếm bộ lọc..."
                  placeholderTextColor="#64748b"
                />

                {groupedLists.map(([groupName, items]) => (
                  <View key={groupName} style={styles.card}>
                    <Text style={styles.sectionLabel}>{groupName}</Text>
                    {items.map((item, idx) => {
                      const isOn = config.enabledFilterIds.includes(item.id);
                      const count =
                        (perListRuleCounts && perListRuleCounts[item.id]) ||
                        item.defaultRules;
                      return (
                        <View key={item.id}>
                          {idx > 0 && <View style={styles.divider} />}
                          <View style={styles.shieldRow}>
                            <View style={styles.shieldTextCol}>
                              <Text style={styles.shieldTitle}>{item.name}</Text>
                              <Text style={styles.shieldDesc}>
                                {formatRuleCount(count)} quy tắc
                              </Text>
                            </View>
                            <Switch
                              value={isOn}
                              onValueChange={(v) => onToggleFilterList(item.id, v)}
                              trackColor={{ false: "#334155", true: "#e2e8f0" }}
                              thumbColor={isOn ? "#0f172a" : "#94a3b8"}
                              ios_backgroundColor="#334155"
                            />
                          </View>
                        </View>
                      );
                    })}
                  </View>
                ))}
              </>
            )}

            {activeTab === "custom" && (
              <View style={styles.card}>
                <Text style={styles.sectionLabel}>Bộ lọc cá nhân</Text>
                <Text style={styles.customHint}>
                  Mỗi dòng 1 quy tắc: ||domain.com^ (chặn), @@||domain.com^ (cho phép), ##.ad-banner (ẩn phần tử).
                </Text>

                {Boolean(currentHostname) && (
                  <View style={styles.quickChipRow}>
                    <TouchableOpacity
                      style={styles.quickChip}
                      onPress={() => appendCustomRule(`||${currentHostname}^`)}
                    >
                      <Text style={styles.quickChipText}>
                        + Chặn {currentHostname}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.quickChip}
                      onPress={() => appendCustomRule(`@@||${currentHostname}^`)}
                    >
                      <Text style={styles.quickChipText}>
                        + Bỏ qua {currentHostname}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                <TextInput
                  style={styles.customEditor}
                  value={draftCustom}
                  onChangeText={setDraftCustom}
                  multiline={true}
                  textAlignVertical="top"
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder={"! Ví dụ:\n||ads.example.com^\n##.banner-nhacai"}
                  placeholderTextColor="#64748b"
                />

                <TouchableOpacity
                  style={styles.saveCustomBtn}
                  onPress={() => onSaveCustomFilters(draftCustom)}
                >
                  <Text style={styles.saveCustomBtnText}>Lưu & Áp dụng bộ lọc</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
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
    paddingBottom: 12,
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
    marginTop: 4,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  shieldIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#1e2534",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#2c3548",
  },
  shieldIconText: {
    fontSize: 20,
  },
  headerTitle: {
    color: "#f8fafc",
    fontSize: 17,
    fontWeight: "700",
  },
  headerSubtitle: {
    color: "#94a3b8",
    fontSize: 12.5,
    marginTop: 2,
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#181d28",
    borderRadius: 12,
    padding: 3,
    marginBottom: 14,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  tabItemActive: {
    backgroundColor: "#283142",
  },
  tabText: {
    color: "#94a3b8",
    fontSize: 12.5,
    fontWeight: "600",
  },
  tabTextActive: {
    color: "#f8fafc",
  },
  scrollBody: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingBottom: 18,
    gap: 12,
  },
  card: {
    backgroundColor: "#1a202c",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#262f40",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 14,
  },
  powerCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  powerCircleOn: {
    backgroundColor: "#262e3f",
    borderColor: "#cbd5e1",
  },
  powerCircleOff: {
    backgroundColor: "#151922",
    borderColor: "#475569",
  },
  powerGlyph: {
    fontSize: 20,
    fontWeight: "700",
  },
  powerGlyphOn: {
    color: "#f8fafc",
  },
  powerGlyphOff: {
    color: "#64748b",
  },
  statusTextWrap: {
    flex: 1,
  },
  statusTitle: {
    color: "#f8fafc",
    fontSize: 15,
    fontWeight: "700",
  },
  statusSub: {
    color: "#94a3b8",
    fontSize: 12.5,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
  },
  statBox: {
    flex: 1,
    backgroundColor: "#141923",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#222938",
  },
  statValue: {
    color: "#f8fafc",
    fontSize: 17,
    fontWeight: "800",
  },
  statValueRed: {
    color: "#f87171",
  },
  statLabel: {
    color: "#94a3b8",
    fontSize: 11.5,
    marginTop: 4,
  },
  sectionLabel: {
    color: "#94a3b8",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 10,
  },
  shieldRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 4,
  },
  shieldTextCol: {
    flex: 1,
  },
  shieldTitle: {
    color: "#f1f5f9",
    fontSize: 14,
    fontWeight: "700",
  },
  shieldDesc: {
    color: "#94a3b8",
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  divider: {
    height: 1,
    backgroundColor: "#252e3f",
    marginVertical: 10,
  },
  minimalCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  minimalIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#232a3a",
    alignItems: "center",
    justifyContent: "center",
  },
  minimalIconText: {
    color: "#cbd5e1",
    fontSize: 16,
  },
  minimalTextCol: {
    flex: 1,
  },
  minimalTitle: {
    color: "#f1f5f9",
    fontSize: 13.5,
    fontWeight: "700",
  },
  minimalDesc: {
    color: "#94a3b8",
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 2,
  },
  applyPill: {
    backgroundColor: "#e2e8f0",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  applyPillText: {
    color: "#0f172a",
    fontSize: 12.5,
    fontWeight: "700",
  },
  updateButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#171c26",
    borderWidth: 1,
    borderColor: "#2c3648",
  },
  updateButtonIcon: {
    color: "#e2e8f0",
    fontSize: 16,
    fontWeight: "700",
  },
  updateButtonText: {
    color: "#f8fafc",
    fontSize: 14,
    fontWeight: "600",
  },
  dnsCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderColor: "#334155",
  },
  dnsIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#1e3a5f",
    alignItems: "center",
    justifyContent: "center",
  },
  dnsIconText: {
    color: "#93c5fd",
    fontSize: 11,
    fontWeight: "800",
  },
  dnsPill: {
    backgroundColor: "#3b82f6",
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
  },
  dnsPillText: {
    color: "#ffffff",
    fontSize: 12.5,
    fontWeight: "700",
  },
  searchInput: {
    backgroundColor: "#1a202c",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2a3345",
    color: "#f8fafc",
    paddingHorizontal: 12,
    height: 40,
    fontSize: 13.5,
  },
  customHint: {
    color: "#94a3b8",
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 10,
  },
  quickChipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  quickChip: {
    backgroundColor: "#242d3e",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#334155",
  },
  quickChipText: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "600",
  },
  customEditor: {
    backgroundColor: "#12161f",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2b3548",
    color: "#e2e8f0",
    minHeight: 140,
    padding: 12,
    fontSize: 13,
    fontFamily: "Courier",
    marginBottom: 12,
  },
  saveCustomBtn: {
    backgroundColor: "#e2e8f0",
    borderRadius: 12,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  saveCustomBtnText: {
    color: "#0f172a",
    fontSize: 14,
    fontWeight: "700",
  },
});
