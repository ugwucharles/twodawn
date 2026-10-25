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
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { THEME } from '../constants/theme';
import { API } from '../services/api';
import { useAudio } from '../context/AudioContext';

const CITIES = ['All Nigeria', 'Lagos', 'Abuja', 'Port Harcourt'];

export default function ExploreScreen({ navigation }) {
  const [events, setEvents] = useState([]);
  const [topSelling, setTopSelling] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCity, setSelectedCity] = useState('All Nigeria');
  const [searchQuery, setSearchQuery] = useState('');
  const { isPlaying, togglePlay } = useAudio();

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
    const matchesCity =
      selectedCity === 'All Nigeria' ||
      (ev.state && ev.state.toLowerCase().includes(selectedCity.toLowerCase())) ||
      (ev.venue && ev.venue.toLowerCase().includes(selectedCity.toLowerCase()));

    const matchesSearch =
      !searchQuery ||
      ev.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ev.venue && ev.venue.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCity && matchesSearch;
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
            <Text style={styles.dateBadgeText}>{dateFormatted}</Text>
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

  const renderHeader = () => (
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

      {/* Glassy City Pills */}
      <View style={styles.cityList}>
        {CITIES.map((city) => {
          const isSelected = selectedCity === city;
          return (
            <TouchableOpacity
              key={city}
              style={[styles.glassCityChip, isSelected && styles.glassCityChipActive]}
              onPress={() => setSelectedCity(city)}
            >
              <Text style={[styles.cityChipText, isSelected && styles.cityChipTextActive]}>
                {city}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Top Selling Events Section (Resident Advisor aesthetic like on web) */}
      {topSelling.length > 0 && (
        <View style={styles.topSellingSection}>
          <View style={styles.sectionHeader}>
            <View style={styles.taglineRow}>
              <View style={styles.pulseDot} />
              <Text style={styles.sectionTagline}>TOP SELLING • VERIFIED TICKETS</Text>
            </View>
            <Text style={styles.sectionTitle}>Top Selling Events</Text>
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

      {/* Explore Feed Section Title */}
      <View style={styles.feedHeaderRow}>
        <Text style={styles.feedTitle}>Upcoming Experiences</Text>
        <Text style={styles.feedCount}>{filteredEvents.length} events</Text>
      </View>
    </View>
  );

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
            <Text style={styles.dateBadgeText}>{dateFormatted}</Text>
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

      {/* Fixed Sticky Header (Logo + Audio Pill) — stays pinned on scroll like WhatsApp */}
      <View style={styles.stickyHeader}>
        <Image
          source={require('../../assets/logo-white2.png')}
          style={styles.realLogo}
          resizeMode="contain"
        />
        <TouchableOpacity
          style={[styles.audioGlassPill, isPlaying && styles.audioGlassPillPlaying]}
          onPress={togglePlay}
          activeOpacity={0.8}
        >
          <Text style={styles.audioPillIcon}>{isPlaying ? '⏸' : '▶'}</Text>
          <Text style={styles.audioPillText}>
            {isPlaying ? 'Afrobeat Live' : 'Play Vibes'}
          </Text>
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
              <Text style={styles.emptyTitle}>No events found</Text>
              <Text style={styles.emptySubtitle}>Try changing your city or search filters</Text>
            </View>
          }
        />
      )}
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
  },
  listContent: {
    paddingBottom: 115, // Clearance for WhatsApp style floating bottom pill
  },
  stickyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#090a0c',
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    zIndex: 10,
  },
  realLogo: {
    width: 125,
    height: 32,
  },
  audioGlassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  audioGlassPillPlaying: {
    borderColor: '#8b5cf6',
    backgroundColor: 'rgba(139, 92, 246, 0.22)',
  },
  audioPillIcon: {
    color: '#8b5cf6',
    fontSize: 12,
    marginRight: 6,
  },
  audioPillText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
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
    height: 40, // Compact height
    marginBottom: 12,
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
  cityList: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  glassCityChip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  glassCityChipActive: {
    backgroundColor: '#8b5cf6',
    borderColor: '#a855f7',
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  cityChipText: {
    color: '#a1a1aa',
    fontSize: 12,
    fontWeight: '600',
  },
  cityChipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  // Top Selling Events Styles (Web aesthetic)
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
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.4,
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
    fontSize: 14,
    fontWeight: '800',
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
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  feedCount: {
    color: '#71717a',
    fontSize: 12,
    fontWeight: '600',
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
    backgroundColor: 'rgba(15, 17, 23, 0.82)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  dateBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  priceGlassBadge: {
    backgroundColor: '#8b5cf6',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
  },
  priceBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  cardGlassFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 14,
    backgroundColor: 'rgba(12, 13, 17, 0.88)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  cardTitle: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 4,
    letterSpacing: -0.2,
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
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySubtitle: {
    color: '#71717a',
    fontSize: 14,
  },
});
