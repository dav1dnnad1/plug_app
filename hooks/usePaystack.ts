import { useEffect, useState } from 'react';

interface PaystackConfig {
  email: string;
  amount: number; // in kobo
  reference: string;
  publicKey: string;
  onSuccess?: (reference: any) => void;
  onClose?: () => void;
}

declare global {
  interface Window {
    PaystackPop: any;
  }
}

export function usePaystack() {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // Load Paystack script
    const script = document.createElement('script');
    script.src = 'https://js.paystack.co/v1/inline.js';
    script.async = true;
    script.onload = () => setIsLoaded(true);
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const initializePayment = (config: PaystackConfig) => {
    if (!isLoaded || !window.PaystackPop) {
      console.error('Paystack not loaded');
      return;
    }

    const handler = window.PaystackPop.setup({
      key: config.publicKey,
      email: config.email,
      amount: config.amount,
      ref: config.reference,
      onClose: config.onClose,
      callback: config.onSuccess,
    });

    handler.openIframe();
  };

  return { initializePayment, isLoaded };
}