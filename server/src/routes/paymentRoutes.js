const express = require('express');
const {
  getPaymentConfig,
  initiateSSLCommerz,
  retryOnlinePayment,
  simulatePaymentResult,
  handleSSLSuccess,
  handleSSLFail,
  handleSSLCancel,
  handleSSLIPN,
} = require('../controllers/paymentController');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

router.get('/config', getPaymentConfig);
router.post('/sslcommerz/init', verifyToken, initiateSSLCommerz);
router.post('/sslcommerz/retry/:orderId', verifyToken, retryOnlinePayment);
router.post('/sslcommerz/simulate-confirm', verifyToken, simulatePaymentResult);

// SSLCommerz callbacks (accept POST and GET for resilience)
router.post('/sslcommerz/success', handleSSLSuccess);
router.post('/sslcommerz/fail', handleSSLFail);
router.get('/sslcommerz/fail', handleSSLFail);
router.post('/sslcommerz/cancel', handleSSLCancel);
router.get('/sslcommerz/cancel', handleSSLCancel);
router.post('/sslcommerz/ipn', handleSSLIPN);

module.exports = router;
