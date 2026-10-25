import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  StatusBar,
  Platform,
  ScrollView,
  Modal,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { THEME } from '../constants/theme';
import { API } from '../services/api';

const STATE_OPTIONS = [
  { value: '', label: 'All States' },
  { value: 'lagos', label: 'Lagos' },
  { value: 'abuja', label: 'Abuja (FCT)' },
  { value: 'rivers', label: 'Rivers' },
  { value: 'oyo', label: 'Oyo' },
  { value: 'kano', label: 'Kano' },
  { value: 'akwa-ibom', label: 'Akwa Ibom' },
  { value: 'delta', label: 'Delta' },
  { value: 'anambra', label: 'Anambra' },
  { value: 'edo', label: 'Edo' },
  { value: 'enugu', label: 'Enugu' },
  { value: 'ogun', label: 'Ogun' },
  { value: 'plateau', label: 'Plateau' },
  { value: 'kaduna', label: 'Kaduna' },
  { value: 'kwara', label: 'Kwara' },
  { value: 'imo', label: 'Imo' },
  { value: 'cross-river', label: 'Cross River' },
  { value: 'ondo', label: 'Ondo' },
  { value: 'bayelsa', label: 'Bayelsa' },
];

const PRICE_OPTIONS = [
  { value: '', label: 'All Prices' },
  { value: 'free', label: 'Free Passes' },
  { value: 'under-5k', label: 'Under ₦5,000' },
  { value: '5k-20k', label: '₦5,000 - ₦20,000' },
  { value: '20k+', label: '₦20,000+' },
];

export default function ExploreScreen({ navigation }) {
  const [events, setEvents] = useState([]);
  const [topSelling, setTopSelling] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedState, setSelectedState] = useState('');
  const [selectedPrice, setSelectedPrice] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [stateModalVisible, setStateModalVisible] = useState(false);
  const [priceModalVisible, setPriceModalVisible] = useState(false);

  const loadEvents = async () => {
    try {
      const [eventsData, topSellingData] = await Promise.all([
        API.getEvents(),
        API.getTopSellingEvents(6),
      ]);
      setEvents(eventsData || []);
      setTopSelling(topSellingData || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadEvents();
  };

  const filteredEvents = events.filter((ev) => {
    // State Filter
    const matchesState =
      !selectedState ||
      (ev.state && ev.state.toLowerCase().includes(selectedState.toLowerCase())) ||
      (ev.venue && ev.venue.toLowerCase().includes(selectedState.toLowerCase()));

    // Search Query
    const matchesSearch =
      !searchQuery ||
      ev.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ev.venue && ev.venue.toLowerCase().includes(searchQuery.toLowerCase()));

    // Price Filter
    let matchesPrice = true;
    const priceNum = Number(ev.price) || 0;
    if (selectedPrice === 'free') {
      matchesPrice = priceNum === 0;
    } else if (selectedPrice === 'under-5k') {
      matchesPrice = priceNum > 0 && priceNum <= 5000;
    } else if (selectedPrice === '5k-20k') {
      matchesPrice = priceNum > 5000 && priceNum <= 20000;
    } else if (selectedPrice === '20k+') {
      matchesPrice = priceNum > 20000;
    }

    return matchesState && matchesSearch && matchesPrice;
  });

  const renderTopSellingCard = (item) => {
    const formattedPrice = item.price > 0 ? `₦${Number(item.price).toLocaleString()}` : 'FREE PASS';
    const dateFormatted = item.starts_at
      ? new Date(item.starts_at).toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        })
      : 'Upcoming';

    return (
      <TouchableOpacity
        key={`top-${item.id}`}
        style={styles.topSellingCard}
        activeOpacity={0.88}
        onPress={() => navigation.navigate('EventDetail', { event: item })}
      >
        <Image
          source={{ uri: item.image_url || item.image_path || 'https://twodawn.com.ng/logo.png' }}
          style={styles.topSellingFlyer}
          resizeMode="cover"
        />
        <View style={styles.cardDarkScrim} />

        {/* Top Badges */}
        <View style={styles.topSellingBadgeRow}>
          <View style={styles.glassBadge}>
            <Text style={styles.dateBadgeText}>{dateFormatted.toUpperCase()}</Text>
          </View>
          <View style={styles.priceGlassBadge}>
            <Text style={styles.priceBadgeText}>{formattedPrice}</Text>
          </View>
        </View>

        {/* Card Details */}
        <View style={styles.topSellingFooter}>
          <Text style={styles.topSellingTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.cardVenue} numberOfLines={1}>
            📍 {item.venue || 'Nigeria'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderHeader = () => {
    const stateLabel =
      STATE_OPTIONS.find((s) => s.value === selectedState)?.label || 'ALL STATES';
    const priceLabel =
      PRICE_OPTIONS.find((p) => p.value === selectedPrice)?.label || 'ALL PRICES';

    return (
      <View style={styles.scrollHeaderContainer}>
        {/* Compact Search Box with small width vector search icon */}
        <View style={styles.glassSearchBox}>
          <View style={styles.searchIconWrap}>
            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
              <Circle cx="11" cy="11" r="7" stroke="rgba(255, 255, 255, 0.45)" strokeWidth="2.2" />
              <Path
                d="M20 20L16.2 16.2"
                stroke="rgba(255, 255, 255, 0.45)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </Svg>
          </View>
          <TextInput
            style={styles.searchInput}
            placeholder="Search parties, venues, concerts..."
            placeholderTextColor="#71717a"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearSearchBtn}>
              <Text style={styles.clearSearchText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Web-Style RA Monospace Dropdown Filter Bar (Replaced old static city chips) */}
        <View style={styles.webFilterBar}>
          {/* State Dropdown Pill */}
          <TouchableOpacity
            style={[styles.webFilterPill, selectedState !== '' && styles.webFilterPillActive]}
            activeOpacity={0.8}
            onPress={() => setStateModalVisible(true)}
          >
            <Text style={styles.webFilterPillText}>
              STATE: {stateLabel.toUpperCase()}
            </Text>
            <Text style={styles.dropdownCaret}>▼</Text>
          </TouchableOpacity>

          {/* Price Dropdown Pill */}
          <TouchableOpacity
            style={[styles.webFilterPill, selectedPrice !== '' && styles.webFilterPillActive]}
            activeOpacity={0.8}
            onPress={() => setPriceModalVisible(true)}
          >
            <Text style={styles.webFilterPillText}>
              PRICE: {priceLabel.toUpperCase()}
            </Text>
            <Text style={styles.dropdownCaret}>▼</Text>
          </TouchableOpacity>
        </View>

        {/* Top Selling Events Section (Resident Advisor web aesthetic) */}
        {topSelling.length > 0 && (
          <View style={styles.topSellingSection}>
            <View style={styles.sectionHeader}>
              <View style={styles.taglineRow}>
                <View style={styles.pulseDot} />
                <Text style={styles.sectionTagline}>TOP SELLING • VERIFIED TICKETS</Text>
              </View>
              <Text style={styles.sectionTitle}>TOP SELLING EVENTS</Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.topSellingList}
            >
              {topSelling.map(renderTopSellingCard)}
            </ScrollView>
          </View>
        )}

        {/* Explore Feed Section Title (Web font-ra aesthetic) */}
        <View style={styles.feedHeaderRow}>
          <Text style={styles.feedTitle}>UPCOMING EXPERIENCES</Text>
          <Text style={styles.feedCount}>{filteredEvents.length} EVENTS</Text>
        </View>
      </View>
    );
  };

  const renderEventCard = ({ item }) => {
    const formattedPrice = item.price > 0 ? `₦${Number(item.price).toLocaleString()}` : 'FREE PASS';
    const dateFormatted = item.starts_at
      ? new Date(item.starts_at).toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        })
      : 'Upcoming';

    return (
      <TouchableOpacity
        style={styles.cardContainer}
        activeOpacity={0.88}
        onPress={() => navigation.navigate('EventDetail', { event: item })}
      >
        <Image
          source={{ uri: item.image_url || item.image_path || 'https://twodawn.com.ng/logo.png' }}
          style={styles.cardFlyer}
          resizeMode="cover"
        />
        <View style={styles.cardDarkScrim} />

        {/* Top Badges */}
        <View style={styles.badgeRow}>
          <View style={styles.glassBadge}>
            <Text style={styles.dateBadgeText}>{dateFormatted.toUpperCase()}</Text>
          </View>
          <View style={styles.priceGlassBadge}>
            <Text style={styles.priceBadgeText}>{formattedPrice}</Text>
          </View>
        </View>

        {/* Bottom Glassy Details Bar */}
        <View style={styles.cardGlassFooter}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.cardVenue} numberOfLines={1}>
            📍 {item.venue || 'Nigeria'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#090a0c" />

      {/* Fixed Sticky Header: Official Logo on Left, Clean Web Menu Badge on Right */}
      <View style={styles.stickyHeader}>
        <Image
          source={require('../../assets/logo-white2.png')}
          style={styles.realLogo}
          resizeMode="contain"
        />

        {/* Sleek Web Mobile Header Menu Badge */}
        <TouchableOpacity style={styles.headerMenuBadge} activeOpacity={0.75}>
          <View style={styles.menuBurgerLines}>
            <View style={styles.burgerLine} />
            <View style={styles.burgerLine} />
          </View>
          <Text style={styles.menuBadgeText}>MENU</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME.colors.primary} />
          <Text style={styles.loadingText}>Tuning in to 2DAWN...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredEvents}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderEventCard}
          ListHeaderComponent={renderHeader}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={THEME.colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🎉</Text>
              <Text style={styles.emptyTitle}>NO EVENTS FOUND</Text>
              <Text style={styles.emptySubtitle}>Try changing your state or search filter</Text>
            </View>
          }
        />
      )}

      {/* State Filter Modal Bottom Sheet */}
      <Modal
        visible={stateModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setStateModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setStateModalVisible(false)}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>SELECT NIGERIAN STATE</Text>
              <TouchableOpacity onPress={() => setStateModalVisible(false)}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScroll}>
              {STATE_OPTIONS.map((s) => (
                <TouchableOpacity
                  key={s.value || 'all'}
                  style={[
                    styles.modalOptionItem,
                    selectedState === s.value && styles.modalOptionItemActive,
                  ]}
                  onPress={() => {
                    setSelectedState(s.value);
                    setStateModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalOptionText,
                      selectedState === s.value && styles.modalOptionTextActive,
                    ]}
                  >
                    {s.label.toUpperCase()}
                  </Text>
                  {selectedState === s.value && (
                    <Text style={styles.modalCheckmark}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Price Filter Modal Bottom Sheet */}
      <Modal
        visible={priceModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setPriceModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPriceModalVisible(false)}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>FILTER BY PRICE</Text>
              <TouchableOpacity onPress={() => setPriceModalVisible(false)}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScroll}>
              {PRICE_OPTIONS.map((p) => (
                <TouchableOpacity
                  key={p.value || 'all'}
                  style={[
                    styles.modalOptionItem,
                    selectedPrice === p.value && styles.modalOptionItemActive,
                  ]}
                  onPress={() => {
                    setSelectedPrice(p.value);
                    setPriceModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalOptionText,
                      selectedPrice === p.value && styles.modalOptionTextActive,
                    ]}
                  >
                    {p.label.toUpperCase()}
                  </Text>
                  {selectedPrice === p.value && (
                    <Text style={styles.modalCheckmark}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#090a0c',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#a1a1aa',
    marginTop: 12,
    fontSize: 14,
    fontFamily: Platform.select({ ios: 'RobotoMono-Medium', android: 'RobotoMono-Medium', default: 'monospace' }),
  },
  listContent: {
    paddingBottom: 115,
  },
  stickyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#090a0c',
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    zIndex: 10,
  },
  realLogo: {
    width: 120,
    height: 30,
  },
  headerMenuBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#2d2d2d',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  menuBurgerLines: {
    gap: 3,
  },
  burgerLine: {
    width: 12,
    height: 1.5,
    backgroundColor: '#ffffff',
    borderRadius: 1,
  },
  menuBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    fontFamily: Platform.select({ ios: 'RobotoMono-Medium', android: 'RobotoMono-Medium', default: 'monospace' }),
  },
  scrollHeaderContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  glassSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 20,
    paddingHorizontal: 12,
    height: 40,
    marginBottom: 10,
  },
  searchIconWrap: {
    width: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 13,
    paddingVertical: 0,
  },
  clearSearchBtn: {
    padding: 4,
  },
  clearSearchText: {
    color: '#71717a',
    fontSize: 13,
  },
  // Web-Style Monospace Filter Bar
  webFilterBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  webFilterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111216',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 18,
    gap: 6,
  },
  webFilterPillActive: {
    borderColor: '#8b5cf6',
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
  },
  webFilterPillText: {
    color: '#d4d4d8',
    fontSize: 10.5,
    letterSpacing: 0.4,
    fontFamily: Platform.select({ ios: 'RobotoMono-Medium', android: 'RobotoMono-Medium', default: 'monospace' }),
  },
  dropdownCaret: {
    color: '#71717a',
    fontSize: 8,
  },
  // Top Selling Events Styles (Web RA Aesthetic)
  topSellingSection: {
    marginBottom: 20,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  taglineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#a855f7',
  },
  sectionTagline: {
    color: '#a855f7',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    fontFamily: Platform.select({ ios: 'RobotoMono-Medium', android: 'RobotoMono-Medium', default: 'monospace' }),
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 22,
    letterSpacing: -0.5,
    fontFamily: Platform.select({ ios: 'Oswald-Bold', android: 'Oswald-Bold', default: 'sans-serif' }),
  },
  topSellingList: {
    paddingRight: 16,
    gap: 12,
  },
  topSellingCard: {
    width: 250,
    height: 160,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#121318',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  topSellingFlyer: {
    width: '100%',
    height: '100%',
  },
  topSellingBadgeRow: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  topSellingFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 10,
    backgroundColor: 'rgba(12, 13, 17, 0.88)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  topSellingTitle: {
    color: '#ffffff',
    fontSize: 15,
    letterSpacing: -0.2,
    fontFamily: Platform.select({ ios: 'Oswald-Bold', android: 'Oswald-Bold', default: 'sans-serif' }),
    marginBottom: 2,
  },
  feedHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 12,
    marginTop: 4,
  },
  feedTitle: {
    color: '#ffffff',
    fontSize: 19,
    letterSpacing: -0.4,
    fontFamily: Platform.select({ ios: 'Oswald-Bold', android: 'Oswald-Bold', default: 'sans-serif' }),
  },
  feedCount: {
    color: '#71717a',
    fontSize: 11,
    fontFamily: Platform.select({ ios: 'RobotoMono-Medium', android: 'RobotoMono-Medium', default: 'monospace' }),
  },
  // Main Feed Cards
  cardContainer: {
    marginHorizontal: 16,
    marginBottom: 18,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#121318',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    height: 230,
  },
  cardFlyer: {
    width: '100%',
    height: '100%',
  },
  cardDarkScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
  },
  badgeRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  glassBadge: {
    backgroundColor: 'rgba(15, 17, 23, 0.85)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  dateBadgeText: {
    color: '#ffffff',
    fontSize: 10.5,
    fontFamily: Platform.select({ ios: 'RobotoMono-Medium', android: 'RobotoMono-Medium', default: 'monospace' }),
  },
  priceGlassBadge: {
    backgroundColor: '#8b5cf6',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
  },
  priceBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
    fontFamily: Platform.select({ ios: 'RobotoMono-Medium', android: 'RobotoMono-Medium', default: 'monospace' }),
  },
  cardGlassFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 14,
    backgroundColor: 'rgba(12, 13, 17, 0.9)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  cardTitle: {
    color: '#ffffff',
    fontSize: 18,
    letterSpacing: -0.3,
    marginBottom: 4,
    fontFamily: Platform.select({ ios: 'Oswald-Bold', android: 'Oswald-Bold', default: 'sans-serif' }),
  },
  cardVenue: {
    color: '#a1a1aa',
    fontSize: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  emptyTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontFamily: Platform.select({ ios: 'Oswald-Bold', android: 'Oswald-Bold', default: 'sans-serif' }),
    marginBottom: 6,
  },
  emptySubtitle: {
    color: '#71717a',
    fontSize: 13,
  },
  // Bottom Sheet Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#121318',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingTop: 18,
    paddingBottom: Platform.OS === 'ios' ? 36 : 20,
    maxHeight: '65%',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  modalHeaderTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontFamily: Platform.select({ ios: 'RobotoMono-Medium', android: 'RobotoMono-Medium', default: 'monospace' }),
  },
  modalCloseText: {
    color: '#a1a1aa',
    fontSize: 16,
    padding: 4,
  },
  modalScroll: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  modalOptionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 4,
  },
  modalOptionItemActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.18)',
  },
  modalOptionText: {
    color: '#d4d4d8',
    fontSize: 13,
    fontFamily: Platform.select({ ios: 'RobotoMono-Medium', android: 'RobotoMono-Medium', default: 'monospace' }),
  },
  modalOptionTextActive: {
    color: '#c084fc',
    fontWeight: '800',
  },
  modalCheckmark: {
    color: '#c084fc',
    fontSize: 14,
    fontWeight: '800',
  },
});
