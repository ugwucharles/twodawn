import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Share,
  Linking,
} from 'react-native';
import { THEME } from '../constants/theme';
import { WalletStorage } from '../services/walletStorage';

export default function EventDetailScreen({ route, navigation }) {
  const { event } = route.params;
  const [selectedTier, setSelectedTier] = useState(null);

  const formattedDate = event.starts_at
    ? new Date(event.starts_at).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Date TBD';

  const formattedTime = event.starts_at
    ? new Date(event.starts_at).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

  const handleShare = async () => {
    try {
      const url = event.url || `https://twodawn.com.ng/events/${event.id}`;
      await Share.share({
        message: `Catch me at ${event.title}! Get tickets on 2DAWN: ${url}`,
        url,
      });
    } catch (e) {}
  };

  const handleCheckout = () => {
    // Open Paystack checkout web view or redirect to secure web checkout
    const webCheckoutUrl = `https://twodawn.com.ng/events/${event.id}/checkout`;
    Linking.openURL(webCheckoutUrl).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Event Flyer */}
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: event.image_url || 'https://twodawn.com.ng/logo.png' }}
            style={styles.image}
            resizeMode="cover"
          />
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
            <Text style={styles.shareIcon}>↗</Text>
          </TouchableOpacity>
        </View>

        {/* Info Content */}
        <View style={styles.content}>
          <View style={styles.priceRow}>
            <Text style={styles.priceTag}>
              {event.price > 0 ? `₦${Number(event.price).toLocaleString()}` : 'FREE ENTRY'}
            </Text>
            {event.capacity && (
              <Text style={styles.capacityTag}>⚡ Limited Capacity</Text>
            )}
          </View>

          <Text style={styles.title}>{event.title}</Text>

          {/* Quick Info Box */}
          <View style={styles.infoBox}>
            <View style={styles.infoRow}>
              <Text style={styles.infoEmoji}>📅</Text>
              <View>
                <Text style={styles.infoPrimary}>{formattedDate}</Text>
                {formattedTime ? <Text style={styles.infoSecondary}>{formattedTime}</Text> : null}
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <Text style={styles.infoEmoji}>📍</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoPrimary}>{event.venue || 'Venue to be announced'}</Text>
                {event.state ? <Text style={styles.infoSecondary}>{event.state}, Nigeria</Text> : null}
              </View>
            </View>
          </View>

          {/* Ticket Tiers */}
          {Array.isArray(event.ticket_types) && event.ticket_types.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Ticket Options</Text>
              {event.ticket_types.map((tier, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[styles.tierCard, selectedTier === idx && styles.tierCardActive]}
                  onPress={() => setSelectedTier(idx)}
                >
                  <View>
                    <Text style={styles.tierName}>{tier.name}</Text>
                    {tier.perks ? <Text style={styles.tierPerks}>{tier.perks}</Text> : null}
                  </View>
                  <Text style={styles.tierPrice}>₦{Number(tier.price || 0).toLocaleString()}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* About Event */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About this Event</Text>
            <Text style={styles.description}>
              {event.description || event.must_know || 'Join the experience. Tickets are limited.'}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Floating Buy Bar */}
      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.bottomPriceLabel}>Total Price</Text>
          <Text style={styles.bottomPrice}>
            {event.price > 0 ? `₦${Number(event.price).toLocaleString()}` : 'FREE'}
          </Text>
        </View>
        <TouchableOpacity style={styles.buyButton} activeOpacity={0.85} onPress={handleCheckout}>
          <Text style={styles.buyButtonText}>
            {event.price > 0 ? 'Buy Tickets' : 'Claim Free Pass'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  scroll: {
    paddingBottom: 100,
  },
  imageContainer: {
    height: 320,
    width: '100%',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  shareButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareIcon: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  content: {
    padding: 20,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priceTag: {
    color: THEME.colors.primary,
    fontSize: 22,
    fontWeight: '900',
  },
  capacityTag: {
    color: THEME.colors.warning,
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    color: THEME.colors.text,
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 18,
  },
  infoBox: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.borderRadius.md,
    borderWidth: 1,
    borderColor: THEME.colors.cardBorder,
    padding: 16,
    marginBottom: 24,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoEmoji: {
    fontSize: 22,
    marginRight: 14,
  },
  infoPrimary: {
    color: THEME.colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  infoSecondary: {
    color: THEME.colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: THEME.colors.cardBorder,
    marginVertical: 12,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: THEME.colors.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },
  tierCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.cardBorder,
    borderRadius: THEME.borderRadius.md,
    padding: 16,
    marginBottom: 10,
  },
  tierCardActive: {
    borderColor: THEME.colors.primary,
    backgroundColor: THEME.colors.primaryLight,
  },
  tierName: {
    color: THEME.colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  tierPerks: {
    color: THEME.colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  tierPrice: {
    color: THEME.colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  description: {
    color: THEME.colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: THEME.colors.surface,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.cardBorder,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  bottomPriceLabel: {
    color: THEME.colors.textMuted,
    fontSize: 12,
  },
  bottomPrice: {
    color: THEME.colors.text,
    fontSize: 20,
    fontWeight: '900',
  },
  buyButton: {
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: THEME.borderRadius.md,
  },
  buyButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
});
