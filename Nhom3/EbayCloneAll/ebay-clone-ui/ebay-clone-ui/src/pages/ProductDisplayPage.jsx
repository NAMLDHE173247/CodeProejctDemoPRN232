import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Container,
  IconButton,
  Typography,
} from '@mui/material';
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  FavoriteBorder as HeartIcon,
  Edit as EditIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import requestApi from '../apis/apis';

const fmt = (price) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price || 0);

function SellerProductCard({ product }) {
  const navigate = useNavigate();

  const imgSrc = (() => {
    const rawImage = product.thumbnail || product.image || product.images;
    if (!rawImage) return 'https://via.placeholder.com/220x220?text=No+Image';

    if (Array.isArray(rawImage)) {
      const firstImage = rawImage[0];
      return firstImage?.startsWith?.('http') ? firstImage : `/${firstImage}`;
    }

    const firstImage = String(rawImage).split(/[|,;]/)[0];
    if (!firstImage) return 'https://via.placeholder.com/220x220?text=No+Image';

    return firstImage.startsWith('http') ? firstImage : `/${firstImage}`;
  })();

  const displayPrice = product.displayPrice ?? product.salePrice ?? product.price ?? product.currentPrice ?? 0;
  const originalPrice = product.originalPrice ?? (product.salePrice > 0 ? product.price : null);

  return (
    <Box
      sx={{
        bgcolor: '#fff',
        border: '1px solid #e0e0e0',
        borderRadius: '8px',
        overflow: 'hidden',
        position: 'relative',
        transition: 'box-shadow 0.2s',
        '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.13)' },
      }}
    >
      <IconButton
        size="small"
        sx={{ position: 'absolute', top: 6, right: 6, bgcolor: 'rgba(255,255,255,0.85)', zIndex: 1, p: '4px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <HeartIcon sx={{ fontSize: 18, color: '#555' }} />
      </IconButton>

      <Box sx={{ width: '100%', height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#fafafa', p: 1 }}>
        <img
          src={imgSrc}
          alt={product.name}
          onError={(e) => {
            if (!e.target.src.includes('via.placeholder.com')) {
              e.target.src = 'https://via.placeholder.com/220x220?text=No+Image';
            }
          }}
          style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
        />
      </Box>

      <Box sx={{ p: '10px 12px 14px' }}>
        <Typography sx={{
          fontSize: '13px',
          lineHeight: 1.4,
          mb: 0.75,
          color: '#191919',
          fontFamily: 'Arial, sans-serif',
          minHeight: 36,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}>
          {product.name}
        </Typography>

        <Typography sx={{ fontWeight: 700, fontSize: '14px', color: '#191919', fontFamily: 'Arial, sans-serif' }}>
          {fmt(displayPrice)}
        </Typography>

        {originalPrice != null && originalPrice !== displayPrice && (
          <Typography sx={{ fontSize: '12px', color: '#767676', textDecoration: 'line-through', fontFamily: 'Arial, sans-serif' }}>
            {fmt(originalPrice)}
          </Typography>
        )}

        <Typography sx={{ fontSize: '12px', color: '#191919', mt: 0.5, fontFamily: 'Arial, sans-serif' }}>
          {product.stockQuantity ?? 0} available
        </Typography>

        <Button
          size="small"
          variant="outlined"
          startIcon={<EditIcon sx={{ fontSize: 16 }} />}
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/products/edit/${product.id}`);
          }}
          sx={{
            mt: 1.5,
            width: '100%',
            borderRadius: '20px',
            textTransform: 'none',
            fontSize: '12px',
            fontWeight: 600,
            color: '#3665f3',
            borderColor: '#3665f3',
            '&:hover': {
              bgcolor: 'rgba(54, 101, 243, 0.04)',
              borderColor: '#2952d9'
            }
          }}
        >
          Edit Product
        </Button>
      </Box>
    </Box>
  );
}

export default function ProductDisplayPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const userString = localStorage.getItem('user');
  const user = userString ? JSON.parse(userString) : null;

  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);
      setError('');

      try {
        const q = new URLSearchParams();
        q.append('page', 1);
        q.append('size', 50);

        const res = await requestApi(`products/my-products?${q.toString()}`, 'GET');
        const items = res?.data?.data?.items || [];
        setProducts(items);
      } catch (e) {
        console.error('Loi load san pham seller:', e);
        setProducts([]);
        setError('Khong the tai danh sach san pham.');
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, []);

  const sellerProducts = products;

  const scrollProducts = (dir) => {
    const container = document.getElementById('seller-product-list');
    if (container) {
      container.scrollBy({ left: dir * 320, behavior: 'smooth' });
    }
  };

  return (
    <Box sx={{ bgcolor: '#fff', fontFamily: 'Arial, sans-serif' }}>
        <Container maxWidth={false} sx={{ maxWidth: '1440px', px: '5%', pt: 4 }}>
          <Typography sx={{ fontWeight: 700, fontSize: { xs: '24px', md: '30px' }, letterSpacing: '-0.5px', fontFamily: 'Arial, sans-serif', color: '#191919' }}>
            Your listed products
          </Typography>
          <Typography sx={{ fontSize: '14px', color: '#5f5f5f', fontFamily: 'Arial, sans-serif', mt: 0.75, mb: 3 }}>
            Products you have uploaded as a seller
          </Typography>

          <Box sx={{ position: 'relative' }}>
            {!loading && sellerProducts.length > 0 && (
              <>
                <IconButton onClick={() => scrollProducts(-1)} sx={{
                  position: 'absolute', left: -20, top: '50%', transform: 'translateY(-50%)',
                  zIndex: 2, bgcolor: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
                  width: 36, height: 36, '&:hover': { bgcolor: '#f5f5f5' },
                }}>
                  <ChevronLeftIcon sx={{ fontSize: 22 }} />
                </IconButton>

                <IconButton onClick={() => scrollProducts(1)} sx={{
                  position: 'absolute', right: -20, top: '50%', transform: 'translateY(-50%)',
                  zIndex: 2, bgcolor: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
                  width: 36, height: 36, '&:hover': { bgcolor: '#f5f5f5' },
                }}>
                  <ChevronRightIcon sx={{ fontSize: 22 }} />
                </IconButton>
              </>
            )}

            <Box
              id="seller-product-list"
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'repeat(1, minmax(0, 1fr))',
                  sm: 'repeat(2, minmax(0, 1fr))',
                  md: 'repeat(3, minmax(0, 1fr))',
                  lg: 'repeat(5, minmax(0, 1fr))',
                },
                gap: '12px',
              }}
            >
              {loading ? (
                <Box sx={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'center', py: 8 }}>
                  <CircularProgress />
                </Box>
              ) : error ? (
                <Box sx={{ gridColumn: '1 / -1', py: 6 }}>
                  <Typography sx={{ color: '#d14343', fontFamily: 'Arial, sans-serif' }}>{error}</Typography>
                </Box>
              ) : sellerProducts.length === 0 ? (
                <Box sx={{ gridColumn: '1 / -1', py: 6, textAlign: 'center', border: '1px solid #e0e0e0', borderRadius: '12px' }}>
                  <Typography sx={{ fontSize: '20px', fontWeight: 700, color: '#191919', fontFamily: 'Arial, sans-serif', mb: 1 }}>
                    No listed products yet
                  </Typography>
                  <Typography sx={{ fontSize: '14px', color: '#767676', fontFamily: 'Arial, sans-serif', mb: 2 }}>
                    Upload your first product to see it here.
                  </Typography>
                  <Button
                    variant="contained"
                    href="/products/upload"
                    sx={{
                      bgcolor: '#3665f3',
                      borderRadius: '24px',
                      textTransform: 'none',
                      fontWeight: 700,
                      boxShadow: 'none',
                      '&:hover': { bgcolor: '#2952d9', boxShadow: 'none' },
                    }}
                  >
                    Go to upload
                  </Button>
                </Box>
              ) : (
                sellerProducts.map((product) => <SellerProductCard key={product.id} product={product} />)
              )}
            </Box>
          </Box>
        </Container>
    </Box>
  );
}
