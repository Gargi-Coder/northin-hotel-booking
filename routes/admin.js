// routes/admin.js — Admin-only API endpoints
const express = require('express');
const db      = require('../config/database');
const { authRequired } = require('../middleware/auth');
const router  = express.Router();

// Middleware: admin only
function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  next();
}

// GET /api/admin/dashboard — summary stats
router.get('/dashboard', authRequired, adminOnly, async (req, res) => {
  try {
    const users    = await db.users.find({ role: { $ne: 'admin' } });
    const bookings = await db.bookings.find({});
    const payments = await db.payments.find({});
    const rooms    = await db.rooms.find({});

    const totalRevenue   = bookings.filter(b => b.status === 'confirmed').reduce((s, b) => s + b.totalAmount, 0);
    const todayStr       = new Date().toISOString().split('T')[0];
    const todayBookings  = bookings.filter(b => b.createdAt?.startsWith(todayStr));
    const todayRevenue   = todayBookings.filter(b => b.status === 'confirmed').reduce((s, b) => s + b.totalAmount, 0);

    // Method breakdown
    const methodBreakdown = {};
    payments.forEach(p => {
      methodBreakdown[p.method] = (methodBreakdown[p.method] || 0) + p.amount;
    });

    res.json({
      stats: {
        totalUsers:      users.length,
        totalBookings:   bookings.length,
        confirmedBookings: bookings.filter(b => b.status === 'confirmed').length,
        cancelledBookings: bookings.filter(b => b.status === 'cancelled').length,
        totalRevenue,
        todayBookings:   todayBookings.length,
        todayRevenue,
        totalRooms:      rooms.length,
      },
      methodBreakdown,
      recentBookings: bookings.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/admin/users — all registered users
router.get('/users', authRequired, adminOnly, async (req, res) => {
  try {
    const users = await db.users.find({ role: { $ne: 'admin' } });
    res.json(users.map(u => ({
      id:        u._id,
      firstName: u.firstName,
      lastName:  u.lastName,
      email:     u.email,
      phone:     u.phone,
      role:      u.role,
      joinedAt:  u.createdAt,
    })));
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/admin/bookings — all bookings with payment details
router.get('/bookings', authRequired, adminOnly, async (req, res) => {
  try {
    const bookings = await db.bookings.find({});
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

// GET /api/admin/payments — all payment transactions
router.get('/payments', authRequired, adminOnly, async (req, res) => {
  try {
    const payments = await db.payments.find({});
    res.json(payments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// PUT /api/admin/bookings/:id/status — update booking status
router.put('/bookings/:id/status', authRequired, adminOnly, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['confirmed','cancelled','completed','pending'].includes(status))
      return res.status(400).json({ error: 'Invalid status.' });
    await db.bookings.update({ _id: req.params.id }, { $set: { status, updatedAt: new Date().toISOString() } });
    res.json({ message: `Booking status updated to ${status}.` });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', authRequired, adminOnly, async (req, res) => {
  try {
    await db.users.remove({ _id: req.params.id });
    res.json({ message: 'User deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
