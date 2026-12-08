import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  Alert,
  Image,
  Modal,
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
import { products as catalogProducts } from "../../data/products";

const times = [
  "9 AM",
  "10 AM",
  "11 AM",
  "12 PM",
  "1 PM",
  "2 PM",
  "3 PM",
  "4 PM",
];

export default function CheckoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const name = Array.isArray(params.name)
    ? params.name[0]
    : params.name || "Student";
  const productId = Array.isArray(params.productId)
    ? params.productId[0]
    : params.productId;
  const size = Array.isArray(params.size) ? params.size[0] : params.size;
  const directProduct = productId
    ? [...store.products, ...catalogProducts].find(
        (item) => item.id === Number(productId),
      )
    : null;
  const [items, setItems] = useState(
    directProduct
      ? [{ ...directProduct, size: size || null, quantity: 1 }]
      : [...(store.checkoutCartSelection?.length ? store.checkoutCartSelection : store.cart)],
  );
  const [paymentMethod, setPaymentMethod] = useState(
    store.checkoutMethod || "GCash",
  );
  const [pickupDate, setPickupDate] = useState(null);
  const [today, setToday] = useState(() => new Date());
  const [calendarDate, setCalendarDate] = useState(() => new Date());
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [pickupTime, setPickupTime] = useState(
    store.checkoutPickupTime || "10 AM",
  );
  const total = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + productAmount(item) * (item.quantity || 1),
        0,
      ),
    [items],
  );
  const openPickupCalendar = () => {
    const now = new Date();
    setToday(now);
    setCalendarDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setCalendarVisible(true);
  };
  const moveCalendarMonth = (amount) => {
    const nextMonth = new Date(
      calendarDate.getFullYear(),
      calendarDate.getMonth() + amount,
      1,
    );
    const currentMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    if (nextMonth >= currentMonth) setCalendarDate(nextMonth);
  };
  const selectPickupDay = (day) => {
    const selectedDate = new Date(
      calendarDate.getFullYear(),
      calendarDate.getMonth(),
      day,
    );
    const firstAvailableDate = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
    );
    if (selectedDate < firstAvailableDate) return;
    setPickupDate(selectedDate);
    setCalendarVisible(false);
  };
  const calendarOffset = new Date(
    calendarDate.getFullYear(),
    calendarDate.getMonth(),
    1,
  ).getDay();
  const calendarMonthLength = new Date(
    calendarDate.getFullYear(),
    calendarDate.getMonth() + 1,
    0,
  ).getDate();
  const calendarCells = [
    ...Array(calendarOffset).fill(null),
    ...Array.from({ length: calendarMonthLength }, (_, index) => index + 1),
  ];
  const changeQuantity = (index, delta) => {
    const item = items[index];
    const quantity = Math.max(1, (item.quantity || 1) + delta);
    if (quantity > getProductStock(item, item.size))
      return Alert.alert(
        "Stock limit",
        `Only ${getProductStock(item, item.size)} available for ${item.name}${item.size ? `, size ${item.size}` : ""}.`,
      );
    const next = items.map((entry, itemIndex) =>
      itemIndex === index ? { ...entry, quantity } : entry,
    );
    setItems(next);
    if (!directProduct) store.cart = next;
  };
  const removeItem = (index) => {
    const next = items.filter((_, itemIndex) => itemIndex !== index);
    setItems(next);
    if (!directProduct) store.cart = next;
  };
  const sizesFor = (item) => {
    const hasSizes = item.hasSizes ?? (!/accessor/i.test(item.category || "") && !/lanyard/i.test(item.name));
    return hasSizes ? (item.sizes || ["S", "M", "L", "XL"]) : [];
  };
  const changeSize = (index, size) => {
    const item = items[index];
    if ((item.quantity || 1) > getProductStock(item, size))
      return Alert.alert("Stock limit", `Only ${getProductStock(item, size)} available for ${item.name}, size ${size}.`);
    const next = items.map((entry, itemIndex) => itemIndex === index ? { ...entry, size } : entry);
    setItems(next);
    if (!directProduct) store.cart = next;
  };
  const reviewOrder = () => {
    if (!items.length)
      return router.replace({ pathname: "/student/cart", params: { name } });
    const now = new Date();
    if (
      pickupDate &&
      new Date(pickupDate.getFullYear(), pickupDate.getMonth(), pickupDate.getDate()) <
        new Date(now.getFullYear(), now.getMonth(), now.getDate())
    ) {
      return Alert.alert(
        "Choose a new pickup date",
        "The selected date has passed. Please choose today or a future date.",
      );
    }
    store.checkoutItems = items.map((item) => ({ ...item }));
    if (!directProduct) store.checkoutCartSelection = items.map((item) => ({ ...item }));
    store.checkoutMethod = paymentMethod;
    store.checkoutPickupTime = pickupTime;
    store.checkoutPickup = pickupDate
      ? `${pickupDate.toLocaleDateString("en-PH", {
          month: "short",
          day: "2-digit",
          year: "numeric",
        })} at ${pickupTime}`
      : `at ${pickupTime}`;
    store.checkoutDirect = Boolean(directProduct);
    router.push({ pathname: "/student/payment", params: { name } });
  };
  const back = () => router.back();

  return (
    <SafeAreaView style={styles.safe}>
      <DarkRadialBackground />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity onPress={back}>
            <Text style={styles.back}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Checkout</Text>
          <View style={{ width: 48 }} />
        </View>
        <Text style={styles.subtitle}>
          Hi {name}, confirm your order and pickup details.
        </Text>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Order summary</Text>
          {items.map((item, index) => (
            <View key={`${item.id}-${index}`} style={styles.itemRow}>
              <Image
                source={item.image}
                resizeMode="contain"
                style={styles.image}
              />
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.muted}>
                  {item.size ? `Size ${item.size} · ` : ""}Qty{" "}
                  {item.quantity || 1}
                </Text>
                {sizesFor(item).length > 0 && (
                  <View style={styles.sizeOptions}>
                    {sizesFor(item).map((size) => (
                      <TouchableOpacity key={size} onPress={() => changeSize(index, size)} style={[styles.sizeOption, item.size === size && styles.sizeOptionSelected]} accessibilityRole="button" accessibilityState={{ selected: item.size === size }}>
                        <Text style={[styles.sizeOptionText, item.size === size && styles.sizeOptionTextSelected]}>{size}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
                <View style={styles.quantity}>
                  <TouchableOpacity
                    onPress={() => changeQuantity(index, -1)}
                    style={styles.qtyButton}
                  >
                    <Text style={styles.qtyText}>−</Text>
                  </TouchableOpacity>
                  <Text style={styles.qtyValue}>{item.quantity || 1}</Text>
                  <TouchableOpacity
                    onPress={() => changeQuantity(index, 1)}
                    style={styles.qtyButton}
                  >
                    <Text style={styles.qtyText}>+</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => removeItem(index)}>
                    <Text style={styles.remove}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={styles.itemPrice}>
                {money(productAmount(item) * (item.quantity || 1))}
              </Text>
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.total}>{money(total)}</Text>
          </View>
        </View>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Payment method</Text>
          {[
            ["GCash", "Demo payment; no payment is processed."],
            ["Pay on shop", "Pay when you pick up your order."],
          ].map(([method, description]) => (
            <TouchableOpacity
              key={method}
              onPress={() => {
                setPaymentMethod(method);
                store.checkoutMethod = method;
              }}
              style={[
                styles.paymentChoice,
                paymentMethod === method && styles.selected,
              ]}
            >
              <Text style={styles.choiceTitle}>
                {paymentMethod === method ? "◉" : "○"} {method}
              </Text>
              <Text style={styles.muted}>{description}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Pickup details</Text>
          <Text style={styles.muted}>
            Optional. Choose a date and pickup time, or leave blank to arrange
            later.
          </Text>
          <TouchableOpacity
            style={styles.datePickerButton}
            onPress={openPickupCalendar}
            accessibilityRole="button"
            accessibilityLabel={
              pickupDate
                ? `Pickup date ${pickupDate.toLocaleDateString()}. Change date.`
                : "Choose a pickup date"
            }
          >
            <View style={styles.datePickerIcon}>
              <Text style={styles.datePickerIconText}>▦</Text>
            </View>
            <View style={styles.datePickerCopy}>
              <Text style={styles.datePickerLabel}>PICKUP DATE</Text>
              <Text style={styles.datePickerValue}>
                {pickupDate
                  ? pickupDate.toLocaleDateString("en-PH", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "Choose a date"}
              </Text>
            </View>
            <Text style={styles.datePickerAction}>
              {pickupDate ? "Change" : "Choose"}
            </Text>
          </TouchableOpacity>
          {pickupDate && (
            <TouchableOpacity
              onPress={() => setPickupDate(null)}
              style={styles.clearDateButton}
              accessibilityRole="button"
            >
              <Text style={styles.clearDateText}>Clear pickup date</Text>
            </TouchableOpacity>
          )}
          <View style={styles.timeRow}>
            {times.map((time) => (
              <TouchableOpacity
                key={time}
                onPress={() => setPickupTime(time)}
                style={[
                  styles.timeChip,
                  pickupTime === time && styles.selected,
                ]}
              >
                <Text style={styles.timeText}>{time}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <TouchableOpacity style={styles.primary} onPress={reviewOrder}>
          <Text style={styles.primaryText}>Review order details</Text>
        </TouchableOpacity>
      </ScrollView>
      <Modal
        transparent
        visible={calendarVisible}
        animationType="fade"
        onRequestClose={() => setCalendarVisible(false)}
      >
        <View style={styles.calendarModalBackdrop}>
          <View style={styles.calendarCard}>
            <View style={styles.calendarHeader}>
              <View>
                <Text style={styles.calendarEyebrow}>PICKUP SCHEDULE</Text>
                <Text style={styles.calendarTitle}>Choose a date</Text>
              </View>
              <TouchableOpacity
                onPress={() => setCalendarVisible(false)}
                accessibilityRole="button"
                accessibilityLabel="Close calendar"
                style={styles.calendarCloseButton}
              >
                <Text style={styles.calendarClose}>×</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.calendarMonthRow}>
              <TouchableOpacity
                onPress={() => moveCalendarMonth(-1)}
                disabled={
                  calendarDate.getFullYear() === today.getFullYear() &&
                  calendarDate.getMonth() === today.getMonth()
                }
                style={styles.calendarArrowButton}
                accessibilityRole="button"
                accessibilityLabel="Previous month"
              >
                <Text style={styles.calendarArrow}>‹</Text>
              </TouchableOpacity>
              <Text style={styles.calendarMonth}>
                {calendarDate.toLocaleDateString("en-PH", {
                  month: "long",
                  year: "numeric",
                })}
              </Text>
              <TouchableOpacity
                onPress={() => moveCalendarMonth(1)}
                style={styles.calendarArrowButton}
                accessibilityRole="button"
                accessibilityLabel="Next month"
              >
                <Text style={styles.calendarArrow}>›</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.calendarGrid}>
              {["S", "M", "T", "W", "T", "F", "S"].map(
                (weekday, index) => (
                  <Text key={`${weekday}-${index}`} style={styles.calendarWeekday}>
                    {weekday}
                  </Text>
                ),
              )}
              {calendarCells.map((day, index) => {
                if (!day)
                  return (
                    <View
                      key={`blank-${index}`}
                      style={styles.calendarDayCell}
                    />
                  );
                const date = new Date(
                  calendarDate.getFullYear(),
                  calendarDate.getMonth(),
                  day,
                );
                const startOfToday = new Date(
                  today.getFullYear(),
                  today.getMonth(),
                  today.getDate(),
                );
                const isPast = date < startOfToday;
                const isToday = date.toDateString() === today.toDateString();
                const isSelected =
                  pickupDate?.toDateString() === date.toDateString();
                return (
                  <TouchableOpacity
                    key={date.toISOString()}
                    disabled={isPast}
                    onPress={() => selectPickupDay(day)}
                    style={[
                      styles.calendarDayCell,
                      isToday && !isSelected && styles.calendarToday,
                      isSelected && styles.calendarSelected,
                      isPast && styles.calendarPast,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={date.toLocaleDateString("en-PH", {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                    accessibilityState={{ disabled: isPast, selected: isSelected }}
                  >
                    <Text
                      style={[
                        styles.calendarDayText,
                        isSelected && styles.calendarSelectedText,
                        isPast && styles.calendarPastText,
                      ]}
                    >
                      {day}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.calendarHint}>
              Past dates are unavailable. You can select today or a future date.
            </Text>
          </View>
        </View>
      </Modal>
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
  back: { color: "#D9B45B", fontSize: 36, fontWeight: "700" },
  title: { color: "#FFF", fontSize: 22, fontWeight: "700" },
  subtitle: { color: "#D4DEE8", fontSize: 13, marginBottom: 17 },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 17,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E7E2D6",
  },
  sectionTitle: {
    color: "#0B1F33",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 12,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF0F2",
  },
  image: { width: 54, height: 58, backgroundColor: "#F1F4F5", borderRadius: 9 },
  itemInfo: { flex: 1 },
  itemName: { color: "#0B1F33", fontWeight: "700", fontSize: 13 },
  itemPrice: { color: "#80651F", fontWeight: "700" },
  muted: { color: "#69798A", fontSize: 12, lineHeight: 18, marginTop: 4 },
  sizeOptions: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  sizeOption: { minWidth: 34, height: 30, paddingHorizontal: 8, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#D8D2C5", borderRadius: 8 },
  sizeOptionSelected: { backgroundColor: "#173B5B", borderColor: "#173B5B" },
  sizeOptionText: { color: "#0B1F33", fontSize: 11, fontWeight: "700" },
  sizeOptionTextSelected: { color: "#FFFFFF" },
  quantity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 8,
  },
  qtyButton: {
    width: 25,
    height: 25,
    borderRadius: 7,
    backgroundColor: "#F8F3E5",
    alignItems: "center",
    justifyContent: "center",
  },
  qtyText: { color: "#80651F", fontWeight: "700", fontSize: 16 },
  qtyValue: { color: "#0B1F33", fontWeight: "700" },
  remove: { color: "#A43D32", fontWeight: "700", fontSize: 11 },
  datePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderWidth: 1,
    borderColor: "#D8D2C5",
    borderRadius: 12,
    padding: 11,
    marginTop: 13,
    backgroundColor: "#F8F7F2",
  },
  datePickerIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8F3E5",
  },
  datePickerIconText: { color: "#80651F", fontSize: 20, fontWeight: "700" },
  datePickerCopy: { flex: 1 },
  datePickerLabel: {
    color: "#69798A",
    fontSize: 9,
    fontWeight: "700",
  },
  datePickerValue: { color: "#0B1F33", fontSize: 13, fontWeight: "700", marginTop: 4 },
  datePickerAction: { color: "#80651F", fontSize: 11, fontWeight: "700" },
  clearDateButton: { alignSelf: "flex-end", paddingVertical: 8, paddingHorizontal: 4 },
  clearDateText: { color: "#69798A", fontSize: 11, fontWeight: "700" },
  paymentChoice: {
    borderWidth: 1,
    borderColor: "#E3E5E8",
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
  },
  choiceTitle: { color: "#0B1F33", fontWeight: "700", fontSize: 13 },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14,
  },
  totalLabel: { color: "#0B1F33", fontSize: 15, fontWeight: "700" },
  total: { color: "#0B1F33", fontSize: 21, fontWeight: "700" },
  calendarModalBackdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "rgba(6,21,37,0.62)",
  },
  calendarCard: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E7E2D6",
  },
  calendarHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  calendarEyebrow: {
    color: "#80651F",
    fontSize: 9,
    fontWeight: "700",
  },
  calendarTitle: { color: "#0B1F33", fontSize: 20, fontWeight: "700", marginTop: 3 },
  calendarCloseButton: { paddingHorizontal: 5, paddingVertical: 0 },
  calendarClose: { color: "#69798A", fontSize: 27, lineHeight: 29 },
  calendarMonthRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 17,
    marginBottom: 7,
  },
  calendarArrowButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: "#F1F4F5",
  },
  calendarArrow: { color: "#0B1F33", fontSize: 22, lineHeight: 25, fontWeight: "700" },
  calendarMonth: { color: "#0B1F33", fontSize: 15, fontWeight: "700" },
  calendarGrid: { flexDirection: "row", flexWrap: "wrap" },
  calendarWeekday: {
    width: "14.2857%",
    height: 32,
    textAlign: "center",
    textAlignVertical: "center",
    color: "#8995A2",
    fontSize: 11,
    fontWeight: "700",
  },
  calendarDayCell: {
    width: "14.2857%",
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  calendarToday: { borderWidth: 1, borderColor: "#D9B45B" },
  calendarSelected: { backgroundColor: "#173B5B" },
  calendarPast: { opacity: 0.4 },
  calendarDayText: { color: "#25384B", fontSize: 13, fontWeight: "400" },
  calendarSelectedText: { color: "#FFFFFF", fontWeight: "700" },
  calendarPastText: { color: "#8995A2" },
  calendarHint: {
    color: "#69798A",
    textAlign: "center",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 10,
  },
  timeRow: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 11 },
  timeChip: {
    borderWidth: 1,
    borderColor: "#D8D2C5",
    borderRadius: 99,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  selected: { backgroundColor: "#F8F3E5", borderColor: "#D9B45B" },
  timeText: { color: "#0B1F33", fontSize: 11, fontWeight: "700" },
  primary: {
    alignItems: "center",
    backgroundColor: "#D9B45B",
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 3,
  },
  primaryText: { color: "#0B1F33", fontWeight: "700", fontSize: 14 },
});
