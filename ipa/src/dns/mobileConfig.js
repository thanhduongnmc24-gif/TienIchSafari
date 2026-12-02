export const DNS_PROVIDERS = [
  {
    id: "adguard",
    name: "AdGuard DNS (Khuyên dùng)",
    shortName: "AdGuard-DNS",
    badge: "Phổ biến",
    description: "Chặn quảng cáo banner, popup, tracker trên toàn bộ app & game iPhone.",
    serverUrl: "https://dns.adguard-dns.com/dns-query",
    serverAddresses: [
      "94.140.14.14",
      "94.140.15.15",
      "2a10:50c0::ad1:ff",
      "2a10:50c0::ad2:ff",
    ],
  },
  {
    id: "adguard-family",
    name: "AdGuard DNS Gia đình",
    shortName: "AdGuard-Family",
    badge: "An toàn",
    description: "Chặn quảng cáo, tracker, web độc hại và nội dung người lớn.",
    serverUrl: "https://family.adguard-dns.com/dns-query",
    serverAddresses: [
      "94.140.14.15",
      "94.140.15.16",
      "2a10:50c0::bad1:ff",
      "2a10:50c0::bad2:ff",
    ],
  },
  {
    id: "mullvad",
    name: "Mullvad Adblock DNS",
    shortName: "Mullvad-Adblock",
    badge: "Không log",
    description: "Chặn quảng cáo & theo dõi từ Mullvad (Thụy Điển), tốc độ cao, không lưu nhật ký.",
    serverUrl: "https://adblock.dns.mullvad.net/dns-query",
    serverAddresses: ["194.242.2.3", "2a07:e340::3"],
  },
  {
    id: "controld",
    name: "Control D (Ads & Tracking)",
    shortName: "ControlD-Ads",
    badge: "Nhanh",
    description: "Chặn quảng cáo, mã độc & tracker toàn hệ thống với hạ tầng Anycast.",
    serverUrl: "https://freedns.controld.com/p2",
    serverAddresses: [
      "76.76.2.2",
      "76.76.10.2",
      "2606:1a40::2",
      "2606:1a40:1::2",
    ],
  },
  {
    id: "custom",
    name: "NextDNS / DoH Tùy chỉnh",
    shortName: "Custom-DoH",
    badge: "Tùy chỉnh",
    description: "Nhập NextDNS Profile ID (vd: abc123) hoặc link DNS-over-HTTPS (https://...) bất kỳ.",
    serverUrl: "",
    serverAddresses: [],
  },
];

function generateUuidV4() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16).toUpperCase();
  });
}

function escapeXml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function normalizeCustomDohUrl(input) {
  const trimmed = (input || "").trim();
  if (!trimmed) {
    return "";
  }
  if (/^https:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^[a-zA-Z0-9_-]{4,16}$/.test(trimmed)) {
    return `https://dns.nextdns.io/${trimmed}`;
  }
  return `https://${trimmed}`;
}

export function buildDnsMobileConfig({ providerId, customInput }) {
  const provider =
    DNS_PROVIDERS.find((item) => item.id === providerId) || DNS_PROVIDERS[0];

  const isCustom = provider.id === "custom";
  const serverUrl = isCustom
    ? normalizeCustomDohUrl(customInput)
    : provider.serverUrl;

  if (!serverUrl || !serverUrl.startsWith("https://")) {
    throw new Error("Vui lòng nhập NextDNS ID hoặc đường dẫn DoH hợp lệ (bắt đầu bằng https://).");
  }

  const displayName = isCustom
    ? "Safari 2 - Custom AdBlock DNS"
    : `Safari 2 - ${provider.name.replace(/\s*\([^)]*\)/g, "")}`;

  const filename = `Safari2-${provider.shortName}.mobileconfig`;
  const innerUuid = generateUuidV4();
  const outerUuid = generateUuidV4();
  const safeId = provider.id.replace(/[^a-z0-9-]/gi, "");

  const addressesBlock =
    provider.serverAddresses && provider.serverAddresses.length > 0
      ? `        <key>ServerAddresses</key>
        <array>
${provider.serverAddresses
  .map((ip) => `          <string>${escapeXml(ip)}</string>`)
  .join("\n")}
        </array>\n`
      : "";

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>DNSSettings</key>
      <dict>
        <key>DNSProtocol</key>
        <string>HTTPS</string>
${addressesBlock}        <key>ServerURL</key>
        <string>${escapeXml(serverUrl)}</string>
      </dict>
      <key>PayloadDescription</key>
      <string>Chặn quảng cáo toàn hệ thống iPhone qua Encrypted DNS (DoH)</string>
      <key>PayloadDisplayName</key>
      <string>${escapeXml(displayName)}</string>
      <key>PayloadIdentifier</key>
      <string>com.duongnt.safari2.dns.${safeId}</string>
      <key>PayloadType</key>
      <string>com.apple.dnsSettings.managed</string>
      <key>PayloadUUID</key>
      <string>${innerUuid}</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>ProhibitDisablement</key>
      <false/>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>Hồ sơ cấu hình DNS chặn quảng cáo cho tất cả ứng dụng trên iPhone</string>
  <key>PayloadDisplayName</key>
  <string>${escapeXml(displayName)}</string>
  <key>PayloadIdentifier</key>
  <string>com.duongnt.safari2.profile.${safeId}</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>${outerUuid}</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`;

  return {
    filename,
    displayName,
    serverUrl,
    xml,
  };
}
