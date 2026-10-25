// Local wallet storage for caching purchased tickets so they are accessible
// even when completely offline at underground / crowded event venues with 0 internet!

let memoryStorage = {};

const fallbackStorage = {
  async getItem(key) {
    return memoryStorage[key] || null;
  },
  async setItem(key, val) {
    memoryStorage[key] = String(val);
  },
  async removeItem(key) {
    delete memoryStorage[key];
  },
};

function getStorage() {
  try {
    const mod = require('@react-native-async-storage/async-storage');
    const storage = mod?.default || mod;
    if (storage && typeof storage.getItem === 'function') {
      return storage;
    }
  } catch (_) {}

  return fallbackStorage;
}

const TICKETS_KEY = '2dawn_offline_wallet_tickets_v1';

export const WalletStorage = {
  async getTickets() {
    try {
      const storage = getStorage();
      const raw = await storage.getItem(TICKETS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  },

  async saveTicket(ticket) {
    try {
      if (!ticket || !ticket.paystack_reference) return false;
      const storage = getStorage();
      const existing = await WalletStorage.getTickets();
      const filtered = existing.filter(
        (t) => t.paystack_reference !== ticket.paystack_reference
      );
      filtered.unshift({
        ...ticket,
        saved_at: new Date().toISOString(),
      });
      await storage.setItem(TICKETS_KEY, JSON.stringify(filtered));
      return true;
    } catch (_) {
      return false;
    }
  },

  async removeTicket(reference) {
    try {
      const storage = getStorage();
      const existing = await WalletStorage.getTickets();
      const filtered = existing.filter(
        (t) => t.paystack_reference !== reference
      );
      await storage.setItem(TICKETS_KEY, JSON.stringify(filtered));
      return true;
    } catch (_) {
      return false;
    }
  },
};
