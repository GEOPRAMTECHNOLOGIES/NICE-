const express = require('express');
const router = express.Router();
const axios = require('axios');
const Order = require('../models/Order');
const { protect } = require('../middleware/auth');

// Get M-Pesa access token
async function getMpesaToken() {
  const auth = Buffer.from(
    `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
  ).toString('base64');

  const response = await axios.get(
    'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
    { headers: { Authorization: `Basic ${auth}` } }
  );
  return response.data.access_token;
}

// STK Push
router.post('/stk-push', protect, async (req, res) => {
  try {
    const { phone, amount, orderId } = req.body;
    const token = await getMpesaToken();

    const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
    const password = Buffer.from(
      `${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`
    ).toString('base64');

    // Format phone: 254XXXXXXXXX
    const formattedPhone = phone.replace(/^0/, '254').replace(/^\+254/, '254');

    const response = await axios.post(
      'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
      {
        BusinessShortCode: process.env.MPESA_SHORTCODE,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerBuyGoodsOnline',
        Amount: Math.ceil(amount),
        PartyA: formattedPhone,
        PartyB: process.env.MPESA_TILL_NUMBER,
        PhoneNumber: formattedPhone,
        CallBackURL: process.env.MPESA_CALLBACK_URL,
        AccountReference: `GEOPRAM-${orderId}`,
        TransactionDesc: 'Service Payment'
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    // Update order with checkout request ID
    if (orderId) {
      await Order.findByIdAndUpdate(orderId, {
        mpesaCheckoutRequestId: response.data.CheckoutRequestID,
        status: 'processing'
      });
    }

    res.json({
      success: true,
      CheckoutRequestID: response.data.CheckoutRequestID,
      message: 'STK Push sent. Check your phone.'
    });
  } catch (err) {
    console.error('STK Push error:', err.response?.data || err.message);
    res.status(500).json({
      success: false,
      message: err.response?.data?.errorMessage || 'Payment initiation failed'
    });
  }
});

// M-Pesa Callback
router.post('/callback', async (req, res) => {
  try {
    const { Body } = req.body;
    const callback = Body?.stkCallback;

    if (callback?.ResultCode === 0) {
      const items = callback.CallbackMetadata?.Item || [];
      const receipt = items.find(i => i.Name === 'MpesaReceiptNumber')?.Value;
      const checkoutId = callback.CheckoutRequestID;

      await Order.findOneAndUpdate(
        { mpesaCheckoutRequestId: checkoutId },
        {
          status: 'completed',
          mpesaReceiptNumber: receipt,
          completedAt: new Date()
        }
      );
    } else {
      const checkoutId = callback?.CheckoutRequestID;
      if (checkoutId) {
        await Order.findOneAndUpdate(
          { mpesaCheckoutRequestId: checkoutId },
          { status: 'failed' }
        );
      }
    }
    res.json({ ResultCode: 0, ResultDesc: 'Success' });
  } catch (err) {
    res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  }
});

// Check payment status
router.get('/status/:orderId', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json({ status: order.status, receiptNumber: order.mpesaReceiptNumber });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
