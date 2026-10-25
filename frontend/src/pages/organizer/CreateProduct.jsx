import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ImagePlus, X, MapPin, Truck } from 'lucide-react'
import api from '../../services/api'

export default function CreateProduct() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [form, setForm] = useState({
    title: '',
    description: '',
    price: '',
    stock_quantity: '',
    product_type: 'book',
    delivery_type: 'shipping',
    pickup_instructions: '',
    delivery_instructions: '',
    is_published: true,
  })
  const [image, setImage] = useState(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!id) return
    api.get(`/organizer/products/${id}`).then(({ data }) => {
      const product = data.product
      setForm({
        title: product.title || '',
        description: product.description || '',
        price: String((product.price || 0) / 100),
        stock_quantity: product.stock_quantity ?? '',
        product_type: product.product_type || 'book',
        delivery_type: product.delivery_type || 'shipping',
        pickup_instructions: product.pickup_instructions || '',
        delivery_instructions: product.delivery_instructions || '',
        is_published: Boolean(product.is_published),
      })
      setPreview(product.image_url || '')
    }).catch(() => setError('Product not found'))
  }, [id])

  const change = (event) => setForm((current) => ({
    ...current,
    [event.target.name]: event.target.type === 'checkbox' ? event.target.checked : event.target.value,
  }))

  const selectImage = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setImage(file)
    setPreview(URL.createObjectURL(file))
    setError('')
  }

  const clearImage = () => {
    setImage(null)
    setPreview('')
  }

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const data = new FormData()
      Object.entries(form).forEach(([key, value]) => data.append(key, String(value ?? '')))
      if (image) data.append('image', image)
      await api[id ? 'patch' : 'post'](id ? `/organizer/products/${id}` : '/organizer/products', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      navigate('/organizer/products')
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save product')
      setSaving(false)
    }
  }

  const showPickup = form.delivery_type === 'pickup' || form.delivery_type === 'shipping_or_pickup'
  const showDelivery = form.delivery_type === 'shipping' || form.delivery_type === 'shipping_or_pickup'

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-black text-gray-900">{id ? 'Edit product' : 'Add product'}</h1>
      <p className="mt-1 text-gray-500">Create a book, merch item, artwork, or digital release.</p>
      {error && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <form onSubmit={submit} className="mt-7 space-y-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div>
          <p className="text-sm font-bold text-gray-900">Product image <span className="font-normal text-gray-500">(optional)</span></p>
          <label className="mt-2 flex aspect-[16/9] cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 hover:border-[#8b5cf6] hover:bg-purple-50 transition">
            {preview ? (
              <img src={preview} alt="Product preview" className="h-full w-full object-cover" />
            ) : (
              <span className="flex flex-col items-center gap-2 text-sm font-semibold text-gray-500">
                <ImagePlus className="h-7 w-7 text-[#8b5cf6]" />
                Click to choose an image
              </span>
            )}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectImage} className="hidden" />
          </label>
          {image && (
            <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
              <span className="truncate">{image.name}</span>
              <button type="button" onClick={clearImage} className="inline-flex items-center gap-1 font-bold text-red-600">
                <X className="h-3.5 w-3.5" />Remove
              </button>
            </div>
          )}
          <p className="mt-2 text-xs text-gray-400">JPG, PNG, or WebP, up to 8 MB.</p>
        </div>

        <label className="block text-sm font-bold text-gray-900">
          Product name
          <input required name="title" value={form.title} onChange={change} className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3" />
        </label>

        <label className="block text-sm font-bold text-gray-900">
          Description
          <textarea name="description" value={form.description} onChange={change} className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3" rows="4" />
        </label>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block text-sm font-bold text-gray-900">
            Price (₦)
            <input required min="0" type="number" name="price" value={form.price} onChange={change} className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3" />
          </label>
          <label className="block text-sm font-bold text-gray-900">
            Stock (blank = unlimited)
            <input min="0" type="number" name="stock_quantity" value={form.stock_quantity} onChange={change} className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3" />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block text-sm font-bold text-gray-900">
            Product type
            <select name="product_type" value={form.product_type} onChange={change} className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3">
              {['book', 'merch', 'art', 'audio', 'digital'].map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-bold text-gray-900">
            Fulfilment
            <select name="delivery_type" value={form.delivery_type} onChange={change} className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3">
              <option value="shipping">Courier delivery</option>
              <option value="pickup">Pickup</option>
              <option value="shipping_or_pickup">Delivery or pickup — buyer chooses</option>
              <option value="digital">Digital delivery</option>
            </select>
          </label>
        </div>

        {/* Pickup Instructions Field */}
        {showPickup && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
              <MapPin className="w-4 h-4 text-amber-600" />
              <span>Pickup Instructions &amp; Address</span>
            </div>
            <p className="text-xs text-amber-800/80">
              Provide the pickup location, available collection days/hours, and contact instructions.
            </p>
            <textarea
              name="pickup_instructions"
              value={form.pickup_instructions}
              onChange={change}
              rows="3"
              placeholder="e.g. Collect at Studio 4B, 12 Victoria Island, Lagos. Mon-Fri 10am-5pm. Call +2348012345678 upon arrival."
              className="w-full rounded-xl border border-amber-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-[#7c3aed] focus:ring-1 focus:ring-[#7c3aed]"
            />
          </div>
        )}

        {/* Delivery Instructions Field */}
        {showDelivery && (
          <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4 space-y-2">
            <div className="flex items-center gap-2 text-sky-900 font-bold text-sm">
              <Truck className="w-4 h-4 text-sky-600" />
              <span>Delivery Instructions &amp; Timelines</span>
            </div>
            <p className="text-xs text-sky-800/80">
              Provide estimated dispatch timelines, courier service used, or areas covered.
            </p>
            <textarea
              name="delivery_instructions"
              value={form.delivery_instructions}
              onChange={change}
              rows="3"
              placeholder="e.g. Orders are dispatched within 24-48 hours via courier. Delivery takes 1-3 business days across Lagos, and 3-5 days nationwide."
              className="w-full rounded-xl border border-sky-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-[#7c3aed] focus:ring-1 focus:ring-[#7c3aed]"
            />
          </div>
        )}

        <label className="flex gap-3 text-sm font-semibold text-gray-900">
          <input type="checkbox" name="is_published" checked={form.is_published} onChange={change} className="rounded text-[#7c3aed]" />
          Publish to the shop now
        </label>

        <button disabled={saving} className="w-full rounded-xl bg-[#7c3aed] py-3.5 font-bold text-white hover:bg-[#6d28d9] transition disabled:opacity-60">
          {saving ? 'Saving product...' : id ? 'Save changes' : 'Save product'}
        </button>
      </form>
    </div>
  )
}
