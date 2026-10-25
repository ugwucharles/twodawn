import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { THEME } from '../constants/theme';
import { WalletStorage } from '../services/walletStorage';
import { API } from '../services/api';

export default function WalletScreen() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchCode, setSearchCode] = useState('');
  const [searching, setSearching] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [brightnessBoosted, setBrightnessBoosted] = useState(false);

  const loadLocalTickets = async () => {
    try {
      const saved = await WalletStorage.getTickets();
      setTickets(saved);
      if (saved.length > 0 && !selectedTicket) {
        setSelectedTicket(saved[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLocalTickets();
  }, []);

  const handleSearchAndAdd = async () => {
    if (!searchCode.trim()) return;
    setSearching(true);
    try {
      const found = await API.searchTickets(searchCode.trim());
      if (found && found.length > 0) {
        for (const t of found) {
          await WalletStorage.saveTicket(t);
        }
        await loadLocalTickets();
        setSelectedTicket(found[0]);
        setSearchCode('');
        Alert.alert('Success', `Loaded ${found.length} ticket(s) to your offline wallet!`);
      } else {
        Alert.alert('Not Found', 'No tickets found matching that code or email.');
      }
    } catch (e) {
      Alert.alert('Error', 'Unable to retrieve tickets. Please check your connection.');
    } finally {
      setSearching(false);
    }
  };

  const toggleBrightness = async () => {
    try {
      const Brightness = require('expo-brightness');
      if (!brightnessBoosted) {
        await Brightness.requestPermissionsAsync();
        await Brightness.setBrightnessAsync(1.0);
        setBrightnessBoosted(true);
      } else {
        await Brightness.useSystemBrightnessAsync();
        setBrightnessBoosted(false);
      }
    } catch (_) {
      setBrightnessBoosted(!brightnessBoosted);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Ticket Wallet</Text>
        <Text style={styles.headerSubtitle}>Instant access at the gate — works 100% offline</Text>
      </View>

      {/* Lookup Bar */}
      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          placeholder="Enter ticket code or buyer email..."
          placeholderTextColor={THEME.colors.textMuted}
          value={searchCode}
          onChangeText={setSearchCode}
          autoCapitalize="none"
        />
        <TouchableOpacity
          style={styles.searchButton}
          onPress={handleSearchAndAdd}
          disabled={searching}
        >
          {searching ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.searchButtonText}>Add</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Main Ticket Display */}
      {selectedTicket ? (
        <View style={styles.activeTicketCard}>
          {/* Top Bar inside card */}
          <View style={styles.ticketCardHeader}>
            <View>
              <Text style={styles.ticketEventTitle} numberOfLines={1}>
                {selectedTicket.event_title || selectedTicket.title || 'Event Pass'}
              </Text>
              <Text style={styles.ticketVenue}>📍 {selectedTicket.venue || 'Venue Door'}</Text>
            </View>
            <TouchableOpacity
              style={[styles.brightnessBtn, brightnessBoosted && styles.brightnessBtnActive]}
              onPress={toggleBrightness}
            >
              <Text style={styles.brightnessIcon}>☀️</Text>
              <Text style={styles.brightnessText}>{brightnessBoosted ? 'MAX' : 'Boost'}</Text>
            </TouchableOpacity>
          </View>

          {/* High-Contrast Scannable QR Code Box */}
          <View style={styles.qrContainer}>
            <View style={styles.qrWhiteBox}>
              {/* QR display fallback or SVG */}
              <View style={styles.qrMockPlaceholder}>
                <Text style={styles.qrRefCode}>
                  {selectedTicket.paystack_reference || selectedTicket.reference || 'TICKET_PASS'}
                </Text>
                <Text style={styles.qrScanInstructions}>Show this code to door security</Text>
              </View>
            </View>
          </View>

          {/* Ticket Metadata Details */}
          <View style={styles.metaGrid}>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>GUEST</Text>
              <Text style={styles.metaValue} numberOfLines={1}>
                {selectedTicket.buyer_name || 'Ticket Holder'}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>PASSES</Text>
              <Text style={styles.metaValue}>{selectedTicket.quantity || 1} Person(s)</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>STATUS</Text>
              <Text style={[styles.metaValue, { color: THEME.colors.success }]}>
                {(selectedTicket.status || 'PAID').toUpperCase()}
              </Text>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🎟️</Text>
          <Text style={styles.emptyText}>No tickets stored locally yet</Text>
          <Text style={styles.emptySubtext}>
            Enter your order reference or email above to save tickets for offline door access.
          </Text>
        </View>
      )}

      {/* Ticket List if multiple */}
      {tickets.length > 1 && (
        <View style={styles.historySection}>
          <Text style={styles.historyTitle}>All Stored Tickets ({tickets.length})</Text>
          <FlatList
            data={tickets}
            keyExtractor={(item) => String(item.paystack_reference || item.id)}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.ticketRow,
                  selectedTicket?.paystack_reference === item.paystack_reference && styles.ticketRowSelected,
                ]}
                onPress={() => setSelectedTicket(item)}
              >
                <Text style={styles.ticketRowTitle}>{item.event_title || item.title || 'Event Ticket'}</Text>
                <Text style={styles.ticketRowRef}>{item.paystack_reference}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.background,
    paddingBottom: 110,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 10,
  },
  headerTitle: {
    color: THEME.colors.text,
    fontSize: 24,
    fontWeight: '900',
  },
  headerSubtitle: {
    color: THEME.colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  searchRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.cardBorder,
    borderRadius: THEME.borderRadius.md,
    paddingHorizontal: 14,
    height: 46,
    color: THEME.colors.text,
    fontSize: 13,
  },
  searchButton: {
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 18,
    borderRadius: THEME.borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  activeTicketCard: {
    marginHorizontal: 20,
    backgroundColor: THEME.colors.card,
    borderRadius: THEME.borderRadius.lg,
    borderWidth: 1,
    borderColor: THEME.colors.cardBorder,
    padding: 20,
  },
  ticketCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  ticketEventTitle: {
    color: THEME.colors.text,
    fontSize: 18,
    fontWeight: '800',
    maxWidth: 220,
  },
  ticketVenue: {
    color: THEME.colors.textSecondary,
    fontSize: 13,
    marginTop: 3,
  },
  brightnessBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: THEME.borderRadius.full,
    borderWidth: 1,
    borderColor: THEME.colors.cardBorder,
  },
  brightnessBtnActive: {
    borderColor: THEME.colors.warning,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  brightnessIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  brightnessText: {
    color: THEME.colors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  qrContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  qrWhiteBox: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: THEME.borderRadius.md,
    alignItems: 'center',
    width: '100%',
  },
  qrMockPlaceholder: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  qrRefCode: {
    color: '#000000',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  qrScanInstructions: {
    color: '#666666',
    fontSize: 12,
    marginTop: 8,
    fontWeight: '600',
  },
  metaGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: THEME.colors.cardBorder,
    paddingTop: 14,
    marginTop: 8,
  },
  metaItem: {
    flex: 1,
  },
  metaLabel: {
    color: THEME.colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  metaValue: {
    color: THEME.colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 40,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    color: THEME.colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  emptySubtext: {
    color: THEME.colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  historySection: {
    marginTop: 24,
    paddingHorizontal: 20,
    flex: 1,
  },
  historyTitle: {
    color: THEME.colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  ticketRow: {
    backgroundColor: THEME.colors.surface,
    padding: 14,
    borderRadius: THEME.borderRadius.md,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: THEME.colors.cardBorder,
  },
  ticketRowSelected: {
    borderColor: THEME.colors.primary,
  },
  ticketRowTitle: {
    color: THEME.colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  ticketRowRef: {
    color: THEME.colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
});
