// Local wallet storage for caching purchased tickets so they are accessible
// even when completely offline at underground / crowded event venues with 0 internet!

let memoryStorage = {};

async function getStorage() {
  try {
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    return AsyncStorage;
  } catch (_) {
    return {
      async getItem(key) { return memoryStorage[key] || null; },
      async setItem(key, val) { memoryStorage[key] = val; },
      async removeItem(key) { delete memoryStorage[key]; },
    };
  }
}

const TICKETS_KEY = '2dawn_offline_wallet_tickets_v1';

export const WalletStorage = {
  async getTickets() {
    try {
      const storage = await getStorage();
      const raw = await storage.getItem(TICKETS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('WalletStorage getTickets error:', e);
      return [];
    }
  },

  async saveTicket(ticket) {
    try {
      if (!ticket || !ticket.paystack_reference) return false;
      const storage = await getStorage();
      const existing = await WalletStorage.getTickets();
      const filtered = existing.filter(t => t.paystack_reference !== ticket.paystack_reference);
      filtered.unshift({
        ...ticket,
        saved_at: new Date().toISOString(),
      });
      await storage.setItem(TICKETS_KEY, JSON.stringify(filtered));
      return true;
    } catch (e) {
      console.error('WalletStorage saveTicket error:', e);
      return false;
    }
  },

  async removeTicket(reference) {
    try {
      const storage = await getStorage();
      const existing = await WalletStorage.getTickets();
      const filtered = existing.filter(t => t.paystack_reference !== reference);
      await storage.setItem(TICKETS_KEY, JSON.stringify(filtered));
      return true;
    } catch (e) {
      console.error('WalletStorage removeTicket error:', e);
      return false;
    }
  },
};
