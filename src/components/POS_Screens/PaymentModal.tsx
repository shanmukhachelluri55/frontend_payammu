import React, { useState, useEffect } from 'react';
import { Banknote, CreditCard, Smartphone, Wallet, User, Phone, Mail, Home, Star, Gift } from 'lucide-react';
import type { PaymentSplit } from '../../types';
import { royaltyService } from '../../services/Royaltyservice';
import {BASE_URL} from '../../services/service';

interface PaymentModalProps {
  total: number;
  remainingAmount: number;
  currentPayment: PaymentSplit;
  payments: PaymentSplit[];
  onPaymentMethodSelect: (method: 'CASH' | 'RAZORPAY' | 'UPI' | 'CARD') => void;
  onPaymentAmountChange: (amount: number) => void;
  onUpdateTotal: (newTotal: number) => void;
  onAddPayment: () => void;
  onBack: () => void;
  onEmailPass: (email: string) => void;
  onNamePass: (name: string) => void;
}

interface Customer {
  name: string;
  phone: string;
  royalty_points: number;
  email?: string;
  address?: string;
}

export function PaymentModal({
  total,
  remainingAmount,
  currentPayment,
  payments,
  onPaymentMethodSelect,
  onPaymentAmountChange,
  onUpdateTotal,
  onAddPayment,
  onBack,
  onEmailPass,
  onNamePass,
}: PaymentModalProps) {
  const [currentCustomer, setCurrentCustomer] = useState<Customer | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [royaltyPointsUsed, setRoyaltyPointsUsed] = useState(false);
  const [discountApplied, setDiscountApplied] = useState(0);
  const [pointsAwarded, setPointsAwarded] = useState(false);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [upiId, setUpiId] = useState('');
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  


  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => setRazorpayLoaded(true);
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const handleRazorpayPayment = async () => {
    if (!razorpayLoaded) {
      setError('Payment system is still loading. Please wait...');
      return;
    }

    try {
      setPaymentProcessing(true);
      setError('');
      
      const storeName = localStorage.getItem('shopName') || 'Your Store Name';
  
      const orderResponse = await fetch(`${BASE_URL}/api/razorpay/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: remainingAmount,
          currency: 'INR',
          store_id: localStorage.getItem('userId'),
          customer: currentCustomer ? {
            name: currentCustomer.name,
            phone: currentCustomer.phone,
          } : undefined,
        }),
      });
  
      if (!orderResponse.ok) {
        throw new Error('Failed to create payment order');
      }
  
      const orderData = await orderResponse.json();
  
      const options = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: orderData.currency,
        name: storeName,
        description: `Payment for Order #${orderData.receipt}`,
        order_id: orderData.id,
        prefill: currentCustomer ? {
          name: currentCustomer.name,
          contact: currentCustomer.phone,
          email: currentCustomer.email || '',
        } : undefined,
        handler: async function (response: any) {
          try {
            const verifyResponse = await fetch(`${BASE_URL}/api/razorpay/verify-payment`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                store_id: localStorage.getItem('userId'),
              }),
            });
  
            if (!verifyResponse.ok) {
              throw new Error('Payment verification failed');
            }
            console.log('Razorpay payment successful. Setting method to RAZORPAY.'); 
            onPaymentAmountChange(remainingAmount);
            onPaymentMethodSelect('RAZORPAY');
            onAddPayment();
          } catch (err) {
            setError('Payment verification failed. Please try again.');
            setPaymentProcessing(false);
          }
        },
        modal: {
          ondismiss: function () {
            setPaymentProcessing(false);
            onPaymentMethodSelect('CASH'); // Reset to cash payment if Razorpay is dismissed
          },
        },
        theme: {
          color: '#528FF0',
        },
      };
  
      const razorpay = new (window as any).Razorpay(options);
      razorpay.open();
    } catch (err) {
      setError('Payment initialization failed. Please try again.');
      setPaymentProcessing(false);
      onPaymentMethodSelect('CASH'); // Reset to cash payment if Razorpay fails
    }
  };

  const storeCustomerDetails = (customer: Customer | null) => {
    if (!customer) {
      sessionStorage.setItem('customerDetails', JSON.stringify({})); // Set to empty object if no customer
      return;
    }
  
    const customerDetails = {
      name: customer.name,
      phone: customer.phone,
      email: customer.email || '',
      address: customer.address || '',
      royalty_points: customer.royalty_points || 0,
    };
  
    sessionStorage.setItem('customerDetails', JSON.stringify(customerDetails));
  };

  useEffect(() => {
    // Ensure sessionStorage is empty when component mounts
    sessionStorage.setItem('customerDetails', JSON.stringify({}));
  }, []);

  const handleGetCustomer = async () => {
    try {
      setLoading(true);
      setError(''); // Clear any previous errors
  
      // Fetch customer by phone
      const customer = await royaltyService.getCustomerByPhone(phone);
  
      if (customer) {
        // If customer exists, set the customer details
        setCurrentCustomer(customer);
        setName(customer.name);
        onNamePass(customer.name);
        if (customer.email) {
          onEmailPass(customer.email);
        }
  
        // Store customer details in session storage
        storeCustomerDetails(customer);
      } else {
        // If customer does not exist, directly add the customer
        await handleAddCustomer();
      }
    } catch (err) {
      setError('Failed to fetch or add customer. Please try again.');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };
  

  const handleAddCustomer = async () => {
    try {
      setLoading(true);
      setError('');
  
      const newCustomer = await royaltyService.createOrUpdateCustomer({
        name,
        phone,
        email,
        address,
        royalty_points: 0,
        usePoints: true,
      });
  
      setCurrentCustomer(newCustomer);
      console.log('Customer added successfully:', newCustomer);
      onNamePass(newCustomer.name);
      if (newCustomer.email) {
        onEmailPass(newCustomer.email);
      }
  
      // Store customer details in session storage
      storeCustomerDetails(newCustomer);
    } catch (err) {
      setError('Failed to add customer. Please try again.');
      console.error('Error adding customer:', err);
    } finally {
      setLoading(false);
    }
  };
  

  const handleUseRoyaltyPoints = async () => {
    if (!currentCustomer || royaltyPointsUsed) return;

    try {
      setLoading(true);
      const pointsToUse = Math.min(currentCustomer.royalty_points, total);
      const newTotal = total - pointsToUse;

      setDiscountApplied(pointsToUse);

      await royaltyService.createOrUpdateCustomer({
        name: currentCustomer.name,
        phone: currentCustomer.phone,
        royalty_points: currentCustomer.royalty_points - pointsToUse,
        usePoints: true,
        pointsUsed: pointsToUse,
      });

      setCurrentCustomer(prev => prev ? { ...prev, royalty_points: prev.royalty_points - pointsToUse } : null);
      onUpdateTotal(newTotal);
      setRoyaltyPointsUsed(true);
      onPaymentAmountChange(newTotal);
    } catch (err) {
      setError('Failed to apply royalty points. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (remainingAmount === 0 && currentCustomer && !pointsAwarded) {
      const pointsToAward = Math.floor(total / 100);
      if (pointsToAward > 0) {
        royaltyService.createOrUpdateCustomer({
          name: currentCustomer.name,
          phone: currentCustomer.phone,
          royalty_points: currentCustomer.royalty_points + pointsToAward,
          usePoints: true,
        }).then(() => {
          setCurrentCustomer(prev => prev ? { ...prev, royalty_points: prev.royalty_points + pointsToAward } : null);
          setPointsAwarded(true);
        }).catch(err => {
          console.error('Error awarding points:', err);
        });
      }
    }
  }, [remainingAmount, total, currentCustomer, pointsAwarded]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-white rounded-lg shadow-lg p-4 w-96">
        <h2 className="text-xl font-bold mb-4 text-center">Payment Details</h2>
        {error && (
          <div className="mb-4 p-2 bg-red-100 text-red-700 rounded">
            {error}
          </div>
        )}

        <div className="mb-4">
          <p className="text-base text-gray-600">Original Amount : ₹{(total + discountApplied).toFixed(2)}</p>
          {discountApplied > 0 && (
            <>
              <p className="text-green-600">Royalty Points Used: {discountApplied}</p>
              <p className="text-green-600">Discount Amount: -₹{discountApplied.toFixed(2)}</p>
            </>
          )}
          <p className="text-md text-gray-600">Remaining : ₹{remainingAmount.toFixed(2)}</p>
          <p className="text-base font-semibold text-blue-500">Final Amount : ₹{total.toFixed(2)}</p>
        </div>

        {!currentCustomer ? (
  <div className="mb-3">
    <input
      type="text"
      value={name}
      onChange={(e) => setName(e.target.value)}
      className="w-full p-1.5 border border-gray-300 rounded-lg mb-1 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition duration-150"
      placeholder="Customer Name"
      disabled={loading}
    />
    <input
      type="text"
      value={phone}
      onChange={(e) => setPhone(e.target.value)}
      className="w-full p-1.5 border border-gray-300 rounded-lg mb-1 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition duration-150"
      placeholder="Phone Number (required)"
      disabled={loading}
    />
    <input
      type="email"
      value={email}
      onChange={(e) => setEmail(e.target.value)}
      className="w-full p-1.5 border border-gray-300 rounded-lg mb-1 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition duration-150"
      placeholder="Email (Optional)"
      disabled={loading}
    />
    <textarea
      value={address}
      onChange={(e) => setAddress(e.target.value)}
      className="w-full p-1.5 border border-gray-300 rounded-lg mb-1 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition duration-150"
      placeholder="Address (Optional)"
      disabled={loading}
    />
    <div className="flex gap-1 mt-2">
      <button
        onClick={handleGetCustomer}
        disabled={loading || !phone}
        className="flex-1 py-2 px-3 bg-blue-600 text-white rounded-lg text-xs hover:bg-blue-700 disabled:bg-gray-400 transition duration-150"
      >
        {loading ? 'Loading...' : 'Get Customer'}
      </button>
    </div>
  </div>
) : (
  <div className="mb-4 bg-gray-50 p-3 rounded-lg border border-gray-100 relative">
    {/* Royalty Points in Top-Right Corner with Blinking Highlight */}
    <div className="absolute top-2 right-2 flex items-center gap-1 bg-yellow-100 px-2 py-1 rounded-full animate-blink">
      <Star className="w-3 h-3 text-yellow-600" />
      <span className="text-xs font-medium text-yellow-700">
        {currentCustomer.royalty_points} Points
      </span>
    </div>

    {/* Customer Details in Specified Order */}
    <div className="space-y-1 text-xs text-gray-700">
      <div className="flex items-center gap-1">
        <User className="w-3 h-3 text-gray-500" />
        <span className="font-medium">Name : </span> {currentCustomer.name}
      </div>
      <div className="flex items-center gap-1">
        <Phone className="w-3 h-3 text-gray-500" />
        <span className="font-medium">Phone : </span> {currentCustomer.phone}
      </div>
      {currentCustomer.email && (
        <div className="flex items-center gap-1">
          <Mail className="w-3 h-3 text-gray-500" />
          <span className="font-medium">Email : </span> {currentCustomer.email}
        </div>
      )}
      {currentCustomer.address && (
        <div className="flex items-center gap-1">
          <Home className="w-3 h-3 text-gray-500" />
          <span className="font-medium">Address : </span> {currentCustomer.address}
        </div>
      )}
    </div>

    {/* Use Royalty Points Button */}
    {currentCustomer.royalty_points > 0 && !royaltyPointsUsed && (
      <button
        onClick={handleUseRoyaltyPoints}
        disabled={loading}
        className="w-full mt-2 py-1 px-3 bg-green-600 text-white rounded-lg text-xs hover:bg-green-700 disabled:bg-gray-400 flex items-center justify-center gap-1"
      >
        <Gift className="w-3 h-3" />
        Use Royalty Points
      </button>
    )}
  </div>
)}


        <div className="space-y-4 mb-6">
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => onPaymentMethodSelect('CASH')}
              disabled={paymentProcessing}
              className={`py-2 px-4 rounded-lg flex items-center justify-center gap-2 ${
                currentPayment.method === 'CASH'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              <Banknote className="w-4 h-4" />
              Cash
            </button>
            <button
              onClick={() => onPaymentMethodSelect('UPI')}
              disabled={paymentProcessing}
              className={`py-2 px-4 rounded-lg flex items-center justify-center gap-2 ${
                currentPayment.method === 'UPI'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              <Smartphone className="w-4 h-4" />
              UPI
            </button>
            <button
              onClick={() => onPaymentMethodSelect('CARD')}
              disabled={paymentProcessing}
              className={`py-2 px-4 rounded-lg flex items-center justify-center gap-2 ${
                currentPayment.method === 'CARD'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              <CreditCard className="w-4 h-4" />
              Card
            </button>
            <button
              onClick={() => {
                onPaymentMethodSelect('RAZORPAY');
                handleRazorpayPayment();
              }}
              disabled={paymentProcessing || !razorpayLoaded}
              className={`py-2 px-4 rounded-lg flex items-center justify-center gap-2 ${
                currentPayment.method === 'RAZORPAY'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              <Wallet className="w-4 h-4" />
              {paymentProcessing ? 'Processing...' : 'RAZORPAY'}
            </button>
          </div>

          {(currentPayment.method === 'CASH' || currentPayment.method === 'UPI' || currentPayment.method === 'CARD') && (
            <div className="space-y-2">
              <input
                type="number"
                value={currentPayment.amount}
                onChange={(e) => onPaymentAmountChange(parseFloat(e.target.value) || 0)}
                className="w-full p-2 border rounded-lg"
                placeholder="Enter amount"
                disabled={loading}
                max={remainingAmount}
              />
              {currentPayment.method === 'UPI' && (
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full p-2 border rounded-lg"
                  placeholder="Enter UPI ID (optional)"
                  disabled={loading}
                />
              )}
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button
            onClick={onBack}
            disabled={loading || paymentProcessing}
            className="flex-1 py-2 px-4 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
          >
            Back to Preview
          </button>
          {(currentPayment.method === 'CASH' || currentPayment.method === 'UPI' || currentPayment.method === 'CARD') && (
            <button
              onClick={onAddPayment}
              disabled={loading || remainingAmount === 0 || currentPayment.amount <= 0}
              className="flex-1 py-2 px-4 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400"
            >
              {loading ? 'Loading...' : 'Add Payment'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default PaymentModal;