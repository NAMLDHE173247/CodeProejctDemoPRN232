import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Button,
  IconButton,
  Badge,
  Tooltip,
  Avatar,
  Menu,
  MenuItem,
  Divider,
} from '@mui/material';
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  FavoriteBorder as HeartIcon,
  Pause as PauseIcon,
  PlayArrow as PlayIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import requestApi from '../apis/apis';
import UserNavbar from '../components/UserNavbar';
import UserFooter from '../components/UserFooter';
import FeedbackWidget from '../components/FeedbackWidget';

// ─── API helper ───────────────────────────────────────────────────────────────
const fetchProducts = async (params) => {
  try {
    const q = new URLSearchParams();
    q.append('page', params.page || 1);
    q.append('size', params.size || 20);
    if (params.keyword) q.append('keyword', params.keyword);
    if (params.categoryId) q.append('categoryId', params.categoryId);
    if (params.minPrice) q.append('minPrice', params.minPrice);
    if (params.maxPrice) q.append('maxPrice', params.maxPrice);
    const res = await requestApi(`products/home?${q.toString()}`, 'GET');
    return res.data;
  } catch (e) {
    console.error('Lỗi gọi API:', e);
    throw e;
  }
};

// ─── Formatters ───────────────────────────────────────────────────────────────
const fmt = (price) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);

// ─── Hero slide data ──────────────────────────────────────────────────────────
// type: 'products' | 'categories' | 'fullphoto' | 'collection'
const HERO_SLIDES = [
  {
    type: 'products',
    bg: '#f5af15',
    title: 'Best loved items at 12%* off',
    subtitle: 'Save on top eBay categories, from fashion to vehicle parts.',
    btnLabel: 'Get your coupon',
    note: '*See terms.',
    items: [
      { img: 'https://images.unsplash.com/photo-1613771404784-3a5686aa2be3?w=200&q=80' },
      { img: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=200&q=80' },
      { img: 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?w=200&q=80' },
      { img: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&q=80' },
    ],
  },
  {
    type: 'categories',
    bg: '#f5af15',
    title: "Whatever you're into, it's here",
    subtitle: 'Turn a wrench, get a tech upgrade, and find everything you love.',
    btnLabel: 'Do your thing',
    note: '',
    items: [
      { img: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=300&q=80', label: 'Motors >' },
      { img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&q=80', label: 'Electronics >' },
      { img: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=300&q=80', label: 'Collectibles and Art >' },
    ],
  },
  {
    type: 'fullphoto',
    bg: '#3a3a3a',
    bgImg: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1280&q=80',
    title: 'Get your order or your money back',
    subtitle: 'Shop confidently with eBay Money Back Guarantee.',
    btnLabel: 'Learn more',
    btnLight: true,
    note: '',
    items: [],
  },
  {
    type: 'collection',
    bg: '#f5af15',
    title: 'Build an elite collection',
    subtitle: 'Choose your next adventure from thousands of finds.',
    btnLabel: 'Start your journey',
    note: '',
    items: [
      { img: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=300&q=80', label: 'Lego >' },
      { img: 'https://images.unsplash.com/photo-1605792657660-596af9009e82?w=300&q=80', label: 'Coins >' },
      { img: 'https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=300&q=80', label: 'Comic books >' },
    ],
  },
];

const TRENDING_CATS = [
  { label: 'Tech', img: 'https://images.unsplash.com/photo-1517430816045-df4b7de11d1d?w=200&q=80' },
  { label: 'Motors', img: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200&q=80' },
  { label: 'Luxury', img: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=200&q=80' },
  { label: 'Collectibles and art', img: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=200&q=80' },
  { label: 'Home and garden', img: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=200&q=80' },
  { label: 'Trading cards', img: 'https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=200&q=80' },
  { label: 'Health and beauty', img: 'https://images.unsplash.com/photo-1526758097130-bab247274f58?w=200&q=80' },
];

const FUTURE_ITEMS = [
  { label: 'Laptops', img: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=200&q=80' },
  { label: 'Computer parts', img: 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=200&q=80' },
  { label: 'Smartphones', img: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=200&q=80' },
  { label: 'Enterprise networking', img: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=200&q=80' },
  { label: 'Tablets and eBooks', img: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=200&q=80' },
  { label: 'Storage and blank media', img: 'https://images.unsplash.com/photo-1597848212624-a19eb35e2651?w=200&q=80' },
  { label: 'Lenses and filters', img: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=200&q=80' },
];

// ─── Deal Card ────────────────────────────────────────────────────────────────
function DealCard({ product }) {
  const navigate = useNavigate();
  const imgSrc = (() => {
    const rawImage = product.thumbnail || product.image;
    if (!rawImage) return 'https://via.placeholder.com/220x220?text=No+Image';

    // Tách danh sách ảnh (hỗ trợ cả dấu | mới và dấu , cũ)
    const firstImage = rawImage.split(/[|,;]/)[0];
    if (!firstImage) return 'https://via.placeholder.com/220x220?text=No+Image';

    return firstImage.startsWith('http') ? firstImage : `/${firstImage}`;
  })();

  return (
    <Box
      onClick={() => navigate(`/products/${product.id}`)}
      sx={{
        flexShrink: 0,
        width: 185,
        bgcolor: '#fff',
        border: '1px solid #e0e0e0',
        borderRadius: '8px',
        overflow: 'hidden',
        cursor: 'pointer',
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

      <Box sx={{ width: '100%', height: 165, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#fafafa', p: 1 }}>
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

      <Box sx={{ p: '10px 12px 12px' }}>
        <Typography sx={{
          fontSize: '13px', lineHeight: 1.4, mb: 0.5, color: '#191919',
          fontFamily: 'Arial, sans-serif', minHeight: 36,
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
        }}>
          {product.name}
        </Typography>
        {product.displayPrice != null && (
          <Typography sx={{ fontWeight: 700, fontSize: '14px', color: '#191919', fontFamily: 'Arial, sans-serif' }}>
            {fmt(product.displayPrice)}
          </Typography>
        )}
        {product.originalPrice != null && product.originalPrice !== product.displayPrice && (
          <Typography sx={{ fontSize: '12px', color: '#767676', textDecoration: 'line-through', fontFamily: 'Arial, sans-serif' }}>
            {fmt(product.originalPrice)}
          </Typography>
        )}
        <Typography sx={{ fontSize: '12px', color: '#191919', mt: 0.5, fontFamily: 'Arial, sans-serif' }}>
          Free shipping
        </Typography>
      </Box>
    </Box>
  );
}

// ─── Trending Tile ────────────────────────────────────────────────────────────
function TrendingTile({ label, img }) {
  return (
    <Box sx={{ flexShrink: 0, textAlign: 'center', cursor: 'pointer', width: { xs: 130, md: 'calc((100% - 96px) / 7)' } }}>
      <Box sx={{
        width: '100%', aspectRatio: '1/1', borderRadius: '12px', overflow: 'hidden',
        bgcolor: '#f3f3f3', mx: 'auto', mb: 1,
        transition: 'box-shadow 0.2s',
        '&:hover': { boxShadow: '0 4px 14px rgba(0,0,0,0.14)' },
      }}>
        <img
          src={img}
          alt={label}
          onError={(e) => { e.target.src = 'https://via.placeholder.com/130?text=' + encodeURIComponent(label); }}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </Box>
      <Typography sx={{ fontSize: '13px', fontFamily: 'Arial, sans-serif', color: label === 'Health and beauty' ? '#3665f3' : '#191919' }}>
        {label}
      </Typography>
    </Box>
  );
}

// ─── HomePage ─────────────────────────────────────────────────────────────────
export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const dealsRef = useRef(null);
  const timerRef = useRef(null);

  const userString = localStorage.getItem('user');
  const user = userString ? JSON.parse(userString) : null;

  // Load products
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetchProducts({ page: 1, size: 20 });
        if (res?.data) setProducts(res.data.items || []);
      } catch (e) {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // Auto-slide
  useEffect(() => {
    if (paused) { clearInterval(timerRef.current); return; }
    timerRef.current = setInterval(() => setSlideIdx((i) => (i + 1) % HERO_SLIDES.length), 5000);
    return () => clearInterval(timerRef.current);
  }, [paused]);

  const goSlide = useCallback((dir) => {
    setSlideIdx((i) => (i + dir + HERO_SLIDES.length) % HERO_SLIDES.length);
  }, []);

  const scrollDeals = (dir) => {
    if (dealsRef.current) dealsRef.current.scrollBy({ left: dir * 200, behavior: 'smooth' });
  };

  return (
    <Box sx={{ bgcolor: '#f7f7f7', minHeight: '100vh', fontFamily: 'Arial, sans-serif' }}>
      <UserNavbar />

      <Box sx={{ bgcolor: '#fff', pb: 6 }}>
        {/* ── 1. HERO CAROUSEL ──────────────────────────────────────────────── */}
        <Box sx={{ width: '100%', px: '5%', boxSizing: 'border-box', pt: 2 }}>
          {/* Fixed-height wrapper — all slides clip inside */}
          <Box sx={{ position: 'relative', height: { xs: 190, md: 260 }, borderRadius: '12px', overflow: 'hidden' }}>

            {HERO_SLIDES.map((s, idx) => {
              const active = idx === slideIdx;
              return (
                <Box
                  key={idx}
                  sx={{
                    position: 'absolute', inset: 0,
                    bgcolor: s.bg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: { xs: 3, md: 5 },
                    // Smooth fade + slide-in from right
                    opacity: active ? 1 : 0,
                    transform: active ? 'translateX(0px)' : 'translateX(40px)',
                    transition: 'opacity 0.55s ease, transform 0.55s ease',
                    pointerEvents: active ? 'auto' : 'none',
                    zIndex: active ? 1 : 0,
                  }}
                >
                  {/* Full photo bg (slide 3) */}
                  {s.type === 'fullphoto' && s.bgImg && (
                    <img src={s.bgImg} alt="" style={{
                      position: 'absolute', inset: 0, width: '100%', height: '100%',
                      objectFit: 'cover', opacity: 0.7, zIndex: 0,
                    }} />
                  )}

                  {/* Text */}
                  <Box sx={{ maxWidth: 370, zIndex: 2, position: 'relative' }}>
                    <Typography sx={{
                      fontWeight: 800,
                      fontSize: { xs: '1.1rem', md: '1.75rem' },
                      color: s.type === 'fullphoto' ? '#fff' : '#191919',
                      lineHeight: 1.2, mb: 1, fontFamily: 'Arial, sans-serif',
                    }}>
                      {s.title}
                    </Typography>
                    <Typography sx={{
                      fontSize: '13px',
                      color: s.type === 'fullphoto' ? 'rgba(255,255,255,0.85)' : '#191919',
                      mb: 2, fontFamily: 'Arial, sans-serif',
                    }}>
                      {s.subtitle}
                    </Typography>
                    <Button variant="contained" sx={{
                      bgcolor: s.btnLight ? '#fff' : '#191919',
                      color: s.btnLight ? '#191919' : '#fff',
                      borderRadius: '24px', textTransform: 'none', fontWeight: 700,
                      fontFamily: 'Arial, sans-serif', px: 3, py: '8px', fontSize: 14,
                      boxShadow: 'none',
                      '&:hover': { bgcolor: s.btnLight ? '#e8e8e8' : '#333' },
                    }}>
                      {s.btnLabel}
                    </Button>
                    {s.note && (
                      <Typography sx={{
                        fontSize: '11px', mt: 1.5, textDecoration: 'underline',
                        cursor: 'pointer', fontFamily: 'Arial, sans-serif',
                        color: s.type === 'fullphoto' ? 'rgba(255,255,255,0.7)' : '#333',
                      }}>
                        {s.note}
                      </Typography>
                    )}
                  </Box>

                  {/* Right side items */}
                  {s.type !== 'fullphoto' && s.items.length > 0 && (
                    <Box sx={{
                      display: { xs: 'none', md: 'flex' },
                      gap: s.type === 'products' ? '10px' : '18px',
                      alignItems: 'flex-end',
                      zIndex: 2, position: 'relative',
                    }}>
                      {s.items.map((item, ii) =>
                        s.type === 'products' ? (
                          /* Product card — fixed 100×190 */
                          <Box key={ii} sx={{
                            width: 100, height: 190, flexShrink: 0,
                            bgcolor: ii % 2 === 0 ? '#fff' : 'rgba(255,255,255,0.8)',
                            borderRadius: '10px', overflow: 'hidden',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                          }}>
                            <img src={item.img} alt=""
                              onError={(e) => { e.target.src = 'https://placehold.co/100x190?text=img'; }}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          </Box>
                        ) : (
                          /* Category tile — fixed 120×120 + label */
                          <Box key={ii} sx={{ textAlign: 'center', width: 120, flexShrink: 0 }}>
                            <Box sx={{
                              width: 120, height: 120, borderRadius: '10px', overflow: 'hidden',
                              bgcolor: 'rgba(255,255,255,0.2)', mb: '6px',
                              boxShadow: '0 3px 10px rgba(0,0,0,0.15)',
                            }}>
                              <img src={item.img} alt={item.label}
                                onError={(e) => { e.target.src = 'https://placehold.co/120?text=img'; }}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            </Box>
                            <Typography sx={{ fontWeight: 700, fontSize: '13px', color: '#191919', fontFamily: 'Arial, sans-serif' }}>
                              {item.label}
                            </Typography>
                          </Box>
                        )
                      )}
                    </Box>
                  )}
                </Box>
              );
            })}

            {/* Dots */}
            <Box sx={{ position: 'absolute', bottom: 12, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: '6px', zIndex: 10 }}>
              {HERO_SLIDES.map((_, i) => (
                <Box key={i} onClick={() => setSlideIdx(i)} sx={{
                  width: i === slideIdx ? 18 : 8, height: 8, borderRadius: '4px',
                  bgcolor: i === slideIdx
                    ? (HERO_SLIDES[i].type === 'fullphoto' ? '#fff' : '#191919')
                    : 'rgba(0,0,0,0.3)',
                  cursor: 'pointer',
                  transition: 'width 0.3s ease, background-color 0.3s ease',
                }} />
              ))}
            </Box>

            {/* ◀ ▶ ⏸ */}
            <Box sx={{ position: 'absolute', bottom: 8, right: 12, display: 'flex', gap: '6px', zIndex: 10 }}>
              {[
                { icon: <ChevronLeftIcon sx={{ fontSize: 18 }} />, fn: () => goSlide(-1) },
                { icon: <ChevronRightIcon sx={{ fontSize: 18 }} />, fn: () => goSlide(1) },
                { icon: paused ? <PlayIcon sx={{ fontSize: 16 }} /> : <PauseIcon sx={{ fontSize: 16 }} />, fn: () => setPaused(p => !p) },
              ].map((btn, i) => (
                <Box key={i} onClick={btn.fn} sx={{
                  width: 30, height: 30, borderRadius: '50%',
                  bgcolor: 'rgba(255,255,255,0.92)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', boxShadow: '0 1px 5px rgba(0,0,0,0.25)',
                  transition: 'background-color 0.2s',
                  '&:hover': { bgcolor: '#fff' },
                }}>
                  {btn.icon}
                </Box>
              ))}
            </Box>
          </Box>
        </Box>

        {/* ── 1.5 THE FUTURE IN YOUR HANDS ──────────────────────────────────── */}
        <Box sx={{ width: '100%', px: '5%', boxSizing: 'border-box', mt: 5 }}>
          <Typography sx={{ fontWeight: 700, fontSize: { xs: '20px', md: '24px' }, letterSpacing: '-0.5px', fontFamily: 'Arial, sans-serif', color: '#191919', mb: 2 }}>
            The future in your hands
          </Typography>
          <Box sx={{ display: 'flex', gap: '16px', overflowX: 'auto', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' }, pb: 1 }}>
            {FUTURE_ITEMS.map((item, idx) => (
              <Box key={idx} sx={{ flexShrink: 0, cursor: 'pointer', textAlign: 'center', width: { xs: 140, md: 'calc((100% - 96px) / 7)' } }}>
                <Box sx={{
                  width: '100%', aspectRatio: '1/1', borderRadius: '12px', overflow: 'hidden',
                  bgcolor: '#f3f3f3', mb: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'box-shadow 0.2s', p: 1,
                  '&:hover': { boxShadow: '0 4px 14px rgba(0,0,0,0.14)' },
                }}>
                  <img
                    src={item.img}
                    alt={item.label}
                    onError={(e) => { e.target.src = 'https://placehold.co/140?text=' + encodeURIComponent(item.label); }}
                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                  />
                </Box>
                <Typography sx={{ fontSize: '13px', fontFamily: 'Arial, sans-serif', color: '#191919' }}>
                  {item.label}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>

        {/* ── 2. TODAY'S DEALS ──────────────────────────────────────────────── */}
        <Box sx={{ width: '100%', px: '5%', boxSizing: 'border-box', mt: 4 }}>
          <Typography sx={{ fontWeight: 700, fontSize: { xs: '20px', md: '24px' }, letterSpacing: '-0.5px', fontFamily: 'Arial, sans-serif', color: '#191919' }}>
            Today's Deals
          </Typography>
          <Typography sx={{ fontSize: '13px', color: '#191919', fontFamily: 'Arial, sans-serif', mb: 2 }}>
            All with free shipping
          </Typography>

          <Box sx={{ position: 'relative' }}>
            <IconButton onClick={() => scrollDeals(-1)} sx={{
              position: 'absolute', left: -20, top: '50%', transform: 'translateY(-50%)',
              zIndex: 2, bgcolor: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
              width: 36, height: 36, '&:hover': { bgcolor: '#f5f5f5' },
            }}>
              <ChevronLeftIcon sx={{ fontSize: 22 }} />
            </IconButton>

            <Box ref={dealsRef} sx={{
              display: 'flex', gap: '12px', overflowX: 'auto', pb: 1,
              scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' },
            }}>
              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', width: '100%', py: 6 }}>
                  <CircularProgress />
                </Box>
              ) : products.length === 0 ? (
                <Typography sx={{ py: 4, color: '#767676', fontFamily: 'Arial, sans-serif' }}>Không có sản phẩm nào</Typography>
              ) : (
                products.map((p) => <DealCard key={p.id} product={p} />)
              )}
            </Box>

            <IconButton onClick={() => scrollDeals(1)} sx={{
              position: 'absolute', right: -20, top: '50%', transform: 'translateY(-50%)',
              zIndex: 2, bgcolor: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
              width: 36, height: 36, '&:hover': { bgcolor: '#f5f5f5' },
            }}>
              <ChevronRightIcon sx={{ fontSize: 22 }} />
            </IconButton>
          </Box>
        </Box>

        {/* ── 3. TRENDING ON EBAY ───────────────────────────────────────────── */}
        <Box sx={{ width: '100%', px: '5%', boxSizing: 'border-box', mt: 5 }}>
          <Typography sx={{ fontWeight: 700, fontSize: { xs: '20px', md: '24px' }, letterSpacing: '-0.5px', fontFamily: 'Arial, sans-serif', color: '#191919', mb: 2 }}>
            Trending on eBay
          </Typography>
          <Box sx={{ display: 'flex', gap: '16px', overflowX: 'auto', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' }, pb: 1 }}>
            {TRENDING_CATS.map((cat) => <TrendingTile key={cat.label} label={cat.label} img={cat.img} />)}
          </Box>
        </Box>

        {/* ── 4. PERSONALIZED BANNER ────────────────────────────────────────── */}
        <Box sx={{ width: '100%', px: '5%', boxSizing: 'border-box', mt: 5 }}>
          <Box sx={{
            borderRadius: '12px', overflow: 'hidden', position: 'relative',
            minHeight: 260, bgcolor: '#3a3a3a',
            display: 'flex', alignItems: 'center',
          }}>
            <img
              src="https://images.unsplash.com/photo-1445205170230-053b83016050?w=1280&q=80"
              alt=""
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.65 }}
            />
            <Box sx={{ position: 'relative', zIndex: 1, px: { xs: 3, md: 6 }, py: 4 }}>
              <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.4rem', md: '1.8rem' }, color: '#fff', fontFamily: 'Arial, sans-serif', mb: 1 }}>
                {user?.fullName || 'Bạn'}, save on your faves
              </Typography>
              <Typography sx={{ fontSize: '14px', color: 'rgba(255,255,255,0.88)', fontFamily: 'Arial, sans-serif', mb: 3 }}>
                From fashion to motors and everything in between, score a deal.
              </Typography>
              <Button variant="contained" sx={{
                bgcolor: '#fff', color: '#191919', borderRadius: '24px',
                textTransform: 'none', fontWeight: 700, fontFamily: 'Arial, sans-serif',
                px: 3, py: 1, fontSize: 14, boxShadow: 'none',
                '&:hover': { bgcolor: '#f0f0f0' },
              }}>
                Shop now
              </Button>
            </Box>
          </Box>
        </Box>

        {/* ── 5. PROMO STRIP ────────────────────────────────────────────────── */}
        <Box sx={{ width: '100%', px: '5%', boxSizing: 'border-box', mt: 3, mb: 4 }}>
          <Box sx={{
            bgcolor: '#f7f7f7', borderRadius: '12px', border: '1px solid #e0e0e0',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            px: { xs: 3, md: 5 }, py: 3,
          }}>
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: '20px', fontFamily: 'Arial, sans-serif', color: '#191919' }}>
                Revamp your ride inside and out
              </Typography>
              <Typography sx={{ fontSize: '13px', fontFamily: 'Arial, sans-serif', color: '#191919', mt: 0.5 }}>
                Get the right parts to keep your vehicle in{' '}
                <Box component="span" sx={{ color: '#3665f3', textDecoration: 'underline', cursor: 'pointer' }}>top form</Box>.
              </Typography>
            </Box>
            <Button variant="contained" sx={{
              bgcolor: '#191919', color: '#fff', borderRadius: '24px',
              textTransform: 'none', fontWeight: 700, fontFamily: 'Arial, sans-serif',
              px: 3, py: 1, fontSize: 14, boxShadow: 'none', flexShrink: 0,
              '&:hover': { bgcolor: '#333' },
            }}>
              Shop now
            </Button>
          </Box>
        </Box>
      </Box>

      <UserFooter />
      <FeedbackWidget />
    </Box>
  );
}