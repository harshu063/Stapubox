// TournamentsScreen.tsx
// Full working screen: dropdown, calendar, tournament cards, floating bottom bar.
// Comments added to explain each logical block.

import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import dayjs from "dayjs";
import { LinearGradient } from "expo-linear-gradient"; // keep this one if you still use gradient on cards
import React, { useEffect, useRef, useState } from "react";
import {
    Image,
    LayoutAnimation,
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    UIManager,
    View
} from "react-native";
import { Calendar } from "react-native-calendars";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import ShimmerPlaceholder from "react-native-shimmer-placeholder";

// Enable LayoutAnimation on Android for smooth expand/collapse
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/**
 * NOTE: Make sure these asset files exist:
 *  - ./assets/sports/badminton.png
 *  - ./assets/sports/basketball.png
 *  - ./assets/sports/cricket.png
 *  - ./assets/sports/football.png
 *  - ./assets/sports/tennis.png
 *  - ./assets/images/icon1.png  (used as "all" fallback and app icon)
 *
 * If some assets are missing, update the require paths accordingly.
 */
// Mapping sport_name (lowercase) -> local icon
const SPORT_ICONS: Record<string, any> = {
  badminton: require("../assets/sports/badminton.png"),
  basketball: require("../assets/sports/basketball.png"),
  cricket: require("../assets/sports/cricket.png"),
  football: require("../assets/sports/football.png"),
  tennis: require("../assets/sports/tennis.png"),
  // fallback / "all" icon (app icon1)
  all: require("../assets/images/icon1.png"),
};

// Color constants (Figma-like orange)
const ORANGE = "#E77E23";
const SOFT_BG = "#FFF8F1";

/* ================================
   SportDropdown (self-contained)
   - Does not rely on parent state except via props
   - Renders a Figma-like dropdown (touchable header + floating list)
   ================================= */
function SportDropdown({
  items,
  value,
  onValueChange,
  placeholder = "Search your sport",
}: {
  items: any[]; // fetched sports list
  value: string; // current selected sport id (string)
  onValueChange: (val: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);

  // Compose options: "All Sports" first, then API sports
  const options = [{ sport_id: "all", sport_name: "All Sports" }, ...items];

  // Find selected object from options; safe check for string lowering
  const selected = options.find((o) => String(o.sport_id) === String(value));

  const toggleDropdown = () => {
    // Animate open/close
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((s) => !s);
  };

  return (
    <View style={styles.dropdownContainer}>
      {/* Header (shows selected option) */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={toggleDropdown}
        style={styles.dropdownHeader}
      >
        <View style={styles.dropdownHeaderLeft}>
          {/* Icon for currently selected sport (fallback if missing) */}
          <Image
            source={
              SPORT_ICONS[(selected?.sport_name ?? "all").toLowerCase()] ??
              SPORT_ICONS.all
            }
            style={styles.dropdownIcon}
          />
          <Text style={[styles.dropdownHeaderText, value === "all" && styles.placeholderText]}>
            {/* Show placeholder if "all" */}
            {selected?.sport_name ?? placeholder}
          </Text>
        </View>

        {/* caret */}
        <Text style={[styles.dropdownCaret, open ? { transform: [{ rotate: "180deg" }] } : {}]}>
          ▾
        </Text>
      </TouchableOpacity>

      {/* Floating list */}
      {open && (
        <View style={styles.dropdownListWrapper}>
          <ScrollView style={styles.dropdownList} nestedScrollEnabled showsVerticalScrollIndicator={false}>
            {options.map((opt) => (
              <TouchableOpacity
                key={String(opt.sport_id)}
                style={styles.dropdownItem}
                activeOpacity={0.75}
                onPress={() => {
                  onValueChange(String(opt.sport_id));
                  setOpen(false);
                }}
              >
                <Image
                  source={SPORT_ICONS[(opt.sport_name ?? "").toLowerCase()] ?? SPORT_ICONS.all}
                  style={styles.dropdownItemIcon}
                />
                <Text style={styles.dropdownItemText}>{opt.sport_name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

/* ================================
   TournamentCard component
   - Handles its own expanded state & animation
   ================================= */
const TournamentCard = ({ tournament }: { tournament: any }) => {
  const [expanded, setExpanded] = useState(false);
  const [liked, setLiked] = useState(false);
  const rotation = useSharedValue(0);

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const next = !expanded;
    setExpanded(next);
    rotation.value = withTiming(next ? 180 : 0, { duration: 200 });
  };

  const animatedIconStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <View style={styles.cardShadow}>
<LinearGradient
  colors={["#FFF5E1", "#FFF0DC"]}
  start={[0, 0]}
  end={[1, 1]}
  style={styles.gradientBorder}
>
        <View style={styles.cardOuter}>
          <View style={styles.cardHeader}>
            {tournament.tournament_img_url ? (
              <Image source={{ uri: tournament.tournament_img_url }} style={styles.logo} />
            ) : (
              <View style={styles.logoPlaceholder}>
                <Ionicons name="trophy-outline" size={26} color={ORANGE} />
              </View>
            )}

            <View style={{ flex: 1 }}>
              <Text style={styles.tournamentName}>{tournament.name}</Text>
              <Text style={styles.tournamentMeta}>{tournament.sport_name}</Text>
              <Text style={styles.tournamentDate}>
                {tournament.start_date ? dayjs(tournament.start_date).format("DD MMM YYYY") : ""}
                {tournament.end_date ? `  -  ${dayjs(tournament.end_date).format("DD MMM YYYY")}` : ""}
              </Text>
            </View>

            <TouchableOpacity
  activeOpacity={0.7}
  onPress={() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);
    setLiked(!liked);
  }}
>
  <Ionicons
    name={liked ? "heart" : "heart-outline"}
    size={22}
    color={liked ? "#E53935" : "#999"}
    style={{
      transform: [{ scale: liked ? 1.2 : 1 }],
      shadowColor: liked ? "#E53935" : "transparent",
      shadowOpacity: liked ? 0.4 : 0,
      shadowRadius: liked ? 8 : 0,
    }}
  />
</TouchableOpacity>


          </View>

          {/* Category tag (small) */}
          <Text style={[styles.categoryTag, { color: tournament.category === "Domestic" ? "#2196F3" : ORANGE }]}>
            {tournament.category ?? "Domestic"}
          </Text>

          {/* Expand button */}
          {tournament.matches?.length ? (
            <TouchableOpacity onPress={toggle} activeOpacity={0.8} style={styles.expandButtonWrapper}>
              <Animated.View style={[styles.expandCircle, animatedIconStyle as any]}>
                <Ionicons name="chevron-down" size={18} color={ORANGE} />
              </Animated.View>
            </TouchableOpacity>
          ) : null}

          {/* Expanded fixtures */}
          {expanded && tournament.matches?.length > 0 && (
            <View style={styles.innerCard}>
              {tournament.matches.map((m: any, i: number) => {
                const hasTime = !!m.start_time;
                return (
                  <View key={m.id ?? i} style={[styles.matchBox, i !== tournament.matches.length - 1 && { marginBottom: 14 }]}>
                    <View style={styles.stageRow}>
                      <Ionicons name="trophy-outline" size={14} color={ORANGE} />
                      <Text style={styles.matchTitle}>{m.team_a} vs {m.team_b}</Text>
                      <View style={styles.stageBadge}>
                        <Text style={styles.stageBadgeText}>{m.stage ?? "Stage"}</Text>
                      </View>
                    </View>

                    <View style={styles.infoBox}>
                      <View style={styles.infoRow}>
                        <Ionicons name="calendar-outline" size={14} color={ORANGE} />
                        <Text style={[styles.infoDate, !hasTime && { color: "#999", marginLeft: 8 }]}>
                          {hasTime ? dayjs(m.start_time).format("DD MMM YYYY") : "TBA"}
                        </Text>

                        <Ionicons name="time-outline" size={14} color={ORANGE} style={{ marginLeft: 12 }} />
                        <Text style={[styles.infoDate, !hasTime && { color: "#999" }]}>
                          {hasTime ? dayjs(m.start_time).format("hh:mm A") : "--:--"}
                        </Text>
                      </View>

                      <View style={styles.infoRow}>
                        <Ionicons name="location-outline" size={14} color={ORANGE} />
                        <Text style={[styles.infoVenue, { marginLeft: 8 }]}>{m.venue ?? "Venue TBA"}</Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </LinearGradient>
    </View>
  );
};

/* ================================
   Main Screen
   - Fetch sports & tournaments
   - Render dropdown, calendar, cards, floating bottom bar
   ================================= */
export default function TournamentsScreen() {
  // top-level state
  const [sports, setSports] = useState<any[]>([]);
  const [selectedSport, setSelectedSport] = useState<string>("all"); // 'all' means no sport filter
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [markedDates, setMarkedDates] = useState<any>({});
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [visibleMonth, setVisibleMonth] = useState("2025-08");
  const [loading, setLoading] = useState<boolean>(true);

  // ref to scrollview to support "scroll to top" FAB
  const scrollRef = useRef<ScrollView | null>(null);

 // fetch sports list once 
useEffect(() => {
    let mounted = true;
    const fetchSports = async () => {
      try {
        const res = await axios.get("https://stapubox.com/sportslist");
        if (res.data?.status === "success" && mounted) {
          setSports(res.data.data);
        }
      } catch (err) {
        console.error("Error fetching sports:", err);
      }
    };
    fetchSports();
    return () => {
      mounted = false;
    };
  }, []);
  
  // ⚡ In-memory cache to avoid re-fetching already loaded months
  const cache = useRef<{ [key: string]: any[] }>({});
  
  // fetch tournaments whenever sport or month changes
  useEffect(() => {
    let active = true;
    const fetchAll = async () => {
      setLoading(true);
      const month = Number(visibleMonth.split("-")[1]);
      const cacheKey = `${selectedSport}-${month}`;
      const all: any[] = [];
      const marks: any = {};
  
      try {
        // ✅ Use cached data if already fetched
        if (cache.current[cacheKey]) {
          setTournaments(cache.current[cacheKey]);
          setLoading(false);
          return;
        }
  
        const url =
          selectedSport === "all"
            ? `https://stapubox.com/tournament/demo?month=${month}`
            : `https://stapubox.com/tournament/demo?sports_id=${selectedSport}&month=${month}`;
  
        const res = await axios.get(url);
  
        if (res.data?.status === "success" && Array.isArray(res.data.data)) {
          res.data.data.forEach((group: any) => {
            (group.tournaments ?? group.tournament ?? []).forEach((t: any) => {
              const date = t.start_date?.split("T")[0];
              all.push({
                ...t,
                sport_name: group.sport_name,
                sports_id: group.sports_id ?? group.sport_id,
              });
              if (date) {
                marks[date] = {
                  customStyles: {
                    text: { fontWeight: "700", color: "#111" },
                  },
                };
              }
            });
          });
        }
  
        // ✅ Store in cache
        cache.current[cacheKey] = all;
  
        if (!active) return;
  
        const final =
          selectedSport === "all"
            ? all
            : all.filter(
                (t) =>
                  String(t.sports_id ?? t.sport_id) === String(selectedSport)
              );
  
        setTournaments(final);
        setMarkedDates(marks);
      } catch (err: any) {
        console.warn(
          "Fetch failed:",
          month,
          "sport:",
          selectedSport,
          err?.message ?? err
        );
      } finally {
        if (active) setLoading(false);
      }
    };
  
    fetchAll();
    return () => {
      active = false;
    };
  }, [selectedSport, visibleMonth]);
  

  // filter tournaments for calendar-selected date
  const filteredTournaments = tournaments.filter((t) => {
    const d = t.start_date?.split("T")[0];
    if (!d) return false;
    return selectedDate ? d === selectedDate : false;
  });

  // Loading state (skeleton)
 // Loading state (skeleton)
if (loading) {
    return (
      <LinearGradient
        colors={["#FFF8F1", "#FFF1E0"]}
        start={[0, 0]}
        end={[1, 1]}
        style={{ flex: 1 }}
      >
<SafeAreaView style={{ flex: 1, backgroundColor: "#FFF8F1" }}>
<View style={{ padding: 20 }}>
            <Text
              style={{
                fontSize: 22,
                fontWeight: "700",
                marginBottom: 16,
                color: "#E77E23",
              }}
            >
              🏆 StapuBox Tournaments
            </Text>
  
            {[...Array(4)].map((_, i) => (
              <View key={i} style={{ marginBottom: 14 }}>
                <ShimmerPlaceholder
                  LinearGradient={LinearGradient}
                  style={{
                    height: 92,
                    borderRadius: 12,
                    backgroundColor: "#FFF3E0",
                  }}
                />
              </View>
            ))}
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }
  

  // ========================= RENDER =========================
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={styles.container}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* (Optional) small page title — you mentioned removing top title previously; keep or remove */}
          {/* <Text style={styles.pageTitle}>🏆 StapuBox Tournaments</Text> */}

          {/* Dropdown (pass sports list) */}
          <SportDropdown items={sports} value={selectedSport} onValueChange={(v) => { setSelectedSport(String(v)); setSelectedDate(null); }} placeholder="Select your sport" />

          {/* Calendar */}
          <Calendar
  current={visibleMonth}
  minDate={"2025-08-01"}
  maxDate={"2025-10-31"}
  onDayPress={(day) => setSelectedDate(day.dateString)}
  onMonthChange={(month) => setVisibleMonth(`${month.year}-${String(month.month).padStart(2, "0")}`)}
  markingType={"custom"}
  markedDates={{
    ...markedDates,
    ...(selectedDate
      ? {
          [selectedDate]: {
            customStyles: {
              container: { backgroundColor: ORANGE, borderRadius: 999 },
              text: { color: "#fff", fontWeight: "700" },
            },
          },
        }
      : {}),
  }}
  theme={{
    textMonthFontWeight: "700",
    textDayFontWeight: "500",
    textDayFontSize: 16,
    textMonthFontSize: 18,
    monthTextColor: "#333",
    arrowColor: ORANGE,
  }}
/>


          {/* Results / cards */}
          <View style={{ marginTop: 18, paddingHorizontal: 2 }}>
            {selectedDate && filteredTournaments.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="calendar-outline" size={56} color={ORANGE} />
                <Text style={{ marginTop: 10, fontSize: 16, fontWeight: "600" }}>No tournaments found</Text>
                <Text style={{ color: "#777", marginTop: 6 }}>Try another sport or date</Text>
              </View>
            ) : (
              // Map the filtered tournaments to TournamentCard
              filteredTournaments.map((t, i) => (
                <TournamentCard key={t.id ?? `${t.name}-${i}`} tournament={t} />
              ))
                          )}
          </View>
        </ScrollView>

        {/* ========== Floating Bottom Bar (inside main component so it sees state) ========== */}
      </View>
    </SafeAreaView>
  );
}

/* ========================= Styles ========================= */
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#fff",
        paddingHorizontal: 20,
        paddingTop: Platform.OS === "android" ? 50 : 60, // gives breathing space below status bar
        borderTopWidth: 1,
        borderTopColor: "#f5f5f5",

      },
      

  // Dropdown
  dropdownContainer: {
    width: "100%",
    position: "relative",
    marginBottom: 14,
    zIndex: 100, // ensure dropdown overlays calendar/list
  },
  dropdownHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: SOFT_BG,
    borderWidth: 1,
    borderColor: "#F2D5B0",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  dropdownHeaderLeft: { flexDirection: "row", alignItems: "center" },
  dropdownIcon: { width: 28, height: 28, borderRadius: 6, marginRight: 10, backgroundColor: "#fff" },
  dropdownHeaderText: { fontSize: 15, fontWeight: "600", color: "#333" },
  placeholderText: { color: "#8a8a8a", fontWeight: "500" },
  dropdownCaret: { fontSize: 18, color: ORANGE },

  dropdownListWrapper: {
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
    marginTop: 8,
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
    maxHeight: 320,
    zIndex: 200,
  },
  dropdownList: { paddingVertical: 6 },
  dropdownItem: { flexDirection: "row", alignItems: "center", paddingVertical: 10, paddingHorizontal: 12 },
  dropdownItemIcon: { width: 26, height: 26, borderRadius: 6, marginRight: 10, backgroundColor: "#FFF8F1" },
  dropdownItemText: { fontSize: 15, color: "#333" },

  // Card styles
  cardShadow: {
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    marginBottom: 14,
    borderRadius: 14,
  },
  gradientBorder: { borderRadius: 14, padding: 1.2 },
  cardOuter: {
    backgroundColor: "#fff",
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: ORANGE,
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
    borderWidth: 1,
    borderColor: "rgba(231,126,35,0.08)",
    padding: 12,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  logo: { width: 60, height: 60, borderRadius: 12, marginRight: 14, backgroundColor: "#fff" },
  logoPlaceholder: { width: 54, height: 54, borderRadius: 8, marginRight: 12, backgroundColor: "#FFF4E0", alignItems: "center", justifyContent: "center" },
  tournamentName: { fontSize: 16, fontWeight: "700", color: "#222" },
  tournamentMeta: { fontSize: 13, color: "#555", marginTop: 4 },
  tournamentDate: { fontSize: 12, color: "#888", marginTop: 6 },
  categoryTag: { fontSize: 13, fontWeight: "600", textAlign: "right", marginTop: 6 },

  expandButtonWrapper: { alignItems: "center", justifyContent: "center", marginTop: 10, marginBottom: 6 },
  expandCircle: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.4, borderColor: ORANGE, alignItems: "center", justifyContent: "center", backgroundColor: "#fff", shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  expandArrow: { color: ORANGE, fontSize: 18, fontWeight: "bold", lineHeight: 20 },

  innerCard: { marginTop: 8, borderTopWidth: 1, borderTopColor: "rgba(0,0,0,0.05)", paddingTop: 10, backgroundColor: "#fff" },
  matchBox: { borderWidth: 1, borderColor: "#FFD9B3", borderRadius: 10, padding: 10, backgroundColor: "#FFF9F3" },
  stageRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  matchTitle: { flex: 1, fontWeight: "600", color: "#222", fontSize: 14, marginLeft: 8 },
  stageBadge: { borderWidth: 1, borderColor: ORANGE, borderRadius: 6, paddingVertical: 2, paddingHorizontal: 8, backgroundColor: "#fff" },
  stageBadgeText: { color: ORANGE, fontSize: 12, fontWeight: "600" },

  infoBox: { borderWidth: 1, borderColor: "#F2C394", borderRadius: 8, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: "#fff" },
  infoRow: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  infoDate: { fontSize: 13, color: "#333", fontWeight: "500" },
  infoVenue: { fontSize: 13, color: "#555", fontWeight: "500" },

  emptyCard: { justifyContent: "center", alignItems: "center", marginTop: 40, padding: 22, borderRadius: 12, backgroundColor: "#fbfbfb" },
});
