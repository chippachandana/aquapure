import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, BackHandler } from 'react-native';
import { WebView } from 'react-native-webview';
import { Empty, Screen } from '../components/ui';
import { API_URL, callApi } from '../services/api';

// Razorpay Standard Checkout in a WebView, so it runs in Expo Go and in the APK.
// Razorpay posts the result to our server, which verifies the signature. This
// screen never decides that an order is paid; it only asks the server.
function checkoutHtml(orderId, payment, prefill) {
  const options = {
    key: payment.keyId, order_id: payment.razorpayOrderId, amount: payment.amount, currency: payment.currency,
    name: 'AquaPure', description: `Order ${orderId}`, prefill, theme: { color: '#075985' },
    callback_url: `${API_URL}/api/payments?order=${encodeURIComponent(orderId)}`, redirect: true,
  };
  const safe = JSON.stringify(options).replace(/</g, '\\u003c');
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>
<script>function send(type){window.ReactNativeWebView.postMessage(JSON.stringify({type:type}))}</script>
<script src="https://checkout.razorpay.com/v1/checkout.js" onerror="send('error')"></script>
<script>var options=${safe};options.modal={ondismiss:function(){send('dismiss')}};new Razorpay(options).open();</script></body></html>`;
}

export default function PaymentScreen({ orderId, payment, profile, order, onDone }) {
  const [checking, setChecking] = useState(false);
  const finished = useRef(false);
  const paid = order?.paymentStatus === 'paid';
  const { name, email, phone } = profile;
  const source = useMemo(() => ({
    html: checkoutHtml(orderId, payment, { name, email, contact: phone || '' }), baseUrl: API_URL,
  }), [orderId, payment, name, email, phone]);

  const finish = useCallback((result) => {
    if (finished.current) return;
    finished.current = true;
    onDone(result);
  }, [onDone]);

  // Ask the server for the true payment state before leaving this screen.
  const check = useCallback(async () => {
    setChecking(true);
    try {
      const result = await callApi('payments', 'sync', { orderId });
      finish(result.paymentStatus === 'paid');
    } catch (error) {
      Alert.alert('Payment status', `${error.message}\nYour order is saved. Open it from Orders to check the payment again.`);
      finish(false);
    }
  }, [orderId, finish]);

  // The live order document is the fastest confirmation.
  useEffect(() => { if (paid) finish(true); }, [paid, finish]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      check();
      return true;
    });
    return () => subscription.remove();
  }, [check]);

  return (
    <Screen title="Secure payment" onBack={checking ? undefined : check}>
      {checking ? <Empty loading /> : (
        <WebView source={source} originWhitelist={['https://*', 'http://*', 'about:*']} setSupportMultipleWindows={false}
          onMessage={(event) => {
            let type;
            try { type = JSON.parse(event.nativeEvent.data).type; } catch { return; }
            if (['payment', 'dismiss', 'error'].includes(type)) check();
          }} />
      )}
    </Screen>
  );
}
