// routes/rooms.js
const express = require('express');
const db      = require('../config/database');
const router  = express.Router();

// GET /api/rooms — list all (optionally filter)
router.get('/', async (req, res) => {
  try {
    const { guests, maxPrice } = req.query;
    let query = { available: true };
    if (guests)   query.maxGuests = { $gte: parseInt(guests) };
    if (maxPrice) query.price     = { $lte: parseInt(maxPrice) };
    const rooms = await db.rooms.find(query).sort({ price: 1 });
    res.json(rooms);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/rooms/:id
router.get('/:id', async (req, res) => {
  try {
    const room = await db.rooms.findOne({ id: req.params.id });
    if (!room) return res.status(404).json({ error: 'Room not found.' });
    res.json(room);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/rooms/:id/availability — check if room is free for dates
router.get('/:id/availability', async (req, res) => {
  try {
    const { checkin, checkout } = req.query;
    if (!checkin || !checkout)
      return res.status(400).json({ error: 'Provide checkin and checkout dates.' });

    const overlapping = await db.bookings.find({
      roomId: req.params.id,
      status: { $in: ['confirmed', 'pending'] },
      $or: [
        { checkin:  { $lt: checkout }, checkout: { $gt: checkin } },
      ],
    });

    res.json({ available: overlapping.length === 0, conflicts: overlapping.length });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
