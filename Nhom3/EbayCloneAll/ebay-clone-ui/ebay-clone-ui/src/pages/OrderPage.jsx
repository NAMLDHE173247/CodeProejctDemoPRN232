import { useState, useEffect } from 'react';
import {
  Box, Typography, CircularProgress, Divider, Button,
  Radio, FormControlLabel, RadioGroup, TextField, Select,
  MenuItem, InputBase, Paper, IconButton
} from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import { useNavigate } from 'react-router-dom';
import requestApi from '../apis/apis';
import { BASE_SERVER_URL } from '../constants/apiEndpoints';
import UserNavbar from '../components/UserNavbar';
import UserFooter from '../components/UserFooter';

const F = { fontFamily: '"Market Sans", Arial, sans-serif' };
const fmt = (n) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n ?? 0);

// ─── eBay-style logo SVG ──────────────────────────────────────────────────────
function EbayLogo() {
  return (
    <svg width="50" height="24" viewBox="0 0 50 24" fill="none">
      <text x="0" y="20" fontFamily="Arial" fontWeight="bold" fontSize="22">
        <tspan fill="#e53238">e</tspan>
        <tspan fill="#0064d2">b</tspan>
        <tspan fill="#f5af02">a</tspan>
        <tspan fill="#86b817">y</tspan>
      </text>
    </svg>
  );
}

// ─── Sticky Order Summary (right column) ─────────────────────────────────────
function StickyOrderSummary({ totalProductPrice, shippingFee, finalTotal, onOrder, paymentReady }) {
  return (
    <Box sx={{
      border: '1px solid #e0e0e0', borderRadius: '8px', p: 3,
      bgcolor: '#fff', position: { xs: 'static', lg: 'sticky' }, top: { lg: 90 }, alignSelf: 'flex-start', width: '100%', boxSizing: 'border-box'
    }}>
      <Typography sx={{ ...F, fontWeight: 700, fontSize: 22, color: '#191919', mb: 2.5 }}>
        Order Summary
      </Typography>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
        <Typography sx={{ ...F, fontSize: 14, color: '#191919' }}>Items subtotal</Typography>
        <Typography sx={{ ...F, fontSize: 14, color: '#cc1100', fontWeight: 600 }}>{fmt(totalProductPrice)}</Typography>
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2.5 }}>
        <Typography sx={{ ...F, fontSize: 14, color: '#191919' }}>Shipping</Typography>
        <Typography sx={{ ...F, fontSize: 14, color: '#cc1100', fontWeight: 600 }}>{fmt(shippingFee)}</Typography>
      </Box>

      <Divider sx={{ mb: 2 }} />

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography sx={{ ...F, fontWeight: 700, fontSize: 16, color: '#191919' }}>Order total</Typography>
        <Typography sx={{ ...F, fontWeight: 700, fontSize: 16, color: '#191919' }}>{fmt(finalTotal)}</Typography>
      </Box>

      <Typography sx={{ ...F, fontSize: 12, color: '#191919', mb: 2.5, lineHeight: 1.5 }}>
        With this purchase you agree to the{' '}
        <Box component="span" sx={{ color: '#3665f3', textDecoration: 'underline', cursor: 'pointer' }}>
          eBay International Shipping terms and conditions
        </Box>.
      </Typography>

      <Button
        fullWidth
        onClick={onOrder}
        disabled={!paymentReady}
        sx={{
          bgcolor: paymentReady ? '#3665f3' : '#c7c7c7',
          color: '#fff', borderRadius: '24px', py: 1.5,
          textTransform: 'none', fontWeight: 700, fontSize: 15, mb: 1.5,
          ...F, boxShadow: 'none',
          '&:hover': { bgcolor: paymentReady ? '#1e4fd8' : '#c7c7c7' },
          '&.Mui-disabled': { bgcolor: '#c7c7c7', color: '#fff' },
          transition: 'background-color 0.2s',
        }}
      >
        Confirm and pay
      </Button>

      <Typography sx={{ ...F, fontSize: 14, color: '#191919', textAlign: 'center', mb: 2, textDecoration: 'underline', cursor: 'pointer' }}>
        Select a payment method
      </Typography>

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.75 }}>
        <VerifiedUserOutlinedIcon sx={{ color: '#3665f3', fontSize: 18 }} />
        <Typography sx={{ ...F, fontSize: 12 }}>
          Purchase protected by{' '}
          <Box component="span" sx={{ color: '#3665f3', textDecoration: 'underline', cursor: 'pointer' }}>
            eBay Money Back Guarantee
          </Box>
        </Typography>
      </Box>
    </Box>
  );
}

// ─── Main OrderPage ────────────────────────────────────────────────────────────
export default function OrderPage() {
  const navigate = useNavigate();

  const [checkoutData, setCheckoutData] = useState(null);
  const [loading, setLoading] = useState(true);

  // ── Read logged-in user from localStorage ────────────────────────
  const loggedInUser = (() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}'); }
    catch { return {}; }
  })();

  const userProfile = loggedInUser;

  const [paymentMethod, setPaymentMethod] = useState('paypal');
  const [giftCode, setGiftCode] = useState('');
  const [donationAmount, setDonationAmount] = useState('none');
  const [messageToSeller, setMessageToSeller] = useState('');
  const [selectedShopVoucher, setSelectedShopVoucher] = useState(null);
  const [selectedEbayVoucher, setSelectedEbayVoucher] = useState(null);
  const [selectedShippingMethod, setSelectedShippingMethod] = useState('fast');

  useEffect(() => {
    (async () => {
      try {
        const result = await requestApi('checkout', 'POST');
        setCheckoutData(result?.data?.data || null);
      } catch (err) {
        console.error('Fetch checkout error:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const totalProductPrice = checkoutData?.stores?.reduce((s, st) => s + st.subtotal, 0) || 0;
  const totalShippingFee = checkoutData?.stores?.reduce((s, st) => s + st.shippingFee, 0) || 0;
  const finalTotal = checkoutData?.grandTotal || 0;
  const paymentReady = !!paymentMethod;

  const handleOrder = async () => {
    try {
      const payload = {
        buyerId: userProfile.id || userProfile.userId || 5,
        amount: finalTotal,
        method: paymentMethod === 'paypal' ? 'PAYPAL' : 'VNPAY',
      };
      const result = await requestApi('payment', 'POST', payload);

      // Nếu API trả về URL thanh toán (như VNPAY), thực hiện redirect
      const paymentUrl = result.data?.paymentUrl || result.data?.data || (typeof result.data === 'string' ? result.data : null);
      if (typeof paymentUrl === 'string' && paymentUrl.startsWith('http')) {
        window.location.href = paymentUrl;
        return;
      }

      if (result.status === 200 || result.data?.status === 'SUCCESS') {
        alert('Order placed successfully! 🎉');
        navigate('/cart');
      } else {
        alert('Order failed. Please try again.');
      }
    } catch (err) {
      console.error('Payment error:', err);
      alert('An error occurred while placing the order.');
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }



  return (
    <Box sx={{ bgcolor: '#fff', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* ── eBay Checkout top header ── */}
      <Box sx={{ borderBottom: '1px solid #e0e0e0', px: { xs: 2, md: 5 }, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: '#fff' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <EbayLogo />
          <Typography sx={{ ...F, fontWeight: 700, fontSize: 22, color: '#191919' }}>Checkout</Typography>
        </Box>
        <Typography sx={{ ...F, fontSize: 13, color: '#191919' }}>
          How do you like our checkout?{' '}
          <Box component="span" sx={{ color: '#3665f3', textDecoration: 'underline', cursor: 'pointer' }}>Give us feedback</Box>
        </Typography>
      </Box>

      {/* ── PayPal promo banner ── */}
      <Box sx={{ bgcolor: '#d1ecf1', px: { xs: 2, md: 5 }, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box sx={{ border: '1px solid #003087', borderRadius: '4px', px: 1, py: 0.3 }}>
          <Typography sx={{ ...F, fontSize: 11, fontWeight: 700, color: '#003087' }}>PayPal</Typography>
        </Box>
        <Typography sx={{ ...F, fontSize: 14, color: '#191919' }}>
          Buy with PayPal. It's fast and simple.
        </Typography>
      </Box>

      {/* ── Back to Cart Link ── */}
      <Box sx={{ px: { xs: 2, md: 5 }, pt: 3, pb: 0 }}>
        <Typography
          onClick={() => navigate('/cart')}
          sx={{
            ...F,
            fontSize: 14,
            color: '#3665f3',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            '&:hover': { textDecoration: 'underline' }
          }}
        >
          &larr; Back to cart
        </Typography>
      </Box>

      {/* ── main two-column layout ── */}
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', lg: 'row' }, flex: 1, px: { xs: 2, md: 5 }, py: 4, gap: 4, alignItems: 'flex-start' }}>

        {/* ═══ LEFT COLUMN ═══ */}
        <Box sx={{ flex: '1 1 60%', minWidth: 0, width: { xs: '100%', lg: 'auto' } }}>

          {/* ── Pay with ── */}
          <Box sx={{ mb: 5 }}>
            <Typography sx={{ ...F, fontWeight: 700, fontSize: 20, color: '#191919', mb: 2.5 }}>
              Pay with
            </Typography>
            <RadioGroup value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              {[
                {
                  value: 'paypal',
                  label: (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ border: '1px solid #003087', borderRadius: '4px', px: 1, py: 0.25 }}>
                        <Typography sx={{ ...F, fontSize: 11, fontWeight: 700, color: '#003087' }}>PayPal</Typography>
                      </Box>
                      <Typography sx={{ ...F, fontSize: 14 }}>PayPal</Typography>
                    </Box>
                  ),
                },
                {
                  value: 'newcard',
                  label: (
                    <Box>
                      <Typography sx={{ ...F, fontSize: 14, mb: 0.5 }}>Add new card</Typography>
                      <Box sx={{ display: 'flex', gap: 0.75 }}>
                        {['VISA', 'MC', 'DISC', 'AMEX'].map((c) => (
                          <Box key={c} sx={{ border: '1px solid #ccc', borderRadius: '3px', px: 0.75, py: 0.25 }}>
                            <Typography sx={{ ...F, fontSize: 10, fontWeight: 700 }}>{c}</Typography>
                          </Box>
                        ))}
                      </Box>
                    </Box>
                  ),
                },
                {
                  value: 'googlepay',
                  label: (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ border: '1px solid #ccc', borderRadius: '4px', px: 1, py: 0.25 }}>
                        <Typography sx={{ ...F, fontSize: 11, fontWeight: 700 }}>G Pay</Typography>
                      </Box>
                      <Typography sx={{ ...F, fontSize: 14 }}>Google Pay</Typography>
                    </Box>
                  ),
                },
                {
                  value: 'paylater',
                  label: (
                    <Box>
                      <Typography sx={{ ...F, fontSize: 14 }}>No Interest if paid in full in 6 months.</Typography>
                      <Typography sx={{ ...F, fontSize: 13, color: '#3665f3', textDecoration: 'underline', cursor: 'pointer' }}>
                        Apply now. See terms
                      </Typography>
                    </Box>
                  ),
                },
              ].map((opt) => (
                <Box key={opt.value} sx={{ display: 'flex', alignItems: 'flex-start', mb: 1.5 }}>
                  <Radio value={opt.value} size="small" sx={{ color: '#767676', '&.Mui-checked': { color: '#191919' }, mt: 0.25 }} />
                  <Box sx={{ ml: 1, mt: 0.5 }}>{opt.label}</Box>
                </Box>
              ))}
            </RadioGroup>
          </Box>

          <Divider sx={{ mb: 4 }} />

          {/* ── Ship to ── */}
          <Box sx={{ mb: 5 }}>
            <Typography sx={{ ...F, fontWeight: 700, fontSize: 20, color: '#191919', mb: 2 }}>
              Ship to
            </Typography>
            <Typography sx={{ ...F, fontSize: 14, color: '#191919', lineHeight: 1.8 }}>
              {userProfile.fullName || userProfile.name || 'Unknown user'}<br />
              {userProfile.address || 'No address on file'}<br />
              {userProfile.phone || ''}
            </Typography>
            <Typography
              sx={{ ...F, fontSize: 14, color: '#3665f3', textDecoration: 'underline', cursor: 'pointer', mt: 1.5 }}
              onClick={() => navigate('/profile')}
            >
              Change
            </Typography>
          </Box>

          <Divider sx={{ mb: 4 }} />

          {/* ── Review order ── */}
          <Box sx={{ mb: 5 }}>
            <Typography sx={{ ...F, fontWeight: 700, fontSize: 20, color: '#191919', mb: 2.5 }}>
              Review order
            </Typography>

            {checkoutData?.stores?.map((store) => (
              <Box key={store.storeId} sx={{ mb: 4 }}>
                {/* ── per-store seller header ── */}
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ width: 28, height: 28, borderRadius: '50%', bgcolor: '#e5f3ed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Typography sx={{ ...F, color: '#00643b', fontSize: '7px', fontWeight: 800, textAlign: 'center', lineHeight: 1.1 }}>
                        {(store.storeName || 'S').slice(0, 2).toUpperCase()}<br />STORE
                      </Typography>
                    </Box>
                    <Box>
                      <Typography sx={{ ...F, fontWeight: 700, fontSize: 14, color: '#191919', textDecoration: 'underline', cursor: 'pointer' }}>
                        {store.storeName}
                      </Typography>
                      <Typography sx={{ ...F, fontSize: 12, color: '#767676' }}>99.3% positive feedback</Typography>
                    </Box>
                  </Box>
                  <Typography sx={{ ...F, fontSize: 13, textDecoration: 'underline', cursor: 'pointer', color: '#191919' }}>
                    Add note for seller
                    <InfoOutlinedIcon sx={{ fontSize: 14, ml: 0.5, verticalAlign: 'middle' }} />
                  </Typography>
                </Box>

                {/* ── items in this store ── */}
                {store.items?.map((item) => {
                  const imgSrc = item.image?.startsWith('http')
                    ? item.image
                    : item.image
                      // ? `http://localhost:5001/${item.image}`
                      ? `${BASE_SERVER_URL}/${item.image}`
                      : 'https://via.placeholder.com/80x80?text=No+Image';

                  return (
                    <Box key={item.productVariantId} sx={{ display: 'flex', gap: 2, mb: 2.5, pl: 0.5 }}>
                      {/* image */}
                      <Box sx={{ width: 80, height: 80, bgcolor: '#f3f3f3', borderRadius: '4px', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <img src={imgSrc} alt={item.productName}
                          onError={(e) => { e.target.src = 'https://via.placeholder.com/80x80?text=No+Image'; }}
                          style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                      </Box>

                      {/* details */}
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography sx={{ ...F, fontWeight: 600, fontSize: 14, color: '#191919', mb: 0.25, lineHeight: 1.4 }}>
                          {item.productName}
                        </Typography>
                        <Typography sx={{ ...F, fontSize: 12, color: '#767676', mb: 0.75 }}>
                          {item.variantName}
                        </Typography>

                        {/* unit price + subtotal */}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
                          <Typography sx={{ ...F, fontWeight: 700, fontSize: 15, color: '#191919' }}>
                            {fmt(item.unitPrice)}
                          </Typography>
                          {item.quantity > 1 && (
                            <Typography sx={{ ...F, fontSize: 12, color: '#767676' }}>
                              × {item.quantity} = {fmt(item.subtotal)}
                            </Typography>
                          )}
                        </Box>

                        {/* quantity badge */}
                        <Box sx={{ display: 'inline-flex', alignItems: 'center', border: '1px solid #ccc', borderRadius: '4px', px: 1.5, py: 0.5, mb: 1.5 }}>
                          <Typography sx={{ ...F, fontSize: 13, mr: 2, color: '#767676' }}>Quantity</Typography>
                          <Typography sx={{ ...F, fontSize: 13, fontWeight: 700 }}>{item.quantity}</Typography>
                        </Box>
                      </Box>
                    </Box>
                  );
                })}

                {/* ── store shipping + subtotal ── */}
                <Box sx={{ bgcolor: '#f9f9f9', borderRadius: '4px', px: 2, py: 1.5, mt: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography sx={{ ...F, fontSize: 13, color: '#767676' }}>Store subtotal</Typography>
                    <Typography sx={{ ...F, fontSize: 13, fontWeight: 600, color: '#191919' }}>{fmt(store.subtotal)}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: store.discount > 0 ? 0.5 : 0 }}>
                    <Typography sx={{ ...F, fontSize: 13, color: '#767676' }}>Shipping fee</Typography>
                    <Typography sx={{ ...F, fontSize: 13, color: '#767676' }}>{fmt(store.shippingFee)}</Typography>
                  </Box>
                  {store.discount > 0 && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography sx={{ ...F, fontSize: 13, color: '#16a34a' }}>Discount</Typography>
                      <Typography sx={{ ...F, fontSize: 13, color: '#16a34a' }}>-{fmt(store.discount)}</Typography>
                    </Box>
                  )}
                  <Divider sx={{ my: 1 }} />
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography sx={{ ...F, fontSize: 13, fontWeight: 700, color: '#191919' }}>Store total</Typography>
                    <Typography sx={{ ...F, fontSize: 13, fontWeight: 700, color: '#191919' }}>{fmt(store.total)}</Typography>
                  </Box>
                </Box>

                <Divider sx={{ mt: 3, mb: 3 }} />
              </Box>
            ))}
          </Box>

          <Divider sx={{ mb: 4 }} />

          {/* ── Gift cards and coupons ── */}
          <Box sx={{ mb: 5 }}>
            <Typography sx={{ ...F, fontWeight: 700, fontSize: 20, color: '#191919', mb: 1 }}>
              Gift cards and coupons
            </Typography>
            <Typography sx={{ ...F, fontSize: 14, color: '#191919', mb: 2, lineHeight: 1.6 }}>
              <Box component="span" sx={{ color: '#3665f3', textDecoration: 'underline', cursor: 'pointer' }}>Apply</Box>{' '}
              coupons or add eBay{' '}
              <Box component="span" sx={{ color: '#3665f3', textDecoration: 'underline', cursor: 'pointer' }}>gift cards</Box>{' '}
              to your account. Once added, gift cards can't be removed.
            </Typography>
            <Box sx={{ display: 'flex', gap: 1.5 }}>
              <Box sx={{ flex: 1, border: '1px solid #767676', borderRadius: '4px', px: 1.5, py: 1 }}>
                <Typography sx={{ ...F, fontSize: 12, color: '#767676', mb: 0.25 }}>Enter code:</Typography>
                <InputBase
                  value={giftCode}
                  onChange={(e) => setGiftCode(e.target.value)}
                  sx={{ width: '100%', ...F, fontSize: 14 }}
                />
              </Box>
              <Button
                variant="contained"
                sx={{ bgcolor: '#c7c7c7', color: '#fff', fontWeight: 700, borderRadius: '4px', textTransform: 'none', px: 3, ...F, boxShadow: 'none', '&:hover': { bgcolor: '#aaa' } }}
              >
                Apply
              </Button>
            </Box>
          </Box>

          <Divider sx={{ mb: 4 }} />

          {/* ── Donate to charity ── */}
          <Box sx={{ mb: 5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.5 }}>
              <Typography sx={{ ...F, fontWeight: 700, fontSize: 20, color: '#191919' }}>
                Donate to charity
              </Typography>
              <InfoOutlinedIcon sx={{ fontSize: 18, color: '#767676' }} />
            </Box>
            <Typography sx={{ ...F, fontWeight: 700, fontSize: 14, color: '#191919', mb: 0.5 }}>Girls Inc.</Typography>
            <Typography sx={{ ...F, fontSize: 14, color: '#191919', lineHeight: 1.6, mb: 2 }}>
              <Box component="span" sx={{ color: '#3665f3', textDecoration: 'underline', cursor: 'pointer' }}>Help Girls Inc.</Box>{' '}
              in their mission to inspire all girls to be strong, smart, and bold through direct service and advocacy.
              PayPal Giving Fund (PPGF) receives your donation and grants 100% to a charity no later than 30 days
              after the end of the month in which the donation is made. Donations are{' '}
              <Box component="span" sx={{ color: '#3665f3', textDecoration: 'underline', cursor: 'pointer' }}>non-refundable</Box>{' '}
              and typically tax deductible. PPGF may be unable to grant funds to a charity if the charity has lost
              tax exempt status, has closed, or no longer accepts funds from{' '}
              <Box component="span" sx={{ color: '#3665f3', textDecoration: 'underline', cursor: 'pointer' }}>PPGF</Box>.
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Typography sx={{ ...F, fontSize: 14 }}>Select amount</Typography>
              <Select
                value={donationAmount}
                onChange={(e) => setDonationAmount(e.target.value)}
                size="small"
                sx={{ ...F, fontSize: 14, minWidth: 100, borderRadius: '4px' }}
              >
                <MenuItem value="none">None</MenuItem>
                <MenuItem value="1">US $1.00</MenuItem>
                <MenuItem value="5">US $5.00</MenuItem>
                <MenuItem value="10">US $10.00</MenuItem>
              </Select>
            </Box>
          </Box>

        </Box>

        {/* ═══ RIGHT COLUMN – sticky Order Summary ═══ */}
        <Box sx={{ flex: { xs: '1 1 100%', lg: '0 0 320px' }, width: { xs: '100%', lg: 320 }, flexShrink: 0 }}>
          <StickyOrderSummary
            totalProductPrice={totalProductPrice}
            shippingFee={totalShippingFee}
            finalTotal={finalTotal}
            onOrder={handleOrder}
            paymentReady={paymentReady}
          />
        </Box>

      </Box>

      {/* ── Footer copyright (plain text only, like the screenshot) ── */}
      <Box sx={{ borderTop: '1px solid #e0e0e0', px: { xs: 2, md: 5 }, py: 2 }}>
        <Typography sx={{ ...F, fontSize: 12, color: '#767676', textAlign: 'center' }}>
          Copyright © 1995-2026 eBay Inc. All Rights Reserved.{' '}
          {['Accessibility', 'User Agreement', 'Privacy', 'Consumer Health Data', 'Payments Terms of Use', 'Cookies', 'CA Privacy Notice', 'Your Privacy Choices', 'AdChoice'].map((t, i, arr) => (
            <Box key={t} component="span">
              <Box component="span" sx={{ color: '#3665f3', textDecoration: 'underline', cursor: 'pointer' }}>{t}</Box>
              {i < arr.length - 1 && ', '}
            </Box>
          ))}
        </Typography>
      </Box>

    </Box>
  );
}