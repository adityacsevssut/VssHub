/*
  From Uiverse.io by SSpisso - https://uiverse.io/SSpisso/kind-cobra-45
  MIT License, Copyright (c) mi-series, mi-series (Md Mainul Islam Satabddo), SSpisso
*/

'use client';

import React, { useState } from 'react';
import styles from './FinalCheckoutCard.module.css';

export function computeFinalCheckoutBreakdown({
  totalPrice = 0,
  deductedAdvance = 0,
  promoApplied = false,
}) {
  const baseRemaining = Math.max(0, (Number(totalPrice) || 0) - (Number(deductedAdvance) || 0));
  const promoDiscount = promoApplied ? Math.round(baseRemaining * 0.1) : 0;
  const subtotal = Math.max(0, baseRemaining - promoDiscount);
  const platformFee = subtotal > 0 ? Math.max(5, Math.round(subtotal * 0.05)) : 0;
  const tax = subtotal > 0 ? Math.round((subtotal + platformFee) * 0.18) : 0;
  const total = subtotal + platformFee + tax;
  return {
    baseRemaining,
    promoDiscount,
    subtotal,
    platformFee,
    tax,
    total,
  };
}

export default function FinalCheckoutCard({
  studentName = 'Fyvora Student',
  projectTitle = 'Custom Project',
  freelancerName = 'Freelancer',
  totalPrice = 0,
  deductedAdvance = 0,
  onCheckout,
  onShowToast,
}) {
  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);

  const breakdown = computeFinalCheckoutBreakdown({
    totalPrice,
    deductedAdvance,
    promoApplied,
  });

  const handlePromoApply = (e) => {
    e.preventDefault();
    const cleaned = promoCode.trim().toUpperCase();
    if (!cleaned) {
      onShowToast?.('Enter a promo code (try FYVORA10)');
      return;
    }
    if (cleaned === 'FYVORA10') {
      setPromoApplied(true);
      onShowToast?.('FYVORA10 applied — 10% student discount on subtotal');
    } else {
      onShowToast?.('Invalid code — try FYVORA10 for 10% off');
    }
  };

  return (
    <div className={styles.container}>
      <div className={`${styles.card} ${styles.cart}`}>
        <label className={styles.title}>CHECKOUT</label>
        <div className={styles.steps}>
          <div className={styles.step}>
            <div>
              <span className={styles.stepHeading}>DELIVERY</span>
              <p className={styles.stepText}>{studentName}</p>
              <p className={styles.stepText}>
                {projectTitle} · Instant ZIP Download
              </p>
            </div>
            <hr className={styles.divider} />
            <div>
              <span className={styles.stepHeading}>PAYMENT METHOD</span>
              <p className={styles.stepText}>Fyvora Campus Pay</p>
              <p className={styles.stepText}>
                Freelancer: {freelancerName}
              </p>
            </div>
            <hr className={styles.divider} />
            <div>
              <span className={styles.stepHeading}>HAVE A PROMO CODE?</span>
              <form className={styles.promoForm} onSubmit={handlePromoApply}>
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Enter a Promo Code"
                  className={styles.inputField}
                />
                <button type="submit" className={styles.applyBtn}>
                  Apply
                </button>
              </form>
              {promoApplied && (
                <p className={styles.promoNote}>
                  FYVORA10 applied (-₹{breakdown.promoDiscount})
                </p>
              )}
            </div>
            <hr className={styles.divider} />
            <div>
              <span className={styles.stepHeading}>PAYMENT</span>
              {deductedAdvance > 0 && (
                <p className={styles.stepText} style={{ marginBottom: 6 }}>
                  Project Cost ₹{totalPrice} - Advance ₹{deductedAdvance}
                </p>
              )}
              <div className={styles.details}>
                <span>Subtotal:</span>
                <span>₹{breakdown.subtotal.toFixed(2)}</span>
                <span>Platform Fee:</span>
                <span>₹{breakdown.platformFee.toFixed(2)}</span>
                <span>Tax:</span>
                <span>₹{breakdown.tax.toFixed(2)}</span>
                <span>Total:</span>
                <span>₹{breakdown.total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.footer}>
          <label className={styles.price}>₹{breakdown.total.toFixed(2)}</label>
          <button
            type="button"
            onClick={() => onCheckout?.(breakdown)}
            className={styles.checkoutBtn}
          >
            Checkout
          </button>
        </div>
      </div>
    </div>
  );
}
