// routes/bookings.js
const express = require('express');
const db      = require('../config/database');
const { authRequired } = require('../middleware/auth');
const router  = express.Router();

function generateRef() {
  return 'NTH-' + Math.random().toString(36).substring(2, 8).toUpperCase();
}
function calcNights(ci, co) {
  return Math.max(1, Math.round((new Date(co) - new Date(ci)) / 86400000));
}

// POST /api/bookings
router.post('/', authRequired, async (req, res) => {
  try {
    const { roomId, checkin, checkout, guests, specialRequests, payment } = req.body;
    if (!roomId || !checkin || !checkout || !payment)
      return res.status(400).json({ error: 'roomId, checkin, checkout and payment are required.' });

    const room = await db.rooms.findOne({ id: roomId });
    if (!room) return res.status(404).json({ error: 'Room not found.' });

    const ci = new Date(checkin), co = new Date(checkout);
    if (ci >= co) return res.status(400).json({ error: 'Check-out must be after check-in.' });
    if (ci < new Date(new Date().toDateString()))
      return res.status(400).json({ error: 'Check-in cannot be in the past.' });

    const conflict = await db.bookings.findOne({
      roomId,
      status: { $in: ['confirmed', 'pending'] },
      checkin:  { $lt: checkout },
      checkout: { $gt: checkin },
    });
    if (conflict) return res.status(409).json({ error: 'Room already booked for those dates.' });

    // Validate by method
    const { method, cardNumber, cardName, expiry, cvv, upiId, bank } = payment;

    if (method === 'card') {
      const clean = (cardNumber || '').replace(/\s/g, '');
      if (!clean || clean.length < 16) return res.status(400).json({ error: 'Invalid card number.' });
      if (!cardName)  return res.status(400).json({ error: 'Card name required.' });
      if (!expiry)    return res.status(400).json({ error: 'Expiry date required.' });
      if (!cvv || cvv.length < 3) return res.status(400).json({ error: 'Invalid CVV.' });
    }
    if (method === 'upi') {
      if (!upiId || !upiId.includes('@')) return res.status(400).json({ error: 'Invalid UPI ID.' });
    }
    if (method === 'netbanking') {
      if (!bank) return res.status(400).json({ error: 'Please select a bank.' });
    }

    const nights      = calcNights(checkin, checkout);
    const totalAmount = room.price * nights;

    // Save payment record with ALL details
    const paymentRecord = await db.payments.insert({
      userId:        req.user.id,
      guestName:     `${req.user.firstName} ${req.user.lastName}`,
      guestEmail:    req.user.email,
      amount:        totalAmount,
      currency:      'INR',
      method,
      // Card details (only last 4 stored)
      cardLast4:     method === 'card' ? (cardNumber || '').replace(/\s/g,'').slice(-4) : null,
      cardName:      method === 'card' ? cardName : null,
      cardExpiry:    method === 'card' ? expiry   : null,
      // UPI details
      upiId:         method === 'upi'        ? upiId : null,
      // Net Banking details
      bank:          method === 'netbanking' ? bank   : null,
      status:        'captured',
      gateway:       'northin-simulated',
      transactionId: 'TXN' + Date.now() + Math.floor(Math.random() * 9999),
      createdAt:     new Date().toISOString(),
    });

    const ref     = generateRef();
    const booking = await db.bookings.insert({
      ref,
      userId:          req.user.id,
      guestName:       `${req.user.firstName} ${req.user.lastName}`,
      guestEmail:      req.user.email,
      roomId,
      roomName:        room.name,
      roomPrice:       room.price,
      checkin,
      checkout,
      nights,
      guests:          guests || 1,
      totalAmount,
      specialRequests: specialRequests || '',
      paymentId:       paymentRecord._id,
      paymentMethod:   method,
      status:          'confirmed',
      createdAt:       new Date().toISOString(),
    });

    res.status(201).json({
      message: 'Booking confirmed!',
      ref:     booking.ref,
      booking: {
        id: booking._id, ref: booking.ref,
        room: room.name, checkin, checkout,
        nights, totalAmount, status: booking.status,
      },
      payment: {
        transactionId: paymentRecord.transactionId,
        amount:        totalAmount,
        method,
        status:        paymentRecord.status,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error. Please try again.' });
  }
});

// GET /api/bookings/my
router.get('/my', authRequired, async (req, res) => {
  try {
    const bookings = await db.bookings.find({ userId: req.user.id });
    const result   = [];
    for (const b of bookings) {
      const payment = b.paymentId ? await db.payments.findOne({ _id: b.paymentId }) : null;
      result.push({
        ...b,
        paymentDetails: payment ? {
          transactionId: payment.transactionId,
          method:        payment.method,
          cardLast4:     payment.cardLast4,
          upiId:         payment.upiId,
          bank:          payment.bank,
          status:        payment.status,
          amount:        payment.amount,
        } : null,
      });
    }
    res.json(result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/bookings/:id
router.get('/:id', authRequired, async (req, res) => {
  try {
    const booking = await db.bookings.findOne({ _id: req.params.id, userId: req.user.id });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    res.json(booking);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// DELETE /api/bookings/:id — cancel
router.delete('/:id', authRequired, async (req, res) => {
  try {
    const booking = await db.bookings.findOne({ _id: req.params.id, userId: req.user.id });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.status === 'cancelled') return res.status(400).json({ error: 'Already cancelled.' });
    const hoursUntil = (new Date(booking.checkin) - new Date()) / 3600000;
    if (hoursUntil < 24) return res.status(400).json({ error: 'Cannot cancel within 24 hours of check-in.' });
    await db.bookings.update({ _id: req.params.id }, { $set: { status: 'cancelled', cancelledAt: new Date().toISOString() } });
    res.json({ message: 'Booking cancelled successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
