const express = require('express');
const crypto = require('crypto');
const { listPublishedProducts, findProduct, createProductOrder } = require('../models/productModel.cjs');
function createProductsRouter() {
  const router = express.Router();
  router.get('/', async (_req,res) => { try { res.json({ ok:true, products: await listPublishedProducts() }); } catch (e) { res.status(500).json({ok:false,message:e.message}); } });
  router.get('/:slug', async (req,res) => { try { const product=await findProduct(req.params.slug); if(!product) return res.status(404).json({ok:false,message:'Product not found'}); res.json({ok:true,product}); } catch(e) { res.status(500).json({ok:false,message:e.message}); } });
  router.post('/:slug/orders', async (req, res) => {
    try {
      const product = await findProduct(req.params.slug);
      const body = req.body || {};
      const quantity = Math.max(1, Number.parseInt(body.quantity, 10) || 1);
      const fulfilmentMethod = body.fulfilment_method || (product.delivery_type === 'shipping_or_pickup' ? '' : product.delivery_type);
      if (!product) return res.status(404).json({ ok:false, message:'Product not found' });
      if (product.stock_quantity !== null && quantity > product.stock_quantity) return res.status(400).json({ ok:false, message:'Not enough stock available' });
      if (!['shipping', 'pickup', 'digital'].includes(fulfilmentMethod) || (product.delivery_type !== 'shipping_or_pickup' && fulfilmentMethod !== product.delivery_type)) return res.status(400).json({ ok:false, message:'Choose a valid fulfilment method.' });
      if (!body.buyer_name || !body.buyer_email || (fulfilmentMethod === 'shipping' && !body.delivery_address)) return res.status(400).json({ ok:false, message:'Please provide your name, email, and delivery address.' });
      const deliveryFee = fulfilmentMethod === 'shipping' ? Math.max(0, Math.round(Number(body.delivery_fee || 0) * 100)) : 0;
      const reference = `PR_${crypto.randomBytes(8).toString('hex')}`;
      const order = await createProductOrder({ product, buyer: { name:body.buyer_name, email:body.buyer_email, phone:body.buyer_phone, address:body.delivery_address, city:body.delivery_city, state:body.delivery_state }, quantity, deliveryFee, fulfilmentMethod, reference });
      const response = await fetch('https://api.paystack.co/transaction/initialize', { method:'POST', headers:{ Authorization:`Bearer ${process.env.PAYSTACK_SECRET_KEY || ''}`, 'Content-Type':'application/json' }, body:JSON.stringify({ email:order.buyer_email, amount:order.amount, reference, currency:'NGN', callback_url:`${String(process.env.API_BASE_URL || 'https://api.twodawn.com.ng').replace(/\/$/, '')}/paystack/callback` }) });
      const payment = await response.json();
      if (!response.ok || !payment.status) return res.status(502).json({ ok:false, message:payment.message || 'Unable to start payment' });
      return res.json({ ok:true, reference, authorization_url:payment.data.authorization_url });
    } catch (e) { return res.status(500).json({ok:false,message:e.message}); }
  });
  return router;
}
module.exports = { createProductsRouter };
