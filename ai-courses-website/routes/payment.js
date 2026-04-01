const express = require('express');
const router = express.Router();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder');
const { v4: uuidv4 } = require('uuid');
const emailService = require('./emailService');

// In-memory order store (use a database in production)
const orders = new Map();

// Create Stripe Checkout Session
router.post('/create-checkout-session', async (req, res) => {
  try {
    const { courseId, courseName, price, currency, studentEmail, studentName, courseDate } = req.body;

    if (!courseId || !courseName || !price || !studentEmail || !studentName) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const orderId = uuidv4();

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      customer_email: studentEmail,
      client_reference_id: orderId,
      line_items: [
        {
          price_data: {
            currency: currency || 'usd',
            unit_amount: Math.round(price * 100), // Stripe expects cents
            product_data: {
              name: courseName,
              description: `AI Academy — ${courseDate ? `Starts ${courseDate}` : 'Lifetime access'}`,
              images: [`${process.env.BASE_URL || 'http://localhost:3000'}/images/og-image.svg`]
            }
          },
          quantity: 1
        }
      ],
      success_url: `${process.env.BASE_URL || 'http://localhost:3000'}/success?order_id=${orderId}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.BASE_URL || 'http://localhost:3000'}/courses/${courseId}?cancelled=true`,
      metadata: {
        orderId,
        courseId,
        courseName,
        studentName,
        studentEmail,
        courseDate: courseDate || '',
        price: price.toString()
      }
    });

    // Store pending order
    orders.set(orderId, {
      orderId,
      sessionId: session.id,
      courseId,
      courseName,
      price,
      currency: currency || 'usd',
      studentEmail,
      studentName,
      courseDate,
      status: 'pending',
      createdAt: new Date().toISOString()
    });

    res.json({ url: session.url, orderId });
  } catch (err) {
    console.error('Checkout session error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Verify payment and get order (used on success page)
router.get('/order/:orderId', async (req, res) => {
  const order = orders.get(req.params.orderId);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

// Stripe Webhook — handles payment confirmation
const webhookHandler = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    if (endpointSecret) {
      event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    } else {
      // Dev mode: parse body directly (not secure for production)
      event = JSON.parse(req.body.toString());
    }
  } catch (err) {
    console.error('Webhook signature error:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const orderId = session.client_reference_id || session.metadata?.orderId;

    if (orderId && orders.has(orderId)) {
      const order = orders.get(orderId);
      order.status = 'paid';
      order.paidAt = new Date().toISOString();
      order.stripePaymentIntent = session.payment_intent;
      orders.set(orderId, order);

      // Send confirmation email
      try {
        await emailService.sendConfirmation(order);
        console.log(`Confirmation email sent for order ${orderId}`);
      } catch (emailErr) {
        console.error('Email send error:', emailErr.message);
      }
    }
  }

  res.json({ received: true });
};

// Demo: manually confirm order (for testing without Stripe webhook)
router.post('/confirm-demo/:orderId', async (req, res) => {
  const order = orders.get(req.params.orderId);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  order.status = 'paid';
  order.paidAt = new Date().toISOString();
  order.stripePaymentIntent = 'demo_' + Date.now();
  orders.set(req.params.orderId, order);

  try {
    await emailService.sendConfirmation(order);
    res.json({ success: true, order, emailSent: true });
  } catch (emailErr) {
    res.json({ success: true, order, emailSent: false, emailError: emailErr.message });
  }
});

module.exports = { router, webhook: webhookHandler };
