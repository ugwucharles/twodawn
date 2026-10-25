import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, PackageOpen, ShoppingBag, Truck, MapPin, Sparkles } from 'lucide-react'
import api from '../services/api'
import Header from '../components/Header'
import Footer from '../components/Footer'
import SteppedContourBackground from '../components/SteppedContourBackground'

const labelFor = (type) => ({ book: 'BOOKS', merch: 'MERCH', art: 'ORIGINAL ART', audio: 'AUDIO', digital: 'DIGITAL' }[type] || 'CREATOR GOODS')

const deliveryBadge = (type) => {
  switch (type) {
    case 'pickup':
      return { label: 'Pickup Only', icon: MapPin, className: 'border-amber-500/30 bg-amber-950/80 text-amber-300' }
    case 'shipping':
      return { label: 'Delivery Only', icon: Truck, className: 'border-sky-500/30 bg-sky-950/80 text-sky-300' }
    case 'shipping_or_pickup':
      return { label: 'Delivery & Pickup', icon: null, className: 'border-emerald-500/30 bg-emerald-950/80 text-emerald-300' }
    case 'digital':
      return { label: 'Digital Release', icon: Sparkles, className: 'border-purple-500/30 bg-purple-950/80 text-purple-300' }
    default:
      return { label: 'Delivery', icon: Truck, className: 'border-zinc-700 bg-zinc-900 text-zinc-300' }
  }
}

export default function Shop() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/api/v1/products')
      .then(({ data }) => setProducts(data.products || []))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="min-h-screen bg-black text-white" style={{ fontFamily: 'Montserrat, sans-serif' }}>
      <div className="relative overflow-hidden bg-[#f8f9fc] text-gray-900">
        <SteppedContourBackground />
        <div className="absolute inset-0 bg-gradient-to-b from-black/[0.03] via-black/[0.06] to-black/[0.12] pointer-events-none" />
        <Header />
        <section className="relative z-10 max-w-6xl md:max-w-7xl mx-auto px-4 md:px-6 lg:px-10 pt-32 sm:pt-40 pb-16 sm:pb-20">
          <div className="max-w-4xl">
            <div className="font-mono-ra inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#7c3aed] mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7c3aed] animate-pulse" />
              2DAWN Creator Marketplace
            </div>
            <h1 className="font-ra text-5xl sm:text-6xl lg:text-7xl font-bold uppercase tracking-tight leading-[0.93]">
              Books, merch &amp;<br />
              <span className="text-[#7c3aed]">creator goods.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-base sm:text-lg font-semibold leading-relaxed text-gray-700">
              Discover independent books, limited merchandise, original artwork, and digital releases from the 2DAWN community.
            </p>
          </div>
        </section>
      </div>

      <main className="relative bg-black py-14 sm:py-20">
        <div className="max-w-6xl md:max-w-7xl mx-auto px-4 md:px-6 lg:px-10">
          <div className="flex items-end justify-between gap-5 border-b border-zinc-800/80 pb-5 mb-7">
            <div>
              <p className="font-mono-ra text-[11px] font-bold uppercase tracking-widest text-[#a855f7]">
                // CURATED BY 2DAWN SELLERS
              </p>
              <h2 className="font-ra mt-2 text-3xl sm:text-4xl font-bold uppercase tracking-tight">
                Latest drops
              </h2>
            </div>
            <ShoppingBag className="w-6 h-6 text-zinc-500" />
          </div>

          {loading ? (
            <div className="py-20 text-center font-mono-ra text-xs uppercase tracking-widest text-zinc-500">
              Loading marketplace...
            </div>
          ) : products.length === 0 ? (
            <div className="border border-dashed border-zinc-700 bg-zinc-950 rounded-2xl py-20 px-6 text-center">
              <PackageOpen className="mx-auto w-9 h-9 text-[#a855f7]" />
              <h3 className="font-ra mt-5 text-2xl font-bold uppercase">The first drop is loading.</h3>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-zinc-400">
                Independent creators are setting up their storefronts. Check back soon for books, art, merchandise, and more.
              </p>
              <Link to="/organizer/login" className="mt-7 inline-flex rounded-full bg-[#7c3aed] px-6 py-3 text-sm font-bold hover:bg-[#6d28d9]">
                Sell on 2DAWN
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {products.map((product) => {
                const badge = deliveryBadge(product.delivery_type)
                const BadgeIcon = badge.icon
                const isBoth = product.delivery_type === 'shipping_or_pickup'

                return (
                  <div
                    key={product.id}
                    className="group overflow-hidden rounded-2xl border border-zinc-800 bg-[#111] transition-all hover:-translate-y-1 hover:border-[#7c3aed]/70 flex flex-col justify-between"
                  >
                    <Link to={`/shop/${product.slug}`} className="block">
                      <div className="relative aspect-square bg-zinc-900 overflow-hidden">
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.title}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="h-full w-full bg-[radial-gradient(circle_at_25%_25%,rgba(124,58,237,.4),transparent_35%),linear-gradient(135deg,#18181b,#09090b)]" />
                        )}

                        {/* Product Type Tag */}
                        <span className="absolute left-3 top-3 rounded-full border border-purple-400/30 bg-black/75 px-3 py-1 font-mono-ra text-[10px] font-bold tracking-widest text-purple-300 backdrop-blur">
                          {labelFor(product.product_type)}
                        </span>

                        {/* Fulfillment Status Tag */}
                        <span className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono-ra text-[10px] font-bold tracking-wider backdrop-blur ${badge.className}`}>
                          {BadgeIcon && <BadgeIcon className="w-3 h-3" />}
                          {isBoth ? (
                            <span>🚚 Delivery &amp; 📍 Pickup</span>
                          ) : (
                            <span>{badge.label}</span>
                          )}
                        </span>
                      </div>

                      <div className="p-5 pb-3">
                        <p className="font-mono-ra text-[10px] uppercase tracking-widest text-zinc-500">
                          BY {product.seller_name || product.seller_username || '2DAWN CREATOR'}
                        </p>
                        <div className="mt-2 flex items-start justify-between gap-3">
                          <h3 className="font-ra text-xl font-bold uppercase leading-none group-hover:text-purple-300 transition-colors">
                            {product.title}
                          </h3>
                          <ArrowUpRight className="w-5 h-5 shrink-0 text-zinc-500 group-hover:text-purple-300" />
                        </div>
                        <p className="mt-4 font-mono-ra text-lg font-bold text-white">
                          ₦{(product.price / 100).toLocaleString()}
                        </p>
                      </div>
                    </Link>

                    {/* Fulfillment Choice / Status Footer */}
                    <div className="px-5 pb-5 pt-0">
                      {isBoth ? (
                        <div className="pt-3 border-t border-zinc-800/80">
                          <div className="flex items-center justify-between text-[10px] font-mono-ra text-zinc-400 mb-2">
                            <span>FULFILLMENT</span>
                            <span className="text-[#a855f7] font-bold">CHOOSE YOUR PREFERENCE:</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <Link
                              to={`/shop/${product.slug}?method=shipping`}
                              className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700/80 bg-zinc-900/90 py-2 px-2.5 text-xs font-bold text-white hover:border-[#7c3aed] hover:bg-[#7c3aed]/20 transition-all text-center group/btn"
                              title="Order for courier delivery"
                            >
                              <Truck className="w-3.5 h-3.5 text-sky-400 group-hover/btn:scale-110 transition-transform" />
                              <span>Delivery</span>
                            </Link>
                            <Link
                              to={`/shop/${product.slug}?method=pickup`}
                              className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700/80 bg-zinc-900/90 py-2 px-2.5 text-xs font-bold text-white hover:border-[#7c3aed] hover:bg-[#7c3aed]/20 transition-all text-center group/btn"
                              title="Order for in-person pickup"
                            >
                              <MapPin className="w-3.5 h-3.5 text-amber-400 group-hover/btn:scale-110 transition-transform" />
                              <span>Pickup</span>
                            </Link>
                          </div>
                        </div>
                      ) : (
                        <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-400">
                          <span className="flex items-center gap-1.5">
                            {product.delivery_type === 'pickup' && (
                              <>
                                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                <span className="font-medium text-amber-200/90">In-person pickup only</span>
                              </>
                            )}
                            {product.delivery_type === 'shipping' && (
                              <>
                                <Truck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                                <span className="font-medium text-sky-200/90">Courier delivery only</span>
                              </>
                            )}
                            {product.delivery_type === 'digital' && (
                              <>
                                <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                                <span className="font-medium text-purple-200/90">Instant digital access</span>
                              </>
                            )}
                          </span>
                          <Link
                            to={`/shop/${product.slug}`}
                            className="font-mono-ra text-[11px] font-bold text-[#a855f7] hover:text-[#c084fc] transition-colors"
                          >
                            CLAIM DROP →
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}

