import { useState, useEffect } from 'react';
import type { Bill, CartItem } from '../types/index1';
 
export function useBillManagement(initialBill: Bill = {
  id: 1, cart: [], gstRate: 0, serviceCharge: 0,
  discountAmount: 0
}) {
  // Function to load bills from localStorage
  const loadBillsFromStorage = () => {
    const savedBills = localStorage.getItem('bills');
    if (savedBills) {
      const parsedBills = JSON.parse(savedBills);
      // Ensure bills are ordered by ID and IDs are sequential starting from 1
      const orderedBills = parsedBills
        .sort((a: Bill, b: Bill) => a.id - b.id)
        .map((bill: Bill, index: number) => ({ ...bill, id: index + 1 }));
      return orderedBills.length > 0 ? orderedBills : [initialBill];
    }
    return [initialBill];
  };
 
  // Initialize bills with sequential IDs starting from 1
  const [bills, setBills] = useState<Bill[]>(loadBillsFromStorage);
  const [currentBillId, setCurrentBillId] = useState(1); // Always start with bill ID 1
 
  // Update localStorage whenever bills changes
  useEffect(() => {
    localStorage.setItem('bills', JSON.stringify(bills));
  }, [bills]);
 
  const getNextBillNumber = () => {
    return bills.length + 1;
  };
 
  const holdBill = () => {
    if (bills.length >= 5) {
      console.warn('Maximum number of bills (5) reached');
      return;
    }
 
    const nextId = getNextBillNumber();
    const newBill: Bill = {
      id: nextId,
      cart: [],
      gstRate: 0,
      serviceCharge: 0,
      discountAmount: 0
    };
 
    setBills(prevBills => {
      if (prevBills.length >= 5) return prevBills;
      return [...prevBills, newBill];
    });
    setCurrentBillId(nextId);
  };
 
  const switchToBill = (billId: number) => {
    const billExists = bills.some(bill => bill.id === billId);
    if (billExists) {
      setCurrentBillId(billId);
    } else {
      console.warn('Attempted to switch to non-existent bill:', billId);
    }
  };
 
  const deleteBill = (billId: number) => {
    setBills(prevBills => {
      const filteredBills = prevBills.filter(b => b.id !== billId);
     
      // Reassign IDs to maintain sequential ordering
      const reorderedBills = filteredBills.map((bill, index) => ({
        ...bill,
        id: index + 1
      }));
     
      // If we're deleting the last bill, create a new one
      if (reorderedBills.length === 0) {
        const newBill = {
          id: 1,
          cart: [],
          gstRate: 0,
          serviceCharge: 0,
          discountAmount: 0
        };
        setCurrentBillId(1);
        return [newBill];
      }
 
      // If we're deleting the current bill, switch to the first remaining bill
      if (currentBillId === billId) {
        setCurrentBillId(1);
      } else if (currentBillId > reorderedBills.length) {
        // If current bill ID is now out of range, adjust it
        setCurrentBillId(reorderedBills.length);
      } else {
        // Adjust currentBillId if necessary due to reordering
        setCurrentBillId(currentBillId > billId ? currentBillId - 1 : currentBillId);
      }
 
      return reorderedBills;
    });
  };
 
  const completeBill = () => {
    setBills(prevBills => {
      const filteredBills = prevBills.filter(b => b.id !== currentBillId);
     
      // Reassign IDs to maintain sequential ordering
      const reorderedBills = filteredBills.map((bill, index) => ({
        ...bill,
        id: index + 1
      }));
     
      // If this was the last bill, create a new one
      if (reorderedBills.length === 0) {
        const newBill = {
          id: 1,
          cart: [],
          gstRate: 0,
          serviceCharge: 0,
          discountAmount: 0
        };
        setCurrentBillId(1);
        return [newBill];
      }
 
      // Switch to the first remaining bill
      setCurrentBillId(1);
      return reorderedBills;
    });
  };
 
  const updateBill = (billId: number, updates: Partial<Bill>) => {
    setBills(prevBills => prevBills.map(bill =>
      bill.id === billId ? { ...bill, ...updates } : bill
    ));
  };
 
  const addToCart = (billId: number, item: CartItem) => {
    setBills(prevBills => prevBills.map(bill => {
      if (bill.id === billId) {
        const existing = bill.cart.find(i => i.id === item.id);
        if (existing) {
          return {
            ...bill,
            cart: bill.cart.map(i =>
              i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
            )
          };
        }
        return {
          ...bill,
          cart: [...bill.cart, { ...item, quantity: 1 }]
        };
      }
      return bill;
    }));
  };
 
  const updateQuantity = (billId: number, itemId: string, delta: number) => {
    setBills(prevBills => prevBills.map(bill => {
      if (bill.id === billId) {
        return {
          ...bill,
          cart: bill.cart.map(item => {
            if (item.id === itemId) {
              const newQuantity = item.quantity + delta;
              return newQuantity <= 0 ? null : { ...item, quantity: newQuantity };
            }
            return item;
          }).filter(Boolean) as CartItem[]
        };
      }
      return bill;
    }));
  };
 
  return {
    bills,
    currentBillId,
    currentBill: bills.find(bill => bill.id === currentBillId) || bills[0],
    holdBill,
    switchToBill,
    deleteBill,
    completeBill,
    updateBill,
    addToCart,
    updateQuantity
  };
}