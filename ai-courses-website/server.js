require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const paymentRoutes = require('./routes/payment');
const emailRoutes = require('./routes/email');
const courseRoutes = require('./routes/courses');

const app = express();
const PORT = process.env.PORT || 3000;

// Security & logging
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(morgan('dev'));

// Stripe webhook must receive raw body — register BEFORE express.json()
app.use('/api/webhooks/stripe', express.raw({ type: 'application/json' }), paymentRoutes.webhook);

// Standard body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.use('/api/payments', paymentRoutes.router);
app.use('/api/email', emailRoutes);
app.use('/api/courses', courseRoutes);

// SPA fallback — serve index.html for all unmatched routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message
  });
});

app.listen(PORT, () => {
  console.log(`\n🚀 AI Academy running at http://localhost:${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`   Stripe: ${process.env.STRIPE_SECRET_KEY ? 'configured' : '⚠ not configured'}`);
  console.log(`   Email: ${process.env.EMAIL_USER ? 'configured' : '⚠ not configured'}\n`);
});

module.exports = app;
