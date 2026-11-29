import { useState, useEffect, useMemo } from 'react';
import api from '../../services/api';
import { Calendar, Plus, Edit2, Trash2, Globe, EyeOff, Search, MapPin, Users, Ticket, X } from 'lucide-react';
import TablePagination from '../../components/admin/TablePagination';

function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 6;
  
  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  
  // Form states
  const [formData, setFormData] = useState({
    title: '',
    venue: '',
    starts_at: '',
    price: 0,
    capacity: 100,
    is_published: 0,
  });

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const response = await api.get('/ucc/events/list');
      setEvents(response.data.events || []);
      setLoading(false);
    } catch (err) {
      console.error('Failed to load events', err);
      setLoading(false);
    }
  };

  const handleTogglePublish = async (event) => {
    try {
      const res = await api.patch(`/ucc/events/${event.id}/toggle-json`);
      if (res.data.ok) {
        setEvents(events.map(e => e.id === event.id ? { ...e, is_published: e.is_published ? 0 : 1 } : e));
      }
    } catch (err) {
      console.error('Failed to toggle event status', err);
    }
  };

  const handleDeleteEvent = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this event? This will remove all associated ticket tiers.')) return;
    try {
      const res = await api.delete(`/ucc/events/${eventId}`);
      if (res.data.ok) {
        setEvents(events.filter(e => e.id !== eventId));
      }
    } catch (err) {
      console.error('Failed to delete event', err);
    }
  };

  const openCreateModal = () => {
    setEditingEvent(null);
    setFormData({
      title: '',
      venue: '',
      starts_at: '',
      price: 0,
      capacity: 100,
      is_published: 0,
    });
    setModalOpen(true);
  };

  const openEditModal = (event) => {
    setEditingEvent(event);
    setFormData({
      title: event.title || '',
      venue: event.venue || '',
      starts_at: event.starts_at ? new Date(event.starts_at).toISOString().slice(0, 16) : '',
      price: (event.price || 0) / 100,
      capacity: event.capacity || 100,
      is_published: event.is_published ? 1 : 0,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        price: Math.round(Number(formData.price) * 100),
      };

      if (editingEvent) {
        const res = await api.patch(`/ucc/events/${editingEvent.id}`, payload);
        if (res.data.ok) {
          fetchEvents();
          setModalOpen(false);
        }
      } else {
        const res = await api.post('/ucc/events', payload);
        if (res.data.ok) {
          fetchEvents();
          setModalOpen(false);
        }
      }
    } catch (err) {
      console.error('Failed to save event', err);
      alert(err.response?.data?.error || 'Failed to save event');
    }
  };

  const filteredEvents = useMemo(() => {
    return events.filter(e => 
      e.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.venue?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [events, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedEvents = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredEvents.slice(start, start + PAGE_SIZE);
  }, [filteredEvents, safePage]);

  // Reset to page 1 on search change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-80 space-y-4">
        <div className="w-8 h-8 border-3 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
        <p className="font-mono text-xs text-zinc-500 tracking-widest uppercase">Connecting to Stage Inventory...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800/80">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/50 border border-purple-500/30 text-purple-300 text-[10px] font-mono font-bold tracking-widest uppercase mb-2">
            <Calendar className="w-3 h-3 text-purple-400" />
            <span>// STAGE &amp; TICKET CATALOG</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Events Management
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            Publish, edit dates, and control live status of platform events
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-5 py-3 bg-[#7c3aed] hover:bg-[#6d28d9] text-white rounded-2xl font-bold uppercase tracking-wider text-xs transition-all shadow-lg shadow-purple-900/40 flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Event</span>
        </button>
      </div>

      {/* Search Filter Bar */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
        <input
          type="text"
          placeholder="Search events by headline or venue..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-11 pr-4 py-3.5 bg-zinc-950/80 backdrop-blur-xl border border-zinc-800 rounded-2xl text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 font-medium"
        />
      </div>

      {/* Events Card Matrix */}
      <div className="bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-zinc-800/80">
          <h2 className="text-base font-bold text-white font-mono uppercase tracking-wider">
            All Listed Stages ({filteredEvents.length})
          </h2>
        </div>

        <div className="space-y-4">
          {paginatedEvents.length > 0 ? (
            paginatedEvents.map((event, index) => (
              <div 
                key={event.id || index} 
                className="flex flex-col md:flex-row md:items-center justify-between p-5 bg-black/60 border border-zinc-800/90 rounded-2xl gap-4 hover:border-purple-500/40 transition-all group"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-800 to-indigo-700 flex items-center justify-center font-bold text-white text-base shadow-md shadow-purple-950/50 shrink-0">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white group-hover:text-purple-300 transition-colors">
                      {event.title}
                    </h3>
                    <p className="text-xs text-zinc-400 font-mono mt-1 flex items-center gap-2">
                      <span className="text-purple-400">
                        {event.starts_at ? new Date(event.starts_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'TBD'}
                      </span>
                      <span>•</span>
                      <span>📍 {event.venue || 'No venue specified'}</span>
                    </p>
                    <div className="flex items-center gap-3 mt-3">
                      <span className="text-xs font-mono text-zinc-300 bg-zinc-900/80 px-2.5 py-1 rounded-xl border border-zinc-800">
                        Door: <strong className="text-white">₦{((event.price || 0) / 100).toLocaleString()}</strong>
                      </span>
                      <span className="text-xs font-mono text-zinc-300 bg-zinc-900/80 px-2.5 py-1 rounded-xl border border-zinc-800">
                        Capacity: <strong className="text-zinc-300">{event.capacity || 100}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2.5 w-full md:w-auto pt-3 md:pt-0 border-t md:border-t-0 border-zinc-900">
                  <button
                    onClick={() => handleTogglePublish(event)}
                    className={`flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-mono font-bold uppercase tracking-wider transition-all ${
                      event.is_published
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                        : 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
                    }`}
                  >
                    {event.is_published ? <Globe className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{event.is_published ? 'Published' : 'Draft'}</span>
                  </button>
                  
                  <button
                    onClick={() => openEditModal(event)}
                    className="p-2.5 text-zinc-400 hover:text-white hover:bg-zinc-800/80 rounded-xl transition-colors border border-zinc-800"
                    title="Edit stage"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDeleteEvent(event.id)}
                    className="p-2.5 text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors border border-zinc-800 hover:border-rose-500/30"
                    title="Delete stage"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-16">
              <Calendar className="w-12 h-12 mx-auto text-zinc-600 mb-3" />
              <p className="text-zinc-500 font-mono text-xs">No events matching query</p>
            </div>
          )}
        </div>

        {filteredEvents.length > PAGE_SIZE && (
          <div className="mt-6">
            <TablePagination
              page={safePage}
              totalPages={totalPages}
              total={filteredEvents.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
              itemLabel="events"
            />
          </div>
        )}
      </div>

      {/* Create / Edit Event Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl p-8 space-y-6 relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white">
                  {editingEvent ? 'Modify Event Stage' : 'Configure New Event'}
                </h2>
                <p className="text-xs text-zinc-500 font-mono mt-0.5">// STAGE PRODUCTION CONFIG</p>
              </div>
              <button 
                onClick={() => setModalOpen(false)} 
                className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-900 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                  Event Headline / Title
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Neon Horizon Concert"
                  className="w-full px-4 py-3 bg-black/60 border border-zinc-700 rounded-2xl text-sm text-white focus:outline-none focus:border-purple-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                  Venue / Location
                </label>
                <input
                  type="text"
                  required
                  value={formData.venue}
                  onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                  placeholder="e.g. Grand Arena, Victoria Island, Lagos"
                  className="w-full px-4 py-3 bg-black/60 border border-zinc-700 rounded-2xl text-sm text-white focus:outline-none focus:border-purple-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                    Starting Pass (₦)
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    className="w-full px-4 py-3 bg-black/60 border border-zinc-700 rounded-2xl text-sm text-white focus:outline-none focus:border-purple-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                    Hall Capacity
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                    className="w-full px-4 py-3 bg-black/60 border border-zinc-700 rounded-2xl text-sm text-white focus:outline-none focus:border-purple-500 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold font-mono text-zinc-300 uppercase tracking-wider mb-1.5">
                  Doors Open Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={formData.starts_at}
                  onChange={(e) => setFormData({ ...formData, starts_at: e.target.value })}
                  className="w-full px-4 py-3 bg-black/60 border border-zinc-700 rounded-2xl text-sm text-white focus:outline-none focus:border-purple-500 font-medium"
                />
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <input
                  type="checkbox"
                  id="is_published"
                  checked={formData.is_published === 1}
                  onChange={(e) => setFormData({ ...formData, is_published: e.target.checked ? 1 : 0 })}
                  className="w-4 h-4 rounded border-zinc-700 bg-black text-purple-600 focus:ring-purple-500"
                />
                <label htmlFor="is_published" className="text-xs font-bold font-mono uppercase text-zinc-300">
                  Publish to Public Discovery Feed immediately
                </label>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-zinc-800/80">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-3 border border-zinc-800 hover:bg-zinc-900 text-zinc-400 rounded-2xl text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-3 bg-[#7c3aed] hover:bg-[#6d28d9] text-white rounded-2xl text-xs font-bold uppercase tracking-wider transition-all shadow-lg shadow-purple-900/40"
                >
                  Save Stage
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminEvents;
