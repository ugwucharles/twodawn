import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, LockKeyhole, Package, ShoppingBag, Truck, MapPin, Sparkles } from 'lucide-react'
import api from '../services/api'
import Header from '../components/Header'
import Footer from '../components/Footer'
import SteppedContourBackground from '../components/SteppedContourBackground'
import OrganizerSocialPills from '../components/OrganizerSocialPills'

const inputClass = 'w-full rounded-xl border border-zinc-700 bg-black/60 px-4 py-3 text-base text-white placeholder-zinc-500 outline-none transition focus:border-[#7c3aed] focus:ring-1 focus:ring-[#7c3aed]'

export default function ProductDetail() {
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const queryMethod = searchParams.get('method') || searchParams.get('fulfilment_method') || ''

  const [product, setProduct] = useState(null)
  const [form, setForm] = useState({
    buyer_name: '',
    buyer_email: '',
    buyer_phone: '',
    delivery_address: '',
    delivery_city: '',
    delivery_state: '',
    fulfilment_method: '',
    quantity: 1,
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    api.get(`/api/v1/products/${slug}`)
      .then(({ data }) => {
        const prod = data.product
        setProduct(prod)

        // Set fulfillment method based on query param or product default
        if (prod.delivery_type === 'shipping_or_pickup') {
          if (queryMethod === 'shipping' || queryMethod === 'pickup') {
            setForm((prev) => ({ ...prev, fulfilment_method: queryMethod }))
          }
        } else {
          setForm((prev) => ({ ...prev, fulfilment_method: prod.delivery_type }))
        }
      })
      .catch(() => setError('Product not found'))
  }, [slug, queryMethod])

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    const effectiveMethod = form.fulfilment_method || (product?.delivery_type === 'shipping_or_pickup' ? '' : product?.delivery_type)
    if (product?.delivery_type === 'shipping_or_pickup' && !effectiveMethod) {
      setError('Please select whether you want Courier Delivery or In-Person Pickup.')
      setSubmitting(false)
      return
    }

    try {
      const payload = { ...form, fulfilment_method: effectiveMethod }
      const { data } = await api.post(`/api/v1/products/${slug}/orders`, payload)
      window.location.assign(data.authorization_url)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not begin checkout')
      setSubmitting(false)
    }
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center font-mono-ra text-xs uppercase tracking-widest">
        {error || 'Loading product...'}
      </div>
    )
  }

  const isBoth = product.delivery_type === 'shipping_or_pickup'
  const effectiveFulfilment = form.fulfilment_method || (isBoth ? '' : product.delivery_type)
  const isShipping = effectiveFulfilment === 'shipping'

  return (
    <div className="min-h-screen bg-black text-white" style={{ fontFamily: 'Montserrat, sans-serif' }}>
      <div className="relative overflow-hidden bg-[#f8f9fc] text-gray-900">
        <SteppedContourBackground />
        <div className="absolute inset-0 bg-gradient-to-b from-black/[0.03] to-black/[0.12] pointer-events-none" />
        <Header />
        <main className="relative z-10 max-w-6xl md:max-w-7xl mx-auto px-4 md:px-6 lg:px-10 pt-32 sm:pt-40 pb-16">
          <Link
            to="/shop"
            className="font-mono-ra inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#7c3aed] hover:text-[#6d28d9]"
          >
            <ArrowLeft className="w-4 h-4" />Back to marketplace
          </Link>

          <div className="mt-7 grid gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="aspect-square overflow-hidden rounded-3xl border border-gray-200 bg-zinc-900 shadow-2xl">
              {product.image_url ? (
                <img src={product.image_url} alt={product.title} className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full bg-[radial-gradient(circle_at_25%_25%,rgba(124,58,237,.5),transparent_35%),linear-gradient(135deg,#18181b,#09090b)]" />
              )}
            </div>

            <div className="flex flex-col justify-center">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <p className="font-mono-ra text-[11px] font-bold uppercase tracking-widest text-[#7c3aed]">
                  // {product.product_type} · BY {product.seller_name || product.seller_username || '2DAWN CREATOR'}
                </p>
                <span className="inline-flex items-center gap-1 rounded-full border border-purple-300 bg-purple-50 px-2.5 py-0.5 text-xs font-bold text-purple-800">
                  {isBoth && '🚚 Delivery & 📍 Pickup'}
                  {product.delivery_type === 'shipping' && '🚚 Courier Delivery'}
                  {product.delivery_type === 'pickup' && '📍 In-Person Pickup'}
                  {product.delivery_type === 'digital' && '⚡ Digital Download'}
                </span>
              </div>

              <h1 className="font-ra text-5xl sm:text-6xl font-bold uppercase leading-[.92] tracking-tight text-gray-950">
                {product.title}
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-gray-700">
                {product.description || 'An exclusive release from a verified 2DAWN creator.'}
              </p>
              <p className="font-mono-ra mt-7 text-3xl font-bold text-gray-950">
                ₦{(product.price / 100).toLocaleString()}
              </p>
              <OrganizerSocialPills
                socials={product.seller_socials}
                instagram={product.seller_instagram}
                whatsapp={product.seller_whatsapp}
                twitter={product.seller_twitter}
                className="mt-5"
              />
            </div>
          </div>
        </main>
      </div>

      <section className="bg-black py-14 sm:py-20">
        <div className="max-w-6xl md:max-w-7xl mx-auto px-4 md:px-6 lg:px-10 grid gap-10 lg:grid-cols-[1fr_1.25fr]">
          <div>
            <p className="font-mono-ra text-[11px] font-bold uppercase tracking-widest text-[#a855f7]">
              // SECURE CHECKOUT
            </p>
            <h2 className="font-ra mt-3 text-4xl font-bold uppercase leading-none">
              Claim your drop.
            </h2>
            <div className="mt-7 space-y-4 text-sm text-zinc-400">
              <p className="flex gap-3">
                <LockKeyhole className="w-5 h-5 shrink-0 text-purple-400" />
                Secure payment powered by Flutterwave.
              </p>
              <p className="flex gap-3">
                <Package className="w-5 h-5 shrink-0 text-purple-400" />
                {isShipping
                  ? 'Courier delivery details are collected securely below.'
                  : effectiveFulfilment === 'pickup'
                  ? 'In-person pickup instructions are shared immediately upon payment confirmation.'
                  : product.delivery_type === 'digital'
                  ? 'Instant digital delivery after confirmed payment.'
                  : 'Collection or delivery details are managed after confirmed payment.'}
              </p>
            </div>
          </div>

          <form onSubmit={submit} className="rounded-3xl border border-zinc-800 bg-[#111] p-5 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-800">
              <ShoppingBag className="w-4 h-4 text-purple-400" />
              <span className="font-mono-ra text-[11px] font-bold tracking-widest">PURCHASE DETAILS</span>
            </div>

            <input
              required
              placeholder="Full name"
              value={form.buyer_name}
              onChange={update('buyer_name')}
              className={inputClass}
            />
            <input
              required
              type="email"
              placeholder="Email address"
              value={form.buyer_email}
              onChange={update('buyer_email')}
              className={inputClass}
            />
            <input
              placeholder="Phone number"
              value={form.buyer_phone}
              onChange={update('buyer_phone')}
              className={inputClass}
            />

            {/* If product offers both, buyer chooses which they want */}
            {isBoth && (
              <div className="pt-2">
                <label className="block font-mono-ra text-[10px] font-bold tracking-widest text-zinc-400 mb-2">
                  HOW WOULD YOU LIKE TO RECEIVE THIS? *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, fulfilment_method: 'shipping' }))}
                    className={`flex flex-col items-center justify-center p-3.5 rounded-2xl border text-center transition-all ${
                      form.fulfilment_method === 'shipping'
                        ? 'border-[#7c3aed] bg-purple-950/60 text-white ring-1 ring-[#7c3aed]'
                        : 'border-zinc-800 bg-black/60 text-zinc-400 hover:border-zinc-700'
                    }`}
                  >
                    <Truck className={`w-5 h-5 mb-1.5 ${form.fulfilment_method === 'shipping' ? 'text-sky-400' : 'text-zinc-500'}`} />
                    <span className="font-bold text-sm text-white">Courier Delivery</span>
                    <span className="text-[10px] text-zinc-400 mt-0.5">Shipped to your address</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, fulfilment_method: 'pickup' }))}
                    className={`flex flex-col items-center justify-center p-3.5 rounded-2xl border text-center transition-all ${
                      form.fulfilment_method === 'pickup'
                        ? 'border-[#7c3aed] bg-purple-950/60 text-white ring-1 ring-[#7c3aed]'
                        : 'border-zinc-800 bg-black/60 text-zinc-400 hover:border-zinc-700'
                    }`}
                  >
                    <MapPin className={`w-5 h-5 mb-1.5 ${form.fulfilment_method === 'pickup' ? 'text-amber-400' : 'text-zinc-500'}`} />
                    <span className="font-bold text-sm text-white">In-Person Pickup</span>
                    <span className="text-[10px] text-zinc-400 mt-0.5">Collect from creator</span>
                  </button>
                </div>
                {!form.fulfilment_method && (
                  <p className="text-xs text-amber-400 font-medium mt-1.5">
                    Please select delivery or pickup above.
                  </p>
                )}
              </div>
            )}

            {/* Address fields for delivery */}
            {isShipping && (
              <div className="space-y-3 pt-1">
                <p className="font-mono-ra text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  SHIPPING ADDRESS
                </p>
                <input
                  required
                  placeholder="Street address / apartment"
                  value={form.delivery_address}
                  onChange={update('delivery_address')}
                  className={inputClass}
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    placeholder="City"
                    value={form.delivery_city}
                    onChange={update('delivery_city')}
                    className={inputClass}
                  />
                  <input
                    placeholder="State"
                    value={form.delivery_state}
                    onChange={update('delivery_state')}
                    className={inputClass}
                  />
                </div>
              </div>
            )}

            <label className="block font-mono-ra text-[10px] font-bold tracking-widest text-zinc-400">
              QUANTITY
              <input
                min="1"
                type="number"
                value={form.quantity}
                onChange={update('quantity')}
                className={`${inputClass} mt-2 w-24`}
              />
            </label>

            {error && <p className="text-sm text-rose-400">{error}</p>}

            <button
              disabled={submitting}
              className="w-full rounded-full bg-[#7c3aed] px-5 py-4 text-sm font-bold uppercase tracking-wider transition hover:bg-[#6d28d9] disabled:opacity-50"
            >
              {submitting ? 'Opening checkout...' : 'Pay securely with Flutterwave'}
            </button>
          </form>
        </div>
      </section>

      <Footer />
    </div>
  )
}

