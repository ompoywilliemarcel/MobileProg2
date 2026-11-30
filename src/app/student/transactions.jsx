import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DarkRadialBackground from "../../components/DarkRadialBackground";
import { loadSavedOrders, money, store } from "../../data/demoStore";

export default function StudentTransactionsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const name = Array.isArray(params.name)
    ? params.name[0]
    : params.name || "Student";
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let isCurrent = true;
      setLoading(true);
      loadSavedOrders()
        .then(() => {
          if (!isCurrent) return;
          setOrders(
            store.orders
              .filter(
                (order) =>
                  String(order.customer || "").trim().toLowerCase() ===
                  String(name).trim().toLowerCase(),
              )
              .sort(
                (first, second) =>
                  new Date(second.createdAt || 0).getTime() -
                  new Date(first.createdAt || 0).getTime(),
              ),
          );
          setLoadError(false);
        })
        .catch(() => {
          if (isCurrent) setLoadError(true);
        })
        .finally(() => {
          if (isCurrent) setLoading(false);
        });
      return () => {
        isCurrent = false;
      };
    }, [name]),
  );

  const openReceipt = (orderId) =>
    router.push({
      pathname: "/student/order-confirmation",
      params: { name, orderId },
    });

  return (
    <SafeAreaView style={styles.safe}>
      <DarkRadialBackground />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() =>
              router.replace({ pathname: "/student/dashboard", params: { name } })
            }
            accessibilityRole="button"
            accessibilityLabel="Back to shop"
          >
            <Text style={styles.back}>‹ Shop</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Transactions</Text>
          <View style={styles.headerSpacer} />
        </View>

        <Text style={styles.subtitle}>
          Your order history and receipts, saved for whenever you need them.
        </Text>

        <View style={styles.notice}>
          <View style={styles.noticeIcon}>
            <Text style={styles.noticeIconText}>✓</Text>
          </View>
          <View style={styles.noticeCopy}>
            <Text style={styles.noticeTitle}>Receipts stay here</Text>
            <Text style={styles.noticeBody}>
              Open any transaction to view its receipt again.
            </Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>ORDER HISTORY</Text>
        {loading ? (
          <View style={styles.emptyCard}>
            <Text style={styles.muted}>Loading your transactions…</Text>
          </View>
        ) : loadError ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Couldn’t load transactions</Text>
            <Text style={styles.muted}>Please return and try again.</Text>
          </View>
        ) : orders.length ? (
          orders.map((order) => (
            <View key={order.id} style={styles.orderCard}>
              <View style={styles.cardTop}>
                <View style={styles.orderMark}>
                  <Text style={styles.orderMarkText}>₱</Text>
                </View>
                <View style={styles.orderHeading}>
                  <Text style={styles.orderId}>{order.id}</Text>
                  <Text style={styles.orderDate}>
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleString("en-PH", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })
                      : order.date || "Date unavailable"}
                  </Text>
                </View>
                <View style={styles.statusPill}>
                  <Text style={styles.statusText}>{order.status || "Received"}</Text>
                </View>
              </View>

              <Text style={styles.items} numberOfLines={2}>
                {order.item ||
                  (order.items || []).map((item) => item.name).join(", ") ||
                  "Order items"}
              </Text>

              <View style={styles.cardBottom}>
                <View>
                  <Text style={styles.paymentLabel}>PAID WITH</Text>
                  <Text style={styles.paymentMethod}>{order.method || "—"}</Text>
                </View>
                <View style={styles.totalWrap}>
                  <Text style={styles.paymentLabel}>TOTAL</Text>
                  <Text style={styles.total}>{money(order.total)}</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.receiptButton}
                onPress={() => openReceipt(order.id)}
                accessibilityRole="button"
                accessibilityLabel={`View receipt for order ${order.id}`}
              >
                <Text style={styles.receiptButtonText}>View receipt  ›</Text>
              </TouchableOpacity>
            </View>
          ))
        ) : (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Text style={styles.emptyIconText}>▤</Text>
            </View>
            <Text style={styles.emptyTitle}>No transactions yet</Text>
            <Text style={styles.muted}>
              Completed orders will show up here with a receipt you can reopen.
            </Text>
            <TouchableOpacity
              style={styles.shopButton}
              onPress={() =>
                router.replace({ pathname: "/student/dashboard", params: { name } })
              }
            >
              <Text style={styles.shopButtonText}>Explore the collection</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#061525" },
  content: {
    padding: 20,
    paddingBottom: 40,
    maxWidth: 760,
    width: "100%",
    alignSelf: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  back: { color: "#D9B45B", fontSize: 14, fontWeight: "800" },
  title: { color: "#FFF", fontSize: 22, fontWeight: "800" },
  headerSpacer: { width: 44 },
  subtitle: { color: "#D4DEE8", fontSize: 13, lineHeight: 19, marginBottom: 18 },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 15,
    backgroundColor: "rgba(255,255,255,0.09)",
    borderColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderRadius: 15,
    marginBottom: 24,
  },
  noticeIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#D9B45B",
    alignItems: "center",
    justifyContent: "center",
  },
  noticeIconText: { color: "#0B1F33", fontSize: 20, fontWeight: "900" },
  noticeCopy: { flex: 1 },
  noticeTitle: { color: "#FFF", fontSize: 13, fontWeight: "800" },
  noticeBody: { color: "#D4DEE8", fontSize: 11, lineHeight: 16, marginTop: 3 },
  sectionLabel: {
    color: "#D9B45B",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.3,
    marginBottom: 10,
  },
  orderCard: {
    backgroundColor: "#FFF",
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#E7E2D6",
    padding: 15,
    marginBottom: 12,
  },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  orderMark: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "#F8F3E5",
    alignItems: "center",
    justifyContent: "center",
  },
  orderMarkText: { color: "#80651F", fontSize: 21, fontWeight: "900" },
  orderHeading: { flex: 1 },
  orderId: { color: "#0B1F33", fontSize: 14, fontWeight: "900" },
  orderDate: { color: "#69798A", fontSize: 10, marginTop: 4 },
  statusPill: {
    backgroundColor: "#F1F4F5",
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 6,
    maxWidth: 120,
  },
  statusText: { color: "#445365", fontSize: 9, fontWeight: "800" },
  items: { color: "#445365", fontSize: 12, lineHeight: 18, marginTop: 14 },
  cardBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderColor: "#EEF0F2",
    marginTop: 13,
    paddingTop: 12,
  },
  paymentLabel: { color: "#8995A2", fontSize: 9, fontWeight: "800", letterSpacing: 0.7 },
  paymentMethod: { color: "#0B1F33", fontSize: 12, fontWeight: "700", marginTop: 4 },
  totalWrap: { alignItems: "flex-end" },
  total: { color: "#0B1F33", fontSize: 16, fontWeight: "900", marginTop: 2 },
  receiptButton: {
    alignItems: "center",
    backgroundColor: "#0B1F33",
    borderRadius: 11,
    paddingVertical: 12,
    marginTop: 13,
  },
  receiptButtonText: { color: "#FFF", fontSize: 12, fontWeight: "800" },
  emptyCard: {
    alignItems: "center",
    backgroundColor: "#FFF",
    borderRadius: 17,
    padding: 24,
    borderWidth: 1,
    borderColor: "#E7E2D6",
  },
  emptyIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: "#F8F3E5",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyIconText: { color: "#80651F", fontSize: 24, fontWeight: "800" },
  emptyTitle: { color: "#0B1F33", fontSize: 16, fontWeight: "900", textAlign: "center" },
  muted: { color: "#69798A", fontSize: 12, lineHeight: 18, textAlign: "center", marginTop: 6 },
  shopButton: {
    backgroundColor: "#D9B45B",
    borderRadius: 11,
    paddingHorizontal: 18,
    paddingVertical: 12,
    marginTop: 16,
  },
  shopButtonText: { color: "#0B1F33", fontSize: 12, fontWeight: "900" },
});
