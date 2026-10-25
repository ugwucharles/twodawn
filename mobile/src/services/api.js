const BASE_URL = 'https://api.twodawn.com.ng';

export const API = {
  // Events
  async getEvents() {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/events`);
      const data = await res.json();
      return data.ok ? data.events : [];
    } catch (e) {
      console.error('Failed to fetch events:', e);
      return [];
    }
  },

  async getTopSellingEvents(limit = 6) {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/events/top-selling?limit=${limit}`);
      const data = await res.json();
      return data.ok ? data.events : [];
    } catch (e) {
      console.error('Failed to fetch top selling events:', e);
      return [];
    }
  },

  async getRecentEvents(limit = 10) {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/events/recent?limit=${limit}`);
      const data = await res.json();
      return data.ok ? data.events : [];
    } catch (e) {
      console.error('Failed to fetch recent events:', e);
      return [];
    }
  },

  async getEventById(id) {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/events/${id}`);
      const data = await res.json();
      return data.ok ? data.event : null;
    } catch (e) {
      console.error('Failed to fetch event:', e);
      return null;
    }
  },

  // Products / Merch Shop
  async getProducts() {
    try {
      const res = await fetch(`${BASE_URL}/api/v1/products`);
      const data = await res.json();
      return data.ok ? data.products : [];
    } catch (e) {
      console.error('Failed to fetch products:', e);
      return [];
    }
  },

  // Tickets / Wallet Search
  async searchTickets(query) {
    try {
      const res = await fetch(`${BASE_URL}/tickets/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      return data.ok ? data.tickets : [];
    } catch (e) {
      console.error('Failed to search tickets:', e);
      return [];
    }
  },

  async getTicketsByRefs(references) {
    try {
      const res = await fetch(`${BASE_URL}/tickets/search-refs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ references }),
      });
      const data = await res.json();
      return data.ok ? data.tickets : [];
    } catch (e) {
      console.error('Failed to get tickets by refs:', e);
      return [];
    }
  },

  // Organizer Gate Scanner Verification
  async verifyTicketAtDoor(code, authToken) {
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

      const res = await fetch(`${BASE_URL}/organizer/scanner/verify`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ code }),
      });
      return await res.json();
    } catch (e) {
      console.error('Gate scanner verify error:', e);
      return { ok: false, valid: false, message: 'Network or scanner connection error' };
    }
  },
};
