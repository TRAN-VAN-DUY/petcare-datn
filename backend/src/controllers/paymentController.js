import { PaymentService } from '../services/paymentService.js';

export const PaymentController = {
  // POST /api/payments/webhook: payOS gọi về khi có tiền vào.
  async payosWebhook(req, res) {
    try {
      const result = await PaymentService.handlePayosWebhook(req.body);
      res.json({ success: true, ...result });
    } catch (err) {
      console.error('[payos webhook]', err.message);
      res.status(400).json({ success: false, message: 'Webhook không hợp lệ' });
    }
  },

  // POST /api/payments/sepay-webhook: SePay gọi về khi tài khoản có biến động. Trả {success:true} để SePay không gửi lại.
  async sepayWebhook(req, res) {
    try {
      const result = await PaymentService.handleSepayWebhook(req.get('authorization'), req.body);
      res.json({ success: true, ...result });
    } catch (err) {
      console.error('[sepay webhook]', err.message);
      res.status(err.status || 400).json({ success: false, message: err.message });
    }
  },
};
