import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../services/api'

export default function Products() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => { api.get('/organizer/products').then(({ data }) => setProducts(data.products || [])).finally(() => setLoading(false)) }, [])
  const deleteProduct = async (product) => {
    if (!window.confirm(`Delete “${product.title}”? This cannot be undone.`)) return
    try { await api.delete(`/organizer/products/${product.id}`); setProducts((current) => current.filter((item) => item.id !== product.id)) } catch (error) { window.alert(error.response?.data?.message || 'Unable to delete product.') }
  }
  return <div className="max-w-6xl mx-auto">
    <div className="flex items-center justify-between gap-4 mb-8"><div><h1 className="text-3xl font-black text-gray-900">Products</h1><p className="text-gray-500 mt-1">Books, merchandise, art, and digital releases.</p></div><Link to="/organizer/products/create" className="rounded-xl bg-[#7c3aed] px-5 py-3 text-sm font-bold text-white hover:bg-[#6d28d9]">Add product</Link></div>
    {loading ? <p className="text-gray-500">Loading products…</p> : products.length === 0 ? <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center"><h2 className="font-bold text-gray-900">Your shop is ready.</h2><p className="mt-2 text-sm text-gray-500">Add your first product to start selling.</p></div> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{products.map(product => <article key={product.id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-widest text-purple-600">{product.product_type}</p><h2 className="mt-2 font-bold text-gray-900">{product.title}</h2><p className="mt-2 text-xl font-black text-gray-900">₦{(product.price / 100).toLocaleString()}</p><p className="mt-3 text-xs text-gray-500">{product.is_published ? 'Published' : 'Draft'} · {{ shipping: 'Courier delivery', pickup: 'Pickup', shipping_or_pickup: 'Delivery or pickup', digital: 'Digital delivery' }[product.delivery_type]}</p><div className="mt-4 flex flex-wrap gap-2"><Link to={`/organizer/products/${product.id}/edit`} className="inline-flex rounded-lg bg-gray-100 px-3 py-2 text-xs font-bold text-gray-700 hover:bg-purple-100 hover:text-purple-700">Edit</Link>{product.is_published && <Link to={`/shop/${product.slug}`} target="_blank" rel="noreferrer" className="inline-flex rounded-lg bg-purple-50 px-3 py-2 text-xs font-bold text-purple-700 hover:bg-purple-100">View product</Link>}<button type="button" onClick={() => deleteProduct(product)} className="inline-flex rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-100">Delete</button></div></article>)}</div>}
  </div>
}
