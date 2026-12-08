import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DarkRadialBackground from "../../components/DarkRadialBackground";
import {
  getProductStock,
  money,
  productAmount,
  store,
} from "../../data/demoStore";

export default function CartScreen() {
  const router = useRouter();
  const { name: rawName } = useLocalSearchParams();
  const name = Array.isArray(rawName) ? rawName[0] : rawName || "Student";
  const [cart, setCart] = useState([...store.cart]);
  const [selected, setSelected] = useState(() => cart.map(() => true));
  const selectedItems = cart.filter((_, index) => selected[index]);
  const total = useMemo(
    () =>
      selectedItems.reduce(
        (sum, item) => sum + productAmount(item) * (item.quantity || 1),
        0,
      ),
    [selectedItems],
  );
  const save = (next) => {
    store.cart = next;
    setCart(next);
    setSelected(next.map((_, index) => selected[index] ?? true));
  };
  const updateQuantity = (index, amount) => {
    const item = cart[index];
    const quantity = Math.max(1, (item.quantity || 1) + amount);
    if (quantity > getProductStock(item, item.size))
      return Alert.alert(
        "Stock limit",
        `Only ${getProductStock(item, item.size)} available for ${item.name}${item.size ? `, size ${item.size}` : ""}.`,
      );
    save(
      cart.map((entry, i) => (i === index ? { ...entry, quantity } : entry)),
    );
  };
  const remove = (index) => {
    const nextCart = cart.filter((_, i) => i !== index);
    store.cart = nextCart;
    setCart(nextCart);
    setSelected((current) => current.filter((_, i) => i !== index));
  };
  const toggleSelected = (index) =>
    setSelected((current) => current.map((value, i) => i === index ? !value : value));
  const sizesFor = (item) => {
    const hasSizes = item.hasSizes ?? (!/accessor/i.test(item.category || "") && !/lanyard/i.test(item.name));
    return hasSizes ? (item.sizes || ["S", "M", "L", "XL"]) : [];
  };
  const updateSize = (index, size) => {
    const item = cart[index];
    if ((item.quantity || 1) > getProductStock(item, size))
      return Alert.alert("Stock limit", `Only ${getProductStock(item, size)} available for ${item.name}, size ${size}.`);
    save(cart.map((entry, i) => i === index ? { ...entry, size } : entry));
  };
  const goBack = () =>
    router.replace({ pathname: "/student/dashboard", params: { name } });

  return (
    <SafeAreaView style={styles.safe}>
      <DarkRadialBackground />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity onPress={goBack}>
            <Text style={styles.back}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Your cart</Text>
          <View style={{ width: 48 }} />
        </View>
        <Text style={styles.subtitle}>Review your items before checkout.</Text>
        {cart.length ? (
          cart.map((item, index) => (
            <ReanimatedSwipeable
              key={`${item.id}-${index}`}
              overshootRight={false}
              rightThreshold={36}
              renderRightActions={() => (
                <TouchableOpacity
                  onPress={() => remove(index)}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.name} from cart`}
                  style={styles.swipeRemove}
                >
                  <View style={styles.trashIcon}>
                    <View style={styles.trashHandle} />
                    <View style={styles.trashLid} />
                    <View style={styles.trashBody}>
                      <View style={styles.trashSlot} />
                      <View style={styles.trashSlot} />
                    </View>
                  </View>
                  <Text style={styles.swipeRemoveText}>Remove</Text>
                </TouchableOpacity>
              )}
            >
            <View style={styles.card}>
              <TouchableOpacity
                onPress={() => toggleSelected(index)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: Boolean(selected[index]) }}
                accessibilityLabel={`${selected[index] ? "Remove" : "Select"} ${item.name} ${selected[index] ? "from" : "for"} checkout`}
                style={[styles.checkbox, selected[index] && styles.checkboxSelected]}
              ><View style={[styles.selectionDot, selected[index] && styles.selectionDotSelected]} /></TouchableOpacity>
              <Image
                source={item.image}
                resizeMode="contain"
                style={styles.image}
              />
              <View style={styles.info}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.price}>
                  {item.price}
                  {item.size ? `  ·  Size ${item.size}` : ""}
                </Text>
                {sizesFor(item).length > 0 && (
                  <View style={styles.sizeOptions}>
                    {sizesFor(item).map((size) => (
                      <TouchableOpacity key={size} onPress={() => updateSize(index, size)} style={[styles.sizeOption, item.size === size && styles.sizeOptionSelected]} accessibilityRole="button" accessibilityState={{ selected: item.size === size }}>
                        <Text style={[styles.sizeOptionText, item.size === size && styles.sizeOptionTextSelected]}>{size}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
                <View style={styles.actions}>
                  <View style={styles.quantity}>
                    <TouchableOpacity
                      onPress={() => updateQuantity(index, -1)}
                      style={styles.qtyButton}
                    >
                      <Text style={styles.qtyText}>−</Text>
                    </TouchableOpacity>
                    <Text style={styles.qtyValue}>{item.quantity || 1}</Text>
                    <TouchableOpacity
                      onPress={() => updateQuantity(index, 1)}
                      style={styles.qtyButton}
                    >
                      <Text style={styles.qtyText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </View>
            </ReanimatedSwipeable>
          ))
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Your cart is empty</Text>
            <Text style={styles.muted}>
              Browse the collection to find your next favorite.
            </Text>
            <TouchableOpacity style={styles.primary} onPress={goBack}>
              <Text style={styles.primaryText}>Browse merch</Text>
            </TouchableOpacity>
          </View>
        )}
        <View style={styles.summary}>
          <Text style={styles.sectionTitle}>Selected items total</Text>
          <Text style={styles.muted}>{selectedItems.length} of {cart.length} items selected for checkout</Text>
          <View style={[styles.totalRow, { marginTop: 15 }]}>
            <Text style={styles.totalLabel}>Subtotal</Text>
            <Text style={styles.total}>{money(total)}</Text>
          </View>
          <TouchableOpacity
            disabled={!selectedItems.length}
            style={[styles.primary, !selectedItems.length && styles.disabled]}
            onPress={() => {
              store.checkoutCartSelection = selectedItems.map((item) => ({ ...item }));
              router.push({ pathname: "/student/checkout", params: { name } });
            }}
          >
            <Text style={styles.primaryText}>Continue to checkout</Text>
          </TouchableOpacity>
        </View>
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
    marginBottom: 12,
  },
  back: { color: "#D9B45B", fontWeight: "700", fontSize: 36 },
  title: { color: "#FFF", fontSize: 22, fontWeight: "700" },
  subtitle: { color: "#D4DEE8", fontSize: 13, marginBottom: 17 },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 12,
    marginBottom: 11,
    flexDirection: "row",
    gap: 12,
    borderWidth: 1,
    borderColor: "#E7E2D6",
  },
  image: {
    width: 84,
    height: 96,
    backgroundColor: "#F1F4F5",
    borderRadius: 11,
  },
  checkbox: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: "#B9C1C8", alignItems: "center", justifyContent: "center", alignSelf: "center" },
  checkboxSelected: { borderColor: "#173B5B" },
  selectionDot: { width: 12, height: 12, borderRadius: 6 },
  selectionDotSelected: { backgroundColor: "#173B5B" },
  info: { flex: 1, justifyContent: "center" },
  itemName: { color: "#0B1F33", fontSize: 14, fontWeight: "700" },
  price: { color: "#9A741E", fontSize: 13, fontWeight: "700", marginTop: 5 },
  sizeOptions: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 9 },
  sizeOption: { minWidth: 34, height: 32, paddingHorizontal: 8, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#D8D2C5", borderRadius: 8 },
  sizeOptionSelected: { backgroundColor: "#173B5B", borderColor: "#173B5B" },
  sizeOptionText: { color: "#0B1F33", fontSize: 11, fontWeight: "700" },
  sizeOptionTextSelected: { color: "#FFFFFF" },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  quantity: { flexDirection: "row", alignItems: "center", gap: 10 },
  qtyButton: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#F8F3E5",
    alignItems: "center",
    justifyContent: "center",
  },
  qtyText: { color: "#80651F", fontSize: 17, fontWeight: "700" },
  qtyValue: { color: "#0B1F33", fontWeight: "700" },
  swipeRemove: { width: 82, marginBottom: 11, borderRadius: 16, backgroundColor: "#C93636", alignItems: "center", justifyContent: "center", gap: 4 },
  trashIcon: { width: 23, height: 25, alignItems: "center", justifyContent: "flex-end" },
  trashHandle: { position: "absolute", top: 0, width: 7, height: 3, borderTopWidth: 2, borderLeftWidth: 2, borderRightWidth: 2, borderColor: "#FFFFFF", borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  trashLid: { position: "absolute", top: 4, width: 19, height: 2, borderRadius: 1, backgroundColor: "#FFFFFF" },
  trashBody: { width: 15, height: 17, borderWidth: 2, borderTopWidth: 0, borderColor: "#FFFFFF", borderBottomLeftRadius: 3, borderBottomRightRadius: 3, flexDirection: "row", justifyContent: "center", gap: 3, paddingTop: 3 },
  trashSlot: { width: 1.5, height: 8, borderRadius: 1, backgroundColor: "#FFFFFF" },
  swipeRemoveText: { color: "#FFFFFF", fontWeight: "700", fontSize: 10 },
  summary: {
    backgroundColor: "#FFF",
    borderRadius: 17,
    padding: 16,
    marginTop: 5,
    borderWidth: 1,
    borderColor: "#E7E2D6",
  },
  sectionTitle: {
    color: "#0B1F33",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: { color: "#0B1F33", fontSize: 15, fontWeight: "700" },
  total: { color: "#0B1F33", fontSize: 22, fontWeight: "700" },
  muted: { color: "#69798A", fontSize: 12, lineHeight: 18, marginTop: 7 },
  primary: {
    alignItems: "center",
    backgroundColor: "#D9B45B",
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 15,
  },
  primaryText: { color: "#0B1F33", fontWeight: "700", fontSize: 14 },
  disabled: { opacity: 0.5 },
  empty: {
    backgroundColor: "#FFF",
    borderRadius: 17,
    padding: 22,
    alignItems: "center",
    marginBottom: 12,
  },
});
