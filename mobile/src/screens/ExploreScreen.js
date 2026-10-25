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
} from 'react-native';
import { THEME } from '../constants/theme';
import { API } from '../services/api';
import { useAudio } from '../context/AudioContext';

const CITIES = ['All Nigeria', 'Lagos', 'Abuja', 'Port Harcourt'];

export default function ExploreScreen({ navigation }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCity, setSelectedCity] = useState('All Nigeria');
  const [searchQuery, setSearchQuery] = useState('');
  const { isPlaying, togglePlay, currentTrack } = useAudio();

  const loadEvents = async () => {
    try {
      const data = await API.getEvents();
      setEvents(data || []);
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

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {/* Brand Header */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.brandTitle}>
            2<Text style={{ color: THEME.colors.primary }}>DAWN</Text>
          </Text>
          <Text style={styles.brandSubtitle}>Discover Nigeria's Best Nights</Text>
        </View>

        {/* Floating Audio Vibes Pill */}
        <TouchableOpacity
          style={[styles.audioPill, isPlaying && styles.audioPillPlaying]}
          onPress={togglePlay}
          activeOpacity={0.8}
        >
          <Text style={styles.audioPillIcon}>{isPlaying ? '⏸' : '▶'}</Text>
          <Text style={styles.audioPillText} numberOfLines={1}>
            {isPlaying ? 'Afrobeat Vibes' : 'Play Music'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search Input */}
      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search parties, venues, concerts..."
          placeholderTextColor={THEME.colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Text style={{ color: THEME.colors.textMuted, fontSize: 16 }}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* City Chips */}
      <View style={styles.cityList}>
        {CITIES.map((city) => {
          const isSelected = selectedCity === city;
          return (
            <TouchableOpacity
              key={city}
              style={[styles.cityChip, isSelected && styles.cityChipActive]}
              onPress={() => setSelectedCity(city)}
            >
              <Text style={[styles.cityChipText, isSelected && styles.cityChipTextActive]}>
                {city}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const renderEventCard = ({ item }) => {
    const formattedPrice = item.price > 0 ? `₦${Number(item.price).toLocaleString()}` : 'FREE';
    const dateFormatted = item.starts_at
      ? new Date(item.starts_at).toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        })
      : 'Upcoming';

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.88}
        onPress={() => navigation.navigate('EventDetail', { event: item })}
      >
        <Image
          source={{ uri: item.image_url || 'https://twodawn.com.ng/logo.png' }}
          style={styles.cardImage}
          resizeMode="cover"
        />
        <View style={styles.cardGradientOverlay} />

        {/* Top Badges */}
        <View style={styles.badgeRow}>
          <View style={styles.dateBadge}>
            <Text style={styles.dateBadgeText}>{dateFormatted}</Text>
          </View>
          <View style={styles.priceBadge}>
            <Text style={styles.priceBadgeText}>{formattedPrice}</Text>
          </View>
        </View>

        {/* Card Details */}
        <View style={styles.cardDetails}>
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
      <StatusBar barStyle="light-content" backgroundColor={THEME.colors.background} />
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
    backgroundColor: THEME.colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: THEME.colors.textSecondary,
    marginTop: 12,
    fontSize: 14,
  },
  listContent: {
    paddingBottom: 40,
  },
  headerContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: THEME.colors.text,
    letterSpacing: 0.5,
  },
  brandSubtitle: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    fontWeight: '500',
  },
  audioPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.borderRadius.full,
    borderWidth: 1,
    borderColor: THEME.colors.cardBorder,
  },
  audioPillPlaying: {
    borderColor: THEME.colors.primary,
    backgroundColor: THEME.colors.primaryLight,
  },
  audioPillIcon: {
    color: THEME.colors.primary,
    fontSize: 12,
    marginRight: 6,
  },
  audioPillText: {
    color: THEME.colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.cardBorder,
    borderRadius: THEME.borderRadius.md,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 14,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: THEME.colors.text,
    fontSize: 14,
  },
  cityList: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  cityChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: THEME.borderRadius.full,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.cardBorder,
  },
  cityChipActive: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },
  cityChipText: {
    color: THEME.colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  cityChipTextActive: {
    color: '#ffffff',
  },
  card: {
    marginHorizontal: 16,
    marginBottom: 18,
    height: 240,
    borderRadius: THEME.borderRadius.lg,
    overflow: 'hidden',
    backgroundColor: THEME.colors.card,
    borderWidth: 1,
    borderColor: THEME.colors.cardBorder,
  },
  cardImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  cardGradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(9, 10, 12, 0.55)',
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 14,
  },
  dateBadge: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  dateBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  priceBadge: {
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  priceBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
  cardDetails: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: 'rgba(9, 10, 12, 0.85)',
  },
  cardTitle: {
    color: THEME.colors.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  cardVenue: {
    color: THEME.colors.textSecondary,
    fontSize: 13,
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
    color: THEME.colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySubtitle: {
    color: THEME.colors.textMuted,
    fontSize: 14,
  },
});
