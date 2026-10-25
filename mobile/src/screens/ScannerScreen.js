import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { THEME } from '../constants/theme';
import { API } from '../services/api';

export default function ScannerScreen() {
  const [hasPermission, setHasPermission] = useState(null);
  const [scanned, setScanned] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [manualCode, setManualCode] = useState('');
  const [manualModalVisible, setManualModalVisible] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [checkInCount, setCheckInCount] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const { Camera } = require('expo-camera');
        const { status } = await Camera.requestCameraPermissionsAsync();
        setHasPermission(status === 'granted');
      } catch (_) {
        setHasPermission(false);
      }
    })();
  }, []);

  const triggerFeedback = async (isSuccess) => {
    try {
      const Haptics = require('expo-haptics');
      if (isSuccess) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (_) {}
  };

  const handleBarcodeScanned = async ({ data }) => {
    if (scanned || verifying) return;
    setScanned(true);
    await processCode(data);
  };

  const processCode = async (code) => {
    setVerifying(true);
    try {
      const res = await API.verifyTicketAtDoor(code);
      if (res.valid) {
        await triggerFeedback(true);
        setCheckInCount((prev) => prev + (res.order?.quantity || 1));
        setScanResult({
          valid: true,
          title: 'ACCESS GRANTED ✅',
          guest: res.order?.buyer_name || 'Guest',
          quantity: res.order?.quantity || 1,
          event: res.order?.event_title || 'Event Pass',
          code,
        });
      } else {
        await triggerFeedback(false);
        setScanResult({
          valid: false,
          title: res.already ? 'ALREADY USED ⚠️' : 'INVALID TICKET ❌',
          message: res.message || 'This ticket is not valid for entry.',
          code,
        });
      }
    } catch (e) {
      setScanResult({
        valid: false,
        title: 'SCANNER ERROR ⚠️',
        message: 'Could not reach server to verify ticket.',
        code,
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleManualSubmit = async () => {
    if (!manualCode.trim()) return;
    setManualModalVisible(false);
    const code = manualCode.trim();
    setManualCode('');
    await processCode(code);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Scanner HUD */}
      <View style={styles.topHUD}>
        <View>
          <Text style={styles.hudTitle}>Gate Scanner</Text>
          <Text style={styles.hudSubtitle}>Door Check-in Mode</Text>
        </View>
        <View style={styles.counterPill}>
          <Text style={styles.counterLabel}>CHECKED IN</Text>
          <Text style={styles.counterValue}>{checkInCount}</Text>
        </View>
      </View>

      {/* Viewfinder Area */}
      <View style={styles.cameraBox}>
        {hasPermission === false ? (
          <View style={styles.permissionBox}>
            <Text style={styles.permissionEmoji}>📷</Text>
            <Text style={styles.permissionTitle}>Camera Permission Required</Text>
            <Text style={styles.permissionText}>
              Allow camera access to scan QR tickets at the gate.
            </Text>
          </View>
        ) : (
          <View style={styles.viewFinderContainer}>
            {/* Viewfinder Target Frame */}
            <View style={styles.targetFrame}>
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />
              <Text style={styles.targetInstructions}>Align QR code inside frame</Text>
            </View>
          </View>
        )}

        {/* Scan Result Overlay Modal */}
        {scanResult && (
          <View
            style={[
              styles.resultOverlay,
              scanResult.valid ? styles.resultOverlaySuccess : styles.resultOverlayError,
            ]}
          >
            <Text style={styles.resultTitle}>{scanResult.title}</Text>
            {scanResult.valid ? (
              <View style={styles.resultDetails}>
                <Text style={styles.resultGuestName}>{scanResult.guest}</Text>
                <Text style={styles.resultQuantity}>{scanResult.quantity} Pass(es)</Text>
                <Text style={styles.resultEvent}>{scanResult.event}</Text>
              </View>
            ) : (
              <Text style={styles.resultMessage}>{scanResult.message}</Text>
            )}

            <TouchableOpacity
              style={styles.nextScanBtn}
              onPress={() => {
                setScanResult(null);
                setScanned(false);
              }}
            >
              <Text style={styles.nextScanBtnText}>Scan Next Ticket</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Bottom Action Bar */}
      <View style={styles.bottomActions}>
        <TouchableOpacity
          style={styles.manualBtn}
          onPress={() => setManualModalVisible(true)}
        >
          <Text style={styles.manualBtnText}>⌨️ Enter Code Manually</Text>
        </TouchableOpacity>
      </View>

      {/* Manual Code Entry Modal */}
      <Modal visible={manualModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Manual Ticket Entry</Text>
            <Text style={styles.modalSubtitle}>
              Type the reference code or ticket number from the buyer's email:
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. PA_a1b2c3d4..."
              placeholderTextColor={THEME.colors.textMuted}
              value={manualCode}
              onChangeText={setManualCode}
              autoCapitalize="characters"
            />
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setManualModalVisible(false)}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalVerifyBtn} onPress={handleManualSubmit}>
                <Text style={styles.modalVerifyBtnText}>Verify</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  topHUD: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.cardBorder,
  },
  hudTitle: {
    color: THEME.colors.text,
    fontSize: 22,
    fontWeight: '900',
  },
  hudSubtitle: {
    color: THEME.colors.textMuted,
    fontSize: 12,
  },
  counterPill: {
    backgroundColor: THEME.colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: THEME.borderRadius.md,
    borderWidth: 1,
    borderColor: THEME.colors.cardBorder,
    alignItems: 'center',
  },
  counterLabel: {
    color: THEME.colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  counterValue: {
    color: THEME.colors.primary,
    fontSize: 16,
    fontWeight: '900',
  },
  cameraBox: {
    flex: 1,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  permissionBox: {
    padding: 30,
    alignItems: 'center',
  },
  permissionEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  permissionTitle: {
    color: THEME.colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  permissionText: {
    color: THEME.colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  viewFinderContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  targetFrame: {
    width: 250,
    height: 250,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  targetInstructions: {
    position: 'absolute',
    bottom: -32,
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
    fontWeight: '600',
  },
  corner: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderColor: THEME.colors.primary,
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4 },
  resultOverlay: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    borderRadius: THEME.borderRadius.lg,
    padding: 20,
    alignItems: 'center',
  },
  resultOverlaySuccess: {
    backgroundColor: '#064e3b',
    borderWidth: 2,
    borderColor: THEME.colors.success,
  },
  resultOverlayError: {
    backgroundColor: '#7f1d1d',
    borderWidth: 2,
    borderColor: THEME.colors.error,
  },
  resultTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 8,
  },
  resultDetails: {
    alignItems: 'center',
    marginBottom: 14,
  },
  resultGuestName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
  resultQuantity: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 14,
    marginTop: 2,
  },
  resultEvent: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginTop: 2,
  },
  resultMessage: {
    color: '#fff',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 14,
  },
  nextScanBtn: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: THEME.borderRadius.md,
  },
  nextScanBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '800',
  },
  bottomActions: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 95,
    backgroundColor: 'rgba(12, 13, 16, 0.9)',
    borderTopWidth: 1,
    borderTopColor: THEME.colors.cardBorder,
  },
  manualBtn: {
    backgroundColor: THEME.colors.card,
    borderWidth: 1,
    borderColor: THEME.colors.cardBorder,
    paddingVertical: 14,
    borderRadius: THEME.borderRadius.md,
    alignItems: 'center',
  },
  manualBtnText: {
    color: THEME.colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: THEME.colors.card,
    borderRadius: THEME.borderRadius.lg,
    padding: 24,
    borderWidth: 1,
    borderColor: THEME.colors.cardBorder,
  },
  modalTitle: {
    color: THEME.colors.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  modalSubtitle: {
    color: THEME.colors.textMuted,
    fontSize: 13,
    marginBottom: 16,
    lineHeight: 18,
  },
  modalInput: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.cardBorder,
    borderRadius: THEME.borderRadius.md,
    paddingHorizontal: 14,
    height: 48,
    color: THEME.colors.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 20,
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  modalCancelBtnText: {
    color: THEME.colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  modalVerifyBtn: {
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: THEME.borderRadius.md,
  },
  modalVerifyBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
});
