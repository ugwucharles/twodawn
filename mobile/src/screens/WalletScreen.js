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
  Platform,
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
      if (Array.isArray(saved)) {
        setTickets(saved);
        if (saved.length > 0 && !selectedTicket) {
          setSelectedTicket(saved[0]);
        }
      }
    } catch (_) {
      setTickets([]);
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
      if (found && Array.isArray(found) && found.length > 0) {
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
    } catch (_) {
      Alert.alert('Error', 'Unable to retrieve tickets. Please check your connection.');
    } finally {
      setSearching(false);
    }
  };

  const toggleBrightness = async () => {
    try {
      let Brightness;
      try {
        Brightness = require('expo-brightness');
      } catch (_) {}

      if (Brightness && typeof Brightness.setBrightnessAsync === 'function') {
        if (!brightnessBoosted) {
          try {
            await Brightness.requestPermissionsAsync();
          } catch (_) {}
          await Brightness.setBrightnessAsync(1.0);
          setBrightnessBoosted(true);
        } else {
          await Brightness.useSystemBrightnessAsync();
          setBrightnessBoosted(false);
        }
      } else {
        setBrightnessBoosted(!brightnessBoosted);
      }
    } catch (_) {
      setBrightnessBoosted(!brightnessBoosted);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>TICKET WALLET</Text>
        <Text style={styles.headerSubtitle}>
          INSTANT ACCESS AT THE GATE — WORKS 100% OFFLINE
        </Text>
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
          activeOpacity={0.8}
        >
          {searching ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.searchButtonText}>ADD</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Main Ticket Display */}
      {selectedTicket ? (
        <View style={styles.activeTicketCard}>
          {/* Top Bar inside card */}
          <View style={styles.ticketCardHeader}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.ticketEventTitle} numberOfLines={1}>
                {selectedTicket.event_title || selectedTicket.title || 'Event Pass'}
              </Text>
              <Text style={styles.ticketVenue}>
                📍 {selectedTicket.venue || 'Venue Door'}
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.brightnessBtn,
                brightnessBoosted && styles.brightnessBtnActive,
              ]}
              onPress={toggleBrightness}
              activeOpacity={0.7}
            >
              <Text style={styles.brightnessIcon}>☀️</Text>
              <Text style={styles.brightnessText}>
                {brightnessBoosted ? 'MAX' : 'BOOST'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* High-Contrast Scannable QR Code Box */}
          <View style={styles.qrContainer}>
            <View style={styles.qrWhiteBox}>
              <View style={styles.qrMockPlaceholder}>
                <Text style={styles.qrRefCode}>
                  {selectedTicket.paystack_reference ||
                    selectedTicket.reference ||
                    'TICKET_PASS'}
                </Text>
                <Text style={styles.qrScanInstructions}>
                  Show this code to door security
                </Text>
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
              <Text style={styles.metaValue}>
                {selectedTicket.quantity || 1} PERSON(S)
              </Text>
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
          <Text style={styles.emptyTitle}>NO TICKETS STORED LOCALLY</Text>
          <Text style={styles.emptySubtitle}>
            Enter your order reference code or buyer email above to save tickets for offline door access.
          </Text>
        </View>
      )}

      {/* Ticket List if multiple */}
      {tickets.length > 1 && (
        <View style={styles.historySection}>
          <Text style={styles.historyTitle}>
            ALL STORED TICKETS ({tickets.length})
          </Text>
          <FlatList
            data={tickets}
            keyExtractor={(item) =>
              String(item.paystack_reference || item.id)
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.ticketRow,
                  selectedTicket?.paystack_reference ===
                    item.paystack_reference && styles.ticketRowSelected,
                ]}
                onPress={() => setSelectedTicket(item)}
              >
                <Text style={styles.ticketRowTitle}>
                  {item.event_title || item.title || 'Event Ticket'}
                </Text>
                <Text style={styles.ticketRowRef}>
                  {item.paystack_reference}
                </Text>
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
    backgroundColor: '#090a0c',
    paddingBottom: 110,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 10,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 24,
    letterSpacing: -0.4,
    fontFamily: Platform.select({
      ios: 'Oswald-Bold',
      android: 'Oswald-Bold',
      default: 'sans-serif',
    }),
  },
  headerSubtitle: {
    color: '#71717a',
    fontSize: 10,
    marginTop: 3,
    letterSpacing: 0.5,
    fontFamily: Platform.select({
      ios: 'RobotoMono-Medium',
      android: 'RobotoMono-Medium',
      default: 'monospace',
    }),
  },
  searchRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: '#131417',
    borderWidth: 1,
    borderColor: '#27272a',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 44,
    color: '#ffffff',
    fontSize: 13,
  },
  searchButton: {
    backgroundColor: '#8b5cf6',
    paddingHorizontal: 18,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontFamily: Platform.select({
      ios: 'RobotoMono-Medium',
      android: 'RobotoMono-Medium',
      default: 'monospace',
    }),
  },
  activeTicketCard: {
    marginHorizontal: 20,
    backgroundColor: '#121318',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
  },
  ticketCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  ticketEventTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontFamily: Platform.select({
      ios: 'Oswald-Bold',
      android: 'Oswald-Bold',
      default: 'sans-serif',
    }),
  },
  ticketVenue: {
    color: '#a1a1aa',
    fontSize: 12,
    marginTop: 2,
  },
  brightnessBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  brightnessBtnActive: {
    borderColor: '#f59e0b',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  brightnessIcon: {
    fontSize: 11,
    marginRight: 4,
  },
  brightnessText: {
    color: '#ffffff',
    fontSize: 10,
    fontFamily: Platform.select({
      ios: 'RobotoMono-Medium',
      android: 'RobotoMono-Medium',
      default: 'monospace',
    }),
  },
  qrContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  qrWhiteBox: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    width: '100%',
    alignItems: 'center',
  },
  qrMockPlaceholder: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  qrRefCode: {
    color: '#090a0c',
    fontSize: 16,
    letterSpacing: 1.5,
    marginBottom: 6,
    fontFamily: Platform.select({
      ios: 'RobotoMono-Medium',
      android: 'RobotoMono-Medium',
      default: 'monospace',
    }),
  },
  qrScanInstructions: {
    color: '#71717a',
    fontSize: 11,
  },
  metaGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 14,
    marginTop: 6,
  },
  metaItem: {
    alignItems: 'center',
  },
  metaLabel: {
    color: '#71717a',
    fontSize: 9.5,
    letterSpacing: 0.8,
    marginBottom: 2,
    fontFamily: Platform.select({
      ios: 'RobotoMono-Medium',
      android: 'RobotoMono-Medium',
      default: 'monospace',
    }),
  },
  metaValue: {
    color: '#ffffff',
    fontSize: 12,
    fontFamily: Platform.select({
      ios: 'RobotoMono-Medium',
      android: 'RobotoMono-Medium',
      default: 'monospace',
    }),
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 40,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    color: '#ffffff',
    fontSize: 18,
    letterSpacing: -0.3,
    marginBottom: 6,
    fontFamily: Platform.select({
      ios: 'Oswald-Bold',
      android: 'Oswald-Bold',
      default: 'sans-serif',
    }),
  },
  emptySubtitle: {
    color: '#71717a',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  historySection: {
    marginTop: 20,
    paddingHorizontal: 20,
    flex: 1,
  },
  historyTitle: {
    color: '#a1a1aa',
    fontSize: 11,
    letterSpacing: 0.8,
    marginBottom: 8,
    fontFamily: Platform.select({
      ios: 'RobotoMono-Medium',
      android: 'RobotoMono-Medium',
      default: 'monospace',
    }),
  },
  ticketRow: {
    backgroundColor: '#121318',
    padding: 14,
    borderRadius: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  ticketRowSelected: {
    borderColor: '#8b5cf6',
  },
  ticketRowTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontFamily: Platform.select({
      ios: 'Oswald-Bold',
      android: 'Oswald-Bold',
      default: 'sans-serif',
    }),
  },
  ticketRowRef: {
    color: '#71717a',
    fontSize: 11,
    marginTop: 2,
    fontFamily: Platform.select({
      ios: 'RobotoMono-Medium',
      android: 'RobotoMono-Medium',
      default: 'monospace',
    }),
  },
});
