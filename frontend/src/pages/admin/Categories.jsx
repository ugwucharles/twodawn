import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { Tag, Plus, Trash2, CheckCircle2, AlertCircle, RefreshCw, X, Package } from 'lucide-react';

export default function AdminCategories() {
  const [activeTab, setActiveTab] = useState('categories'); // 'categories' | 'tags'

  // Categories state
  const [categories, setCategories] = useState([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [catError, setCatError] = useState(null);
  const [catFeedback, setCatFeedback] = useState(null);

  // Add Category Modal
  const [addCatModalOpen, setAddCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  // Tags state
  const [tags, setTags] = useState([]);
  const [loadingTags, setLoadingTags] = useState(false);
  const [tagError, setTagError] = useState(null);
  const [tagFeedback, setTagFeedback] = useState(null);

  // Add Tag Modal
  const [addTagModalOpen, setAddTagModalOpen] = useState(false);
  const [tagName, setTagName] = useState('');
  const [tagBadge, setTagBadge] = useState('Standard');
  const [tagBadgeVariant, setTagBadgeVariant] = useState('neutral');
  const [tagPackLabel, setTagPackLabel] = useState('Pack of 100 bands');
  const [tagPriceNgn, setTagPriceNgn] = useState('');
  const [tagImageUrl, setTagImageUrl] = useState('/images/tags/tag-5.jpeg');
  const [tagDescription, setTagDescription] = useState('');
  const [savingTag, setSavingTag] = useState(false);

  const fetchCategories = useCallback(async () => {
    setLoadingCats(true);
    setCatError(null);
    try {
      const res = await api.get('/ucc/categories');
      if (res.data?.ok) {
        setCategories(res.data.categories || []);
      }
    } catch (err) {
      setCatError('Failed to load categories');
    } finally {
      setLoadingCats(false);
    }
  }, []);

  const fetchTags = useCallback(async () => {
    setLoadingTags(true);
    setTagError(null);
    try {
      const res = await api.get('/ucc/tags');
      if (res.data?.ok) {
        setTags(res.data.tags || []);
      }
    } catch (err) {
      setTagError('Failed to load tag products');
    } finally {
      setLoadingTags(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
    fetchTags();
  }, [fetchCategories, fetchTags]);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (trimmed.length < 2) return;

    setSavingCat(true);
    setCatError(null);
    try {
      const res = await api.post('/ucc/categories', { name: trimmed });
      if (res.data?.ok) {
        setCatFeedback(`Category "${trimmed}" created.`);
        setNewCatName('');
        setAddCatModalOpen(false);
        fetchCategories();
      } else {
        setCatError(res.data?.error || 'Failed to create category');
      }
    } catch (err) {
      setCatError(err?.response?.data?.error || err.message || 'Error creating category');
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (catId, catName) => {
    if (!window.confirm(`Are you sure you want to delete category "${catName}"?`)) return;

    try {
      const res = await api.delete(`/ucc/categories/${catId}`);
      if (res.data?.ok) {
        setCatFeedback(`Category "${catName}" deleted.`);
        fetchCategories();
      } else {
        setCatError(res.data?.error || 'Failed to delete category');
      }
    } catch (err) {
      setCatError(err?.response?.data?.error || err.message || 'Error deleting category');
    }
  };

  const handleAddTag = async (e) => {
    e.preventDefault();
    if (!tagName.trim()) return;

    setSavingTag(true);
    setTagError(null);
    try {
      const res = await api.post('/ucc/tags', {
        name: tagName.trim(),
        badge: tagBadge.trim(),
        badge_variant: tagBadgeVariant,
        pack_label: tagPackLabel.trim(),
        price_ngn: parseFloat(tagPriceNgn) || 0,
        image_url: tagImageUrl,
        description: tagDescription.trim(),
      });
      if (res.data?.ok) {
        setTagFeedback(`Tag product "${tagName.trim()}" created.`);
        setTagName('');
        setTagPriceNgn('');
        setTagDescription('');
        setAddTagModalOpen(false);
        fetchTags();
      } else {
        setTagError(res.data?.error || 'Failed to create tag product');
      }
    } catch (err) {
      setTagError(err?.response?.data?.error || err.message || 'Error creating tag');
    } finally {
      setSavingTag(false);
    }
  };

  const handleDeleteTag = async (tagId, name) => {
    if (!window.confirm(`Are you sure you want to delete tag product "${name}"?`)) return;

    try {
      const res = await api.delete(`/ucc/tags/${tagId}`);
      if (res.data?.ok) {
        setTagFeedback(`Tag product "${name}" deleted.`);
        fetchTags();
      } else {
        setTagError(res.data?.error || 'Failed to delete tag product');
      }
    } catch (err) {
      setTagError(err?.response?.data?.error || err.message || 'Error deleting tag');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Event Taxonomy &amp; Wristbands
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            Manage event categories and wristband inventory products
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'categories' ? (
            <button
              type="button"
              onClick={() => setAddCatModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#7c3aed] hover:bg-purple-600 text-white text-xs font-mono font-bold transition shadow-md shadow-purple-900/40"
            >
              <Plus className="w-4 h-4" />
              <span>Add Category</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAddTagModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#7c3aed] hover:bg-purple-600 text-white text-xs font-mono font-bold transition shadow-md shadow-purple-900/40"
            >
              <Plus className="w-4 h-4" />
              <span>Add Tag Product</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('categories')}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition ${
            activeTab === 'categories'
              ? 'bg-[#7c3aed] text-white shadow-md shadow-purple-900/40'
              : 'bg-zinc-900/80 border border-zinc-800 text-zinc-400 hover:text-white'
          }`}
        >
          Categories ({categories.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('tags')}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition ${
            activeTab === 'tags'
              ? 'bg-[#7c3aed] text-white shadow-md shadow-purple-900/40'
              : 'bg-zinc-900/80 border border-zinc-800 text-zinc-400 hover:text-white'
          }`}
        >
          Wristbands &amp; Tags ({tags.length})
        </button>
      </div>

      {/* Alerts */}
      {(catFeedback || tagFeedback) && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-400 text-xs sm:text-sm flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{catFeedback || tagFeedback}</span>
          </div>
          <button 
            onClick={() => { setCatFeedback(null); setTagFeedback(null); }}
            className="text-emerald-400 hover:text-emerald-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {(catError || tagError) && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-400 text-xs sm:text-sm flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{catError || tagError}</span>
          </div>
          <button 
            onClick={() => { setCatError(null); setTagError(null); }}
            className="text-rose-400 hover:text-rose-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="bg-zinc-950/80 border border-zinc-800 rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/50 text-[11px] font-bold uppercase tracking-wider text-zinc-400 font-mono">
                  <th className="py-3.5 px-6">Category Name</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4 text-center">Total Events</th>
                  <th className="py-3.5 px-4 text-center">Published</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {loadingCats ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={5} className="py-4 px-6">
                        <div className="h-6 bg-zinc-900 rounded w-full" />
                      </td>
                    </tr>
                  ))
                ) : categories.length > 0 ? (
                  categories.map((c) => (
                    <tr key={c.id} className="hover:bg-zinc-900/40 transition">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-purple-950/50 border border-purple-800/40 text-purple-400 flex items-center justify-center">
                            <Tag className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-white">{c.name}</p>
                            <p className="text-[11px] font-mono text-zinc-500">slug: {c.slug}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${
                          c.isStandard 
                            ? 'bg-zinc-900 text-zinc-400 border-zinc-800' 
                            : 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                        }`}>
                          {c.isStandard ? 'Standard' : 'Custom'}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-center font-mono text-xs text-white">
                        {c.totalEvents}
                      </td>

                      <td className="py-4 px-4 text-center font-mono text-xs text-emerald-400">
                        {c.publishedEvents}
                      </td>

                      <td className="py-4 px-6 text-right">
                        {!c.isStandard ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(c.id, c.name)}
                            className="p-2 rounded-xl text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition"
                            title="Delete custom category"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <span className="text-[11px] font-mono text-zinc-600">Locked</span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-zinc-500 font-mono text-xs">
                      No categories found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: WRISTBANDS & TAGS */}
      {activeTab === 'tags' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {loadingTags ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-48 bg-zinc-900/60 rounded-3xl animate-pulse" />
              ))
            ) : tags.length > 0 ? (
              tags.map((t) => (
                <div 
                  key={t.id} 
                  className="bg-zinc-950/80 border border-zinc-800 rounded-3xl p-5 shadow-xl flex flex-col justify-between hover:border-purple-500/40 transition group"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-purple-950/50 border border-purple-800/40 text-purple-300">
                        {t.badge || 'Wristbands'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteTag(t.id, t.name)}
                        className="p-1.5 text-zinc-600 hover:text-rose-400 transition rounded-lg hover:bg-rose-500/10"
                        title="Delete product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div>
                      <h3 className="font-bold text-base text-white group-hover:text-purple-300 transition-colors">
                        {t.name}
                      </h3>
                      <p className="text-xs text-zinc-400 mt-1 line-clamp-2">
                        {t.description || 'Premium event security wristbands for attendee admission.'}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-zinc-800/80 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-mono text-zinc-500 uppercase">{t.pack_label || 'Per Pack'}</p>
                      <p className="text-base font-black text-emerald-400 font-mono">
                        ₦{(Number(t.price_ngn) || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-16 text-center text-zinc-500 font-mono text-xs bg-zinc-950/40 border border-zinc-800 rounded-3xl">
                <Package className="w-10 h-10 mx-auto text-zinc-600 mb-2" />
                No wristband products registered yet. Click "Add Tag Product" above.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Category Modal */}
      {addCatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <form onSubmit={handleAddCategory} className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <h3 className="text-base font-bold text-white">Add Event Category</h3>
              <button
                type="button"
                onClick={() => setAddCatModalOpen(false)}
                className="p-1.5 text-zinc-500 hover:text-white rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-mono text-zinc-400 mb-1.5 font-bold">
                Category Name
              </label>
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="e.g. Comedy &amp; Standup"
                className="w-full px-4 py-3 bg-black/60 border border-zinc-800 rounded-xl text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="flex items-center gap-3 pt-3">
              <button
                type="button"
                onClick={() => setAddCatModalOpen(false)}
                className="flex-1 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white text-xs font-mono font-bold transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingCat}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#7c3aed] hover:bg-purple-600 text-white text-xs font-mono font-bold transition shadow-md shadow-purple-900/40 disabled:opacity-50"
              >
                {savingCat ? 'Saving...' : 'Create Category'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Tag Product Modal */}
      {addTagModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <form onSubmit={handleAddTag} className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <h3 className="text-base font-bold text-white">Add Wristband / Tag Product</h3>
              <button
                type="button"
                onClick={() => setAddTagModalOpen(false)}
                className="p-1.5 text-zinc-500 hover:text-white rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-mono text-zinc-400 mb-1.5 font-bold">
                Product Name
              </label>
              <input
                type="text"
                required
                value={tagName}
                onChange={(e) => setTagName(e.target.value)}
                placeholder="e.g. Holographic VIP Wristbands"
                className="w-full px-3.5 py-2.5 bg-black/60 border border-zinc-800 rounded-xl text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-1.5 font-bold">
                  Pack Label
                </label>
                <input
                  type="text"
                  value={tagPackLabel}
                  onChange={(e) => setTagPackLabel(e.target.value)}
                  placeholder="Pack of 100 bands"
                  className="w-full px-3.5 py-2.5 bg-black/60 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-1.5 font-bold">
                  Price (₦)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={tagPriceNgn}
                  onChange={(e) => setTagPriceNgn(e.target.value)}
                  placeholder="15000"
                  className="w-full px-3.5 py-2.5 bg-black/60 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono text-zinc-400 mb-1.5 font-bold">
                Description
              </label>
              <textarea
                rows={3}
                value={tagDescription}
                onChange={(e) => setTagDescription(e.target.value)}
                placeholder="Tamper-evident, waterproof wristbands..."
                className="w-full p-3 bg-black/60 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="flex items-center gap-3 pt-3">
              <button
                type="button"
                onClick={() => setAddTagModalOpen(false)}
                className="flex-1 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white text-xs font-mono font-bold transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingTag}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#7c3aed] hover:bg-purple-600 text-white text-xs font-mono font-bold transition shadow-md shadow-purple-900/40 disabled:opacity-50"
              >
                {savingTag ? 'Saving...' : 'Add Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
