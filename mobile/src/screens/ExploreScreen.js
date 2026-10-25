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
} from 'react-native';
import { THEME } from '../constants/theme';
import { API } from '../services/api';
import { useAudio } from '../context/AudioContext';
import GlassCard from '../components/GlassCard';

const CITIES = ['All Nigeria', 'Lagos', 'Abuja', 'Port Harcourt'];

export default function ExploreScreen({ navigation }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCity, setSelectedCity] = useState('All Nigeria');
  const [searchQuery, setSearchQuery] = useState('');
  const { isPlaying, togglePlay } = useAudio();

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
      {/* Top Bar with Real Logo & Glassy Audio Pill */}
      <View style={styles.topBar}>
        <Image
          source={require('../../assets/logo-white2.png')}
          style={styles.realLogo}
          resizeMode="contain"
        />

        {/* Floating Glassy Audio Vibes Pill */}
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

      {/* Glassy Search Input */}
      <View style={styles.glassSearchBox}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search parties, venues, concerts..."
          placeholderTextColor="#71717a"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Text style={{ color: '#71717a', fontSize: 16 }}>✕</Text>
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
          source={{ uri: item.image_url || 'https://twodawn.com.ng/logo.png' }}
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
  headerContainer: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 8 : 16,
    paddingBottom: 8,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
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
  glassSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 14,
  },
  searchIcon: {
    fontSize: 15,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 14,
  },
  cityList: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  glassCityChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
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
    fontSize: 13,
    fontWeight: '600',
  },
  cityChipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  cardContainer: {
    marginHorizontal: 16,
    marginBottom: 20,
    height: 250,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#121316',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
  },
  cardFlyer: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  cardDarkScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(9, 10, 12, 0.45)',
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 14,
    zIndex: 2,
  },
  glassBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  dateBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  priceGlassBadge: {
    backgroundColor: '#8b5cf6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
  },
  priceBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  cardGlassFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: 'rgba(12, 13, 17, 0.88)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  cardTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  cardVenue: {
    color: '#a1a1aa',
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
