import { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container, Grid, Box, Typography, Button, TextField, Select, MenuItem,
  CircularProgress, Divider, IconButton, Link, Stack
} from '@mui/material';
import { FavoriteBorder, InfoOutlined, VerifiedUserOutlined, KeyboardArrowRight, CheckCircleOutline } from '@mui/icons-material';
import { toast } from 'sonner';
import requestApi from '../apis/apis';
import AuctionBidBox from "../components/auction/AuctionBidBox";
import { getAuctionDetail } from "../apis/auctionApi";
import UserNavbar from '../components/UserNavbar';
import UserFooter from '../components/UserFooter';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const scrollRef = useRef(null);
  const [product, setProduct] = useState(null);
  const [auction, setAuction] = useState(null);
  const [relatedItems, setRelatedItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [selectedImgIndex, setSelectedImgIndex] = useState(0);

  useEffect(() => {
    loadProductDetail();
    loadRelatedItems();
  }, [id]);

  const loadRelatedItems = async () => {
    try {
      const result = await requestApi('products/home?size=10', 'GET');
      if (result && result.data && result.data.data && result.data.data.items) {
        setRelatedItems(result.data.data.items);
      }
    } catch (error) {
      console.error('Error loading related items:', error);
    }
  };

  const loadProductDetail = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const result = await requestApi(`products/${id}`, 'GET');
      if (result && result.data) {
        const productData = result.data.data;
        setProduct(productData);

        if (productData.isAuction) {
          try {
            const auctionRes = await getAuctionDetail(id);
            if (auctionRes?.data?.data) {
              setAuction(auctionRes.data.data);
            }
          } catch (err) {
            console.error("Lỗi lấy thông tin đấu giá:", err);
          }
        }
      }
    } catch (error) {
      console.error('Error loading product detail:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async () => {
    try {
      if (!product || !product.productVariants || product.productVariants.length === 0) {
        toast.error('Sản phẩm này chưa có loại hàng để thêm vào giỏ.');
        return;
      }
      const defaultVariantId = product.productVariants[0].id;

      await requestApi('items', 'POST', {
        productVariantId: defaultVariantId,
        quantity: parseInt(quantity) || 1
      });
      window.dispatchEvent(new Event('cartUpdated'));
      toast.success('Thêm vào giỏ hàng thành công!');
    } catch (error) {
      console.error('Add to cart error:', error);
      const errorMessage = error.response?.data?.message || 'Không thể thêm vào giỏ hàng. Vui lòng đăng nhập và thử lại.';
      toast.error(errorMessage);
    }
  };

  const displayPrice = useMemo(() => {
    if (!product) return 0;
    if (product.isAuction) {
      return auction?.currentPrice ?? auction?.CurrentPrice ?? product.currentPrice ?? 0;
    }
    return product.salePrice > 0 ? product.salePrice : product.price;
  }, [product, auction]);

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  const vndPrice = useMemo(() => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(displayPrice * 24000);
  }, [displayPrice]);

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh"><CircularProgress size={60} /></Box>;
  if (!product) return <Container><Typography variant="h5" sx={{ mt: 5 }}>Không tìm thấy sản phẩm</Typography><Button onClick={() => navigate('/')}>Về trang chủ</Button></Container>;

  const hasVariants = product.productVariants && product.productVariants.length > 0;
  const firstVariantName = hasVariants ? product.productVariants[0].color || product.productVariants[0].size || 'Standard' : '';

  const productImages = product.images ? product.images.split('|').map(url => {
    if (url.startsWith('http')) return url;
    return `/${url.replace(/^\/+/, '')}`;
  }) : [];

  const displayMainImage = productImages.length > 0 ? productImages[selectedImgIndex] : 'https://picsum.photos/seed/nopic/400/400';

  const renderRelatedItems = () => {
    const getImageUrl = (url) => {
      if (!url) return 'https://picsum.photos/seed/ebayrel/200/200';
      const firstUrl = url.split('|')[0];
      if (firstUrl.startsWith('http')) return firstUrl;
      return `/${firstUrl.replace(/^\/+/, '')}`;
    };

    const itemsToRender = relatedItems.length > 0 ? relatedItems.map(item => ({ ...item, displayImage: getImageUrl(item.thumbnail || item.img) })) : Array(5).fill({
      name: 'Similar Product Style',
      displayPrice: 320,
      displayImage: productImages.length > 0 ? productImages[0] : 'https://picsum.photos/seed/ebayrel/200/200'
    });

    return itemsToRender;
  };

  const scrollRelated = (offset) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  return (
    <>
      <UserNavbar />
      <Box sx={{ bgcolor: '#f7f7f7', minHeight: '100vh', pb: 8, fontFamily: '"Market Sans", Arial, sans-serif' }}>

        {/* Top Header Placeholder (simulating page top) */}
        <Box sx={{ bgcolor: '#fff', borderBottom: '1px solid #e5e5e5', py: 1, px: '5%', mb: 3 }}>
          <Typography variant="body2" sx={{ color: '#707070', fontSize: '12px' }}>
            <Link href="/" underline="hover" color="inherit">Home</Link> &gt; <Link href="#" underline="hover" color="inherit">{product.categoryName || 'Category'}</Link> &gt; {product.name}
          </Typography>
        </Box>

        <Container maxWidth={false} sx={{ px: '5%' }}>
          <Box sx={{ bgcolor: '#fff', borderRadius: '8px', p: 3, boxShadow: '0 1px 2px rgba(0,0,0,0.05)', mb: 4 }}>
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 4 }}>

              {/* LEFT COLUMN: Images */}
              <Box sx={{ flex: 1, display: 'flex', gap: 2 }}>
                {/* THUMBNAILS (Far Left) */}
                <Box sx={{ width: '60px', flexShrink: 0, display: { xs: 'none', md: 'block' } }}>
                  <Stack spacing={2}>
                    {productImages.length > 0 ? productImages.map((imgUrl, idx) => (
                      <Box key={idx} onClick={() => setSelectedImgIndex(idx)} sx={{ width: '60px', height: '60px', borderRadius: '8px', border: idx === selectedImgIndex ? '2px solid #3665f3' : '1px solid #e5e5e5', overflow: 'hidden', cursor: 'pointer' }}>
                        <Box component="img" src={imgUrl} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </Box>
                    )) : [1, 2, 3, 4, 5].map((_, idx) => (
                      <Box key={idx} sx={{ width: '60px', height: '60px', borderRadius: '8px', border: idx === 0 ? '2px solid #3665f3' : '1px solid #e5e5e5', overflow: 'hidden', cursor: 'pointer' }}>
                        <Box component="img" src={`https://picsum.photos/seed/${idx}/60`} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </Box>
                    ))}
                  </Stack>
                </Box>

                {/* Main Image */}
                <Box sx={{ flex: 1 }}>
                  <Box sx={{
                    width: '100%',
                    height: { xs: '300px', sm: '400px', md: '500px' },
                    bgcolor: '#f5f5f5',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    border: '1px solid #e5e5e5'
                  }}>
                    <Box
                      component="img"
                      src={displayMainImage}
                      alt={product.name}
                      sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  </Box>
                </Box>
              </Box>

              {/* RIGHT COLUMN: Product Details */}
              <Box sx={{ flex: 1.2, minWidth: { md: '45%' } }}>

                <Typography variant="h5" sx={{ fontWeight: 700, color: '#191919', mb: 1, fontSize: '1.5rem', lineHeight: 1.3 }}>
                  {product.name}
                </Typography>

                <Typography variant="body2" sx={{ color: '#707070', mb: 2 }}>
                  Official Store | Free Returns | Free Shipping
                </Typography>

                {/* Seller Info summary */}
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, pb: 2, borderBottom: '1px solid #e5e5e5' }}>
                  <Box sx={{ width: 40, height: 40, bgcolor: '#191919', color: '#fff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', mr: 1.5 }}>
                    <Typography variant="caption" sx={{ fontWeight: 'bold' }}>{product.storeName?.[0] || 'S'}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: '#191919', display: 'flex', alignItems: 'center' }}>
                      {product.storeName || "Global Store"} <Typography component="span" sx={{ color: '#707070', ml: 0.5 }}>({product.storeFollowers || 144529})</Typography>
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#707070' }}>
                      {product.storeRating || '98.6'}% positive • <Link href="#" underline="hover" color="inherit">Seller's other items</Link> • <Link href="#" underline="hover" color="inherit">Message seller</Link>
                    </Typography>
                    {product.storeAddress && (
                      <Typography variant="caption" sx={{ color: '#707070', display: 'block', mt: 0.5 }}>
                        Location: {product.storeAddress}
                      </Typography>
                    )}
                  </Box>
                </Box>

                {/* Price Block */}
                <Box sx={{ mb: 3 }}>
                  <Typography variant="h4" sx={{ fontWeight: 700, color: '#191919' }}>
                    {formatPrice(displayPrice)}
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#707070', mb: 0.5 }}>
                    Approximately {vndPrice}
                  </Typography>
                  {product.salePrice > 0 && !product.isAuction && (
                    <Typography variant="body2" sx={{ color: '#707070' }}>
                      List price: <Typography component="span" sx={{ textDecoration: 'line-through' }}>{formatPrice(product.price)}</Typography> <Link href="#" underline="always" sx={{ color: '#707070', ml: 1 }}>Price details</Link>
                    </Typography>
                  )}
                </Box>

                {/* Condition */}
                <Box sx={{ display: 'flex', mb: 2 }}>
                  <Typography variant="body2" sx={{ width: '100px', flexShrink: 0, color: '#191919', fontWeight: 600 }}>Condition:</Typography>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: '#191919', display: 'flex', alignItems: 'center' }}>
                      {product.stockQuantity > 0 ? "New - With Tags" : "Certified - Refurbished"} <IconButton size="small" sx={{ p: 0, ml: 0.5 }}><InfoOutlined sx={{ fontSize: 16 }} /></IconButton>
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#707070', fontStyle: 'italic', display: 'block', mt: 0.5, lineHeight: 1.4 }}>
                      "{product.description ? product.description.substring(0, 100) + '...' : 'Item is in pristine condition...'} <Link href="#" underline="always" sx={{ color: '#191919', fontStyle: 'normal' }}>Read more</Link>"
                    </Typography>
                  </Box>
                </Box>

                {/* Variant Dropdown */}
                {hasVariants && (
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                    <Typography variant="body2" sx={{ width: '100px', flexShrink: 0, color: '#191919' }}>Options:</Typography>
                    <Select
                      size="small"
                      value={firstVariantName}
                      sx={{ width: '250px', borderRadius: '8px' }}
                    >
                      <MenuItem value={firstVariantName}>{firstVariantName}</MenuItem>
                    </Select>
                  </Box>
                )}

                {/* Quantity */}
                {!product.isAuction && (
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                    <Typography variant="body2" sx={{ width: '100px', flexShrink: 0, color: '#191919' }}>Quantity:</Typography>
                    <TextField
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      inputProps={{ min: 1, max: product.stockQuantity || 10, style: { padding: '6px 14px', width: '50px', textAlign: 'center' } }}
                      sx={{
                        '& .MuiOutlinedInput-root': { borderRadius: '8px' }
                      }}
                    />
                    {product.soldQuantity > 0 && (
                      <Typography variant="body2" sx={{ color: '#dd1e31', ml: 2, fontWeight: 600 }}>
                        {product.soldQuantity.toLocaleString()} sold
                      </Typography>
                    )}
                  </Box>
                )}

                {/* Actions */}
                <Box sx={{ mt: 2, display: 'flex', gap: 2, flexDirection: 'column', maxWidth: '400px' }}>
                  {product.isAuction ? (
                    <AuctionBidBox product={product} onAuctionChange={setAuction} />
                  ) : (
                    <>
                      <Button
                        variant="contained"
                        onClick={handleAddToCart}
                        disabled={product.stockQuantity === 0}
                        sx={{
                          bgcolor: product.stockQuantity === 0 ? '#e5e5e5' : '#3665f3',
                          color: product.stockQuantity === 0 ? '#707070' : '#fff',
                          borderRadius: '30px', py: 1.5,
                          textTransform: 'none', fontWeight: 600, fontSize: '16px', boxShadow: 'none',
                          '&:hover': { bgcolor: product.stockQuantity === 0 ? '#e5e5e5' : '#2b50c5', boxShadow: 'none' }
                        }}
                      >
                        {product.stockQuantity === 0 ? 'Not Available' : 'Buy It Now'}
                      </Button>
                      <Button
                        variant="outlined"
                        onClick={handleAddToCart}
                        disabled={product.stockQuantity === 0}
                        sx={{
                          borderRadius: '30px', py: 1.5, textTransform: 'none', fontWeight: 600,
                          fontSize: '16px',
                          borderColor: product.stockQuantity === 0 ? '#e5e5e5' : '#3665f3',
                          color: product.stockQuantity === 0 ? '#707070' : '#3665f3',
                          '&:hover': { bgcolor: 'rgba(54,101,243,0.04)', borderColor: '#3665f3' }
                        }}
                      >
                        {product.stockQuantity === 0 ? 'Out of Stock' : 'Add to cart'}
                      </Button>
                      <Button
                        variant="outlined"
                        startIcon={<FavoriteBorder />}
                        sx={{
                          borderRadius: '30px', py: 1.5, textTransform: 'none', fontWeight: 600,
                          fontSize: '16px', borderColor: '#c7c7c7', color: '#3665f3',
                          '&:hover': { bgcolor: 'rgba(54,101,243,0.04)', borderColor: '#c7c7c7' }
                        }}
                      >
                        Add to Watchlist
                      </Button>
                    </>
                  )}
                </Box>

                <Divider sx={{ my: 3 }} />

                {/* Informational specs block */}
                <Box sx={{ mb: 3 }}>
                  <Grid container spacing={1}>
                    <Grid item xs={3}><Typography variant="body2" color="#191919">Shipping:</Typography></Grid>
                    <Grid item xs={9}>
                      <Typography variant="body2" color="#191919">
                        May not ship to Vietnam. Read item description or <Link href="#" underline="always" color="inherit">contact seller</Link> for shipping options. <Link href="#" underline="always" color="inherit">See details</Link>
                      </Typography>
                      <Typography variant="caption" color="#707070">Located in: US, United States</Typography>
                    </Grid>

                    <Grid item xs={3}><Typography variant="body2" color="#191919" sx={{ mt: 1 }}>Delivery:</Typography></Grid>
                    <Grid item xs={9}>
                      <Typography variant="body2" color="#191919" sx={{ mt: 1 }}>Varies</Typography>
                    </Grid>

                    <Grid item xs={3}><Typography variant="body2" color="#191919" sx={{ mt: 1 }}>Returns:</Typography></Grid>
                    <Grid item xs={9}>
                      <Typography variant="body2" color="#191919" sx={{ mt: 1 }}>
                        Seller does not accept returns. <Link href="#" underline="always" color="inherit">See details</Link>
                      </Typography>
                    </Grid>

                    <Grid item xs={3}><Typography variant="body2" color="#191919" sx={{ mt: 1 }}>Payments:</Typography></Grid>
                    <Grid item xs={9}>
                      <Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap' }}>
                        <Box component="img" src="https://upload.wikimedia.org/wikipedia/commons/b/b5/PayPal.svg" sx={{ height: 16 }} alt="PayPal" />
                        <Box component="img" src="https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg" sx={{ height: 16 }} alt="Apple Pay" />
                        <Box component="img" src="https://upload.wikimedia.org/wikipedia/commons/5/5e/Visa_Inc._logo.svg" sx={{ height: 16 }} alt="Visa" />
                        <Box component="img" src="https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg" sx={{ height: 16 }} alt="MasterCard" />
                      </Box>
                    </Grid>
                  </Grid>
                </Box>

                {/* Confidence Block */}
                <Box sx={{ bgcolor: '#f8f8f8', p: 2, borderRadius: '8px' }}>
                  <Typography variant="body1" sx={{ fontWeight: 700, mb: 1, color: '#191919' }}>Shop with confidence</Typography>

                  <Box sx={{ display: 'flex', mt: 1 }}>
                    <VerifiedUserOutlined sx={{ mr: 1, color: '#191919' }} />
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: '#191919' }}>Direct from Store</Typography>
                      <Typography variant="caption" sx={{ color: '#707070' }}>Item sold directly by the brand.</Typography>
                    </Box>
                  </Box>

                  <Box sx={{ display: 'flex', mt: 2 }}>
                    <CheckCircleOutline sx={{ mr: 1, color: '#191919' }} />
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: '#191919' }}>eBay Money Back Guarantee</Typography>
                      <Typography variant="caption" sx={{ color: '#707070' }}>Get the item you ordered or your money back. <Link href="#" underline="always" color="inherit">Learn more</Link></Typography>
                    </Box>
                  </Box>
                </Box>

              </Box>
            </Box>
          </Box>

          {/* Explore Related Items */}
          <Box sx={{ mb: 4, pt: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 700, color: '#191919' }}>Explore related items</Typography>
                <Typography variant="body2" sx={{ color: '#707070' }}>Sponsored</Typography>
              </Box>
              <Link href="#" underline="always" sx={{ color: '#191919', fontWeight: 600, fontSize: '14px' }}>See all</Link>
            </Box>
            <Box sx={{ position: 'relative' }}>
              <IconButton
                onClick={() => scrollRelated(-400)}
                sx={{ position: 'absolute', left: -24, top: '40%', transform: 'translateY(-50%)', zIndex: 2, bgcolor: '#fff', boxShadow: '0 2px 6px rgba(0,0,0,0.15)', border: '1px solid #e5e5e5', '&:hover': { bgcolor: '#f5f5f5' }, width: 48, height: 48 }}
              >
                <KeyboardArrowRight sx={{ transform: 'rotate(180deg)' }} />
              </IconButton>

              <Box ref={scrollRef} sx={{ display: 'flex', overflowX: 'auto', gap: 2, pb: 2, '&::-webkit-scrollbar': { display: 'none' }, scrollBehavior: 'smooth' }}>
                {renderRelatedItems().map((item, idx) => (
                  <Box key={idx} sx={{ minWidth: '220px', maxWidth: '220px', cursor: 'pointer', '&:hover img': { opacity: 0.9 } }} onClick={() => navigate(`/product/${item.id || '#'}`)}>
                    <Box sx={{ width: '100%', height: '220px', border: '1px solid #e5e5e5', borderRadius: '12px', mb: 1.5, overflow: 'hidden', bgcolor: '#fff' }}>
                      <Box component="img" src={item.displayImage} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </Box>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: '#191919', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '40px' }}>
                      {item.name}
                    </Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700, color: '#191919', mt: 0.5 }}>
                      {formatPrice(item.displayPrice || 0)}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#707070', display: 'block', mt: 0.5 }}>Free delivery</Typography>
                  </Box>
                ))}
              </Box>

              <IconButton
                onClick={() => scrollRelated(400)}
                sx={{ position: 'absolute', right: -24, top: '40%', transform: 'translateY(-50%)', zIndex: 2, bgcolor: '#fff', boxShadow: '0 2px 6px rgba(0,0,0,0.15)', border: '1px solid #e5e5e5', '&:hover': { bgcolor: '#f5f5f5' }, width: 48, height: 48 }}
              >
                <KeyboardArrowRight />
              </IconButton>
            </Box>
          </Box>

          {/* About this item */}
          <Box sx={{ bgcolor: '#fff', borderRadius: '8px', p: 3, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
            <Box sx={{ borderBottom: '1px solid #e5e5e5', pb: 1, mb: 3 }}>
              <Typography variant="subtitle1" sx={{ color: '#3665f3', fontWeight: 700, display: 'inline-block', borderBottom: '3px solid #3665f3', pb: 1 }}>
                About this item
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
              <Typography variant="body2" color="#707070">Seller assumes all responsibility for this listing.</Typography>
              <Typography variant="body2" color="#191919">eBay item number: <Typography component="span" fontWeight="600">{product.id || '27711167470'}</Typography></Typography>
            </Box>

            <Typography variant="h5" sx={{ fontWeight: 700, color: '#191919', mb: 3 }}>Item specifics</Typography>

            <Grid container spacing={2} sx={{ mb: 4 }}>
              {[
                { label: 'Condition', value: product.condition || (product.stockQuantity > 0 ? 'New - With Tags' : 'Certified - Refurbished') },
                { label: 'Brand', value: product.brand || 'Dyson' },
                { label: 'Type', value: product.categoryName || 'Product Type' },
                { label: 'Model', value: product.model || 'Standard' },
                { label: 'Features', value: product.features || 'Various features included' },
                { label: 'Material', value: product.material || 'Standard Material' },
                { label: 'Dimensions', value: product.dimensions || '24.9 in x 8.7 in x 6 in' },
                { label: 'Power Source', value: product.powerSource || 'Electric' },
                { label: 'Voltage', value: product.voltage || '120 volts' },
                { label: 'Item Weight', value: product.weight || '8.99 lbs' },
                { label: 'Item Width', value: product.width || '7.5 in' },
                { label: 'MPN', value: product.mpn || 'AM09-02' }
              ].map((spec, i) => (
                <Grid item xs={12} md={6} key={i}>
                  <Box sx={{ display: 'flex', gap: 2 }}>
                    <Typography variant="body2" sx={{ color: '#707070', flex: '0 0 30%', maxWidth: '150px' }}>
                      {spec.label}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#191919', fontWeight: 600, flex: 1 }}>
                      {spec.value}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>

            <Divider sx={{ my: 4 }} />

            {/* Specifications and In the Box (from Image 2) */}
            <Box sx={{ mb: 4 }}>
              <Typography variant="h6" sx={{ color: '#191919', mb: 4, fontWeight: 400 }}>Specifications</Typography>

              <Grid container spacing={4} sx={{ mb: 4 }}>
                {[
                  { lbl: 'Weight', val: product.weight ? `${product.weight}lbs` : '13.18lbs' },
                  { lbl: 'Total height', val: product.dimensions ? product.dimensions.split('x')[0] : '23.42in' },
                  { lbl: 'Cordlength', val: '5.9ft' },
                  { lbl: 'Colourway', val: product.productVariants?.[0]?.color || 'Iron/Silver' },
                  { lbl: 'Base diameter with plate', val: '8.03in' },
                ].map((spec, idx) => (
                  <Grid item xs={12} sm={6} md={3} key={idx} sx={{ borderBottom: '1px solid #e5e5e5', pb: 1, mb: 2 }}>
                    <Typography variant="caption" sx={{ color: '#191919', fontWeight: 700, display: 'block', mb: 1 }}>{spec.lbl}</Typography>
                    <Typography variant="h6" sx={{ color: '#191919', fontWeight: 400 }}>{spec.val}</Typography>
                  </Grid>
                ))}
              </Grid>

              <Box sx={{ bgcolor: '#fbfbfb', p: 4, borderRadius: '8px' }}>
                <Typography variant="h6" sx={{ color: '#191919', mb: 3, fontWeight: 400 }}>In the box</Typography>
                <Box sx={{ width: '120px', textAlign: 'center' }}>
                  <Box sx={{ width: '100px', height: '100px', bgcolor: '#fff', border: '1px solid #e5e5e5', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 1, mx: 'auto' }}>
                    <Box component="img" src="https://picsum.photos/seed/remote/60/100" sx={{ height: '80%' }} />
                  </Box>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: '#191919' }}>Remote Control</Typography>
                </Box>
              </Box>
            </Box>

            <Divider sx={{ my: 4 }} />

            <Typography variant="h5" sx={{ fontWeight: 700, color: '#191919', mb: 3 }}>Item description from the seller</Typography>
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 4 }}>
              <Box sx={{ flex: 1 }}>
                <Box component="img" src={productImages.length > 0 ? productImages[0] : 'https://picsum.photos/400/400'} sx={{ width: '100%', maxWidth: '300px', mx: 'auto', display: 'block' }} />
              </Box>
              <Box sx={{ flex: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#191919', mb: 2 }}>
                  {product.name} | Refurbished
                </Typography>
                <Typography variant="body2" sx={{ color: '#191919', mb: 3, lineHeight: 1.6 }}>
                  {product.description || "Air Multiplier technology amplifies the surrounding air, providing an uninterrupted stream of smooth airflow. Effective heating and personal cooling all year round."}
                </Typography>
                <Box>
                  <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', mb: 1, fontWeight: 600 }}><VerifiedUserOutlined sx={{ mr: 1, fontSize: 20 }} /> Free delivery</Typography>
                  <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', mb: 1, fontWeight: 600 }}><VerifiedUserOutlined sx={{ mr: 1, fontSize: 20 }} /> Free Returns</Typography>
                  <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', mb: 1, fontWeight: 600 }}><VerifiedUserOutlined sx={{ mr: 1, fontSize: 20 }} /> Money Back Guarantee</Typography>
                </Box>
              </Box>
            </Box>

            <Divider sx={{ my: 5 }} />

            {/* Seller Profile & Feedback Section */}
            <Grid container spacing={6}>
              {/* About this seller (Left Column) */}
              <Grid item xs={12} md={4}>
                <Typography variant="h5" sx={{ fontWeight: 700, color: '#191919', mb: 3 }}>About this seller</Typography>

                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Box sx={{ width: 64, height: 64, bgcolor: '#191919', color: '#fff', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', mr: 2 }}>
                    {product.storeAvatarUrl ? <Box component="img" src={product.storeAvatarUrl} sx={{ width: '100%', height: '100%', borderRadius: '16px', objectFit: 'cover' }} /> : <Typography variant="h4" sx={{ fontWeight: 700 }}>{product.storeName?.[0] || 'D'}</Typography>}
                  </Box>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, color: '#191919' }}>
                      {product.storeName || 'dysonofficial'}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#707070' }}>
                      {product.storeIsTopRated ? '98.6% positive feedback' : '100% positive'} • 1.2M items sold
                    </Typography>
                  </Box>
                </Box>

                <Typography variant="body2" sx={{ color: '#707070', mb: 3, display: 'flex', alignItems: 'center' }}>
                  📅 Joined Oct 2016
                </Typography>

                <Stack spacing={1} sx={{ mb: 4 }}>
                  <Button variant="contained" sx={{ bgcolor: '#3665f3', color: '#fff', borderRadius: '30px', py: 1, textTransform: 'none', fontWeight: 600, boxShadow: 'none', '&:hover': { bgcolor: '#2b50c5' } }}>Visit store</Button>
                  <Button variant="outlined" sx={{ borderRadius: '30px', py: 1, textTransform: 'none', fontWeight: 600, borderColor: '#3665f3', color: '#3665f3', '&:hover': { bgcolor: 'rgba(54,101,243,0.04)' } }}>Message seller</Button>
                  <Button variant="outlined" startIcon={<FavoriteBorder />} sx={{ borderRadius: '30px', py: 1, textTransform: 'none', fontWeight: 600, borderColor: '#3665f3', color: '#3665f3', '&:hover': { bgcolor: 'rgba(54,101,243,0.04)' } }}>Save seller</Button>
                </Stack>

                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Detailed seller ratings</Typography>
                {['Accurate description', 'Reasonable shipping cost', 'Shipping speed', 'Communication'].map((ratingLine, idx) => (
                  <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Typography variant="body2" color="#191919">{ratingLine}</Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Box sx={{ width: '60px', height: '4px', bgcolor: '#191919' }} />
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{4.7 + (idx * 0.1)}</Typography>
                    </Box>
                  </Box>
                ))}
                <Typography variant="caption" sx={{ color: '#707070', display: 'block', mt: 1, fontStyle: 'italic' }}>Average for the last 12 months</Typography>

                <Box sx={{ mt: 4 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>Popular categories from this store</Typography>
                    <Link href="#" underline="always" sx={{ color: '#191919', fontWeight: 600, fontSize: '14px' }}>See all</Link>
                  </Box>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {['Cordless Vacuums', 'Corded Vacuums', 'Hair Care', 'Air Treatment', 'Refurbished', 'New', 'Other'].map((cat, i) => (
                      <Box key={i} sx={{ bgcolor: '#f5f5f5', borderRadius: '20px', px: 2, py: 0.5 }}>
                        <Typography variant="body2" sx={{ color: '#191919' }}>{cat}</Typography>
                      </Box>
                    ))}
                  </Box>
                </Box>
              </Grid>

              {/* Seller feedback (Right Column) */}
              <Grid item xs={12} md={8}>
                <Typography variant="h5" sx={{ fontWeight: 700, color: '#191919', mb: 3 }}>Seller feedback (160,460)</Typography>

                <Box sx={{ display: 'flex', gap: 3, mb: 3, borderBottom: '1px solid #e5e5e5', pb: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: '#191919', borderBottom: '2px solid #191919', pb: 1, cursor: 'pointer' }}>This item (692)</Typography>
                  <Typography variant="body2" sx={{ color: '#707070', pb: 1, cursor: 'pointer' }}>All items (160,460)</Typography>
                </Box>

                <Box sx={{ display: 'flex', gap: 2, mb: 4, flexWrap: 'wrap' }}>
                  <Button variant="outlined" size="small" endIcon={<KeyboardArrowRight sx={{ transform: 'rotate(90deg)' }} />} sx={{ borderRadius: '20px', textTransform: 'none', color: '#191919', borderColor: '#707070' }}>Filter: All ratings</Button>
                  {['Condition', 'Satisfaction', 'Usage', 'Value', 'Quality', 'Appearance'].map((lbl, idx) => (
                    <Typography key={idx} variant="body2" sx={{ color: '#191919', mt: 0.5, cursor: 'pointer' }}>{lbl}</Typography>
                  ))}
                </Box>

                {/* Reviews List */}
                <Stack spacing={4}>
                  {[
                    { user: 'i***m (340)', time: 'Past month', txt: 'So glad I don\'t always go by negative reviews. I was concerned after reading one so I contacted them before purchasing. They quickly responded... Though this is refurbished, it looks brand new. Not even a scratch & so far it works beautifully.' },
                    { user: 'a***o (27)', time: 'Past month', txt: 'The unit looks in excellent condition. It arrived as expected and although refurbished looks brand new it comes with a 6 month dyson warranty and a 2 year ebay guarantee. I tested on the heat mode and was surprised that I was able to feel the warm air across the room. It is very quiet. So far I am very pleased with this unit' },
                    { user: '8***a (174)', time: 'Past month', txt: 'Refurbished Dyson AM09 heater & fan is outstanding. The directions require a magnifier to read - yet the remote and quality - appearance - value & condition are outstanding. TY' },
                    { user: 'd***n (93)', time: 'Past month', txt: 'So far im impressed. The heating functions fast. The cooling is good so far. The one drawback on high setting it is still significantly loud. Overall im happy and the price was right.' }
                  ].map((review, rIdx) => (
                    <Box key={rIdx}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          <Box sx={{ width: 16, height: 16, borderRadius: '50%', bgcolor: '#4caf50', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', mr: 1, fontSize: '12px' }}>+</Box>
                          <Typography variant="body2" sx={{ color: '#707070' }}>{review.user} • {review.time}</Typography>
                        </Box>
                        <Typography variant="caption" sx={{ color: '#707070' }}>Verified purchase</Typography>
                      </Box>
                      <Typography variant="body2" sx={{ color: '#191919', lineHeight: 1.5 }}>
                        {review.txt}
                      </Typography>
                    </Box>
                  ))}
                </Stack>

                <Button variant="outlined" sx={{ mt: 4, borderRadius: '30px', px: 4, py: 1, textTransform: 'none', fontWeight: 600, borderColor: '#3665f3', color: '#3665f3', '&:hover': { bgcolor: 'rgba(54,101,243,0.04)' } }}>See all feedback</Button>
              </Grid>
            </Grid>

            <Divider sx={{ my: 5 }} />

            {/* Bottom Banner Hub */}
            <Box sx={{ bgcolor: '#f4f4f4', p: 4, borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', textAlign: 'center' }}>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#191919', mb: 1 }}>See our range of Dyson Products</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, color: '#191919', mb: 4, display: 'flex', alignItems: 'center', cursor: 'pointer' }}><Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, borderRadius: '50%', bgcolor: '#191919', color: '#fff', mr: 1, pb: 0.1 }}>➔</Box> Visit the Dyson Hub</Typography>
              <Box component="img" src="https://picsum.photos/seed/dysonbanner/800/200" sx={{ width: '100%', maxWidth: '800px', height: '200px', objectFit: 'cover', borderRadius: '8px' }} />
            </Box>
          </Box>
        </Container>
      </Box>
      <UserFooter />
    </>
  );
}
