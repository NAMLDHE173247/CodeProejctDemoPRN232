import { useState } from 'react';
import {
  Paper,
  Typography,
  TextField,
  Button,
  Divider,
  Box,
  Alert,
  Stepper,
  Step,
  StepLabel,
  Grid,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  FormLabel,
} from '@mui/material';
import { Save as SaveIcon, Publish as PublishIcon } from '@mui/icons-material';
import { ImageUpload } from './ImageUpload';
import { CategorySelector } from './CategorySelector';
import { ProductVariants } from './ProductVariants';
import { ProhibitedItems } from './ProhibitedItems';
import { useNavigate } from 'react-router-dom';
import { createProduct } from '../../apis/productApi';
import { createAuction } from '../../apis/auctionApi';

const FORBIDDEN_KEYWORDS = ['fake', 'replica', 'counterfeit', 'copy', 'illegal', 'weapon', 'drug', 'dmm', 'scam', 'lừa đảo', 'hack', 'crack', 'xxx', 'sex', 'blood', 'cam'];

export function ProductUploadForm() {
  const [activeStep, setActiveStep] = useState(0);
  const navigate = useNavigate();
  const [sellType, setSellType] = useState('regular'); // 'regular' or 'auction'

  const steps = [
    'Thông tin cơ bản',
    'Hình ảnh & Video',
    sellType === 'auction' ? 'Thông tin đấu giá' : 'Phân loại hàng',
    'Thông tin chi tiết',
  ];

  const [formData, setFormData] = useState({
    productName: '',
    category: '',
    tags: '',
    description: '',
    weight: '',
    images: [],
    variants: [],
    price: '',
    stockQuantity: '',
    // Auction fields
    startPrice: '',
    stepPrice: '',
    startTime: '',
    endTime: '',
  });

  const [errors, setErrors] = useState([]);

  const validateForm = () => {
    const newErrors = [];

    if (!formData.productName.trim()) {
      newErrors.push('Tên sản phẩm là bắt buộc');
    }

    if (formData.images.length === 0) {
      newErrors.push('Cần tối thiểu 1 hình ảnh sản phẩm');
    }

    if (!formData.category) {
      newErrors.push('Vui lòng chọn danh mục sản phẩm');
    }

    if (!formData.description.trim()) {
      newErrors.push('Mô tả sản phẩm là bắt buộc');
    }

    if (!formData.weight || formData.weight <= 0) {
      newErrors.push('Trọng lượng sản phẩm không hợp lệ');
    }

    if (sellType === 'regular') {
      if (formData.variants.length === 0) {
        if (!formData.price || formData.price <= 0) newErrors.push('Vui lòng nhập giá cơ bản hoặc thêm phân loại hàng');
        if (!formData.stockQuantity || formData.stockQuantity <= 0) newErrors.push('Vui lòng nhập số lượng kho hoặc thêm phân loại hàng');
      }
    }

    if (sellType === 'auction') {
      if (!formData.startPrice || formData.startPrice <= 0) newErrors.push('Giá khởi điểm không hợp lệ');
      if (!formData.stepPrice || formData.stepPrice <= 0) newErrors.push('Bước giá không hợp lệ');
      if (!formData.startTime) newErrors.push('Thời gian bắt đầu là bắt buộc');
      if (!formData.endTime) newErrors.push('Thời gian kết thúc là bắt buộc');
      if (new Date(formData.startTime) >= new Date(formData.endTime)) {
        newErrors.push('Thời gian kết thúc phải lớn hơn thời gian bắt đầu');
      }
    }

    // Kiểm tra từ khóa cấm (Chỉ cảnh báo, không chặn)
    const allText = `${formData.productName} ${formData.description} ${formData.tags}`.toLowerCase();
    const forbiddenFound = FORBIDDEN_KEYWORDS.filter(kw => allText.includes(kw));
    if (forbiddenFound.length > 0) {
      console.warn(`Phát hiện từ khóa vi phạm: ${forbiddenFound.join(', ')}`);
      // Chúng ta cho phép qua, Backend sẽ xử lý status Banned
    }

    setErrors(newErrors);
    return newErrors.length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    // TODO: Get real StoreId and BranchId from authentication context (Mocked for now)
    const storeId = 1; // Replace with actual seller's store id
    const branchId = 1;

    // Removed manual headers as requestApi already attaches 'Authorization' header

    try {
      if (sellType === 'regular') {
        // Nếu không có variant nào, tạo một variant mặc định để có thể thêm vào giỏ hàng
        const variants = formData.variants.length > 0
          ? formData.variants.map(v => ({
            Name: v.name || "Phan loại",
            Price: parseFloat(v.price),
            Quantity: parseInt(v.stock)
          }))
          : [{
            Name: "Mặc định",
            Price: parseFloat(formData.price),
            Quantity: parseInt(formData.stockQuantity)
          }];

        const payload = {
          Name: formData.productName,
          Description: formData.description,
          Tags: formData.tags.trim() || "Mới",
          CategoryId: parseInt(formData.category) || 1,
          StoreId: storeId,
          BranchId: branchId,
          Images: formData.images.join('|'),
          Price: parseFloat(formData.price) || (variants.length > 0 ? variants[0].Price : 0),
          StockQuantity: formData.variants.length > 0
            ? formData.variants.reduce((acc, v) => acc + parseInt(v.stock), 0)
            : parseInt(formData.stockQuantity),
          Weight: parseFloat(formData.weight),
          IsAuction: false,
          AuctionTime: null,
          Variants: variants
        };
        await createProduct(payload);
        alert('Sản phẩm thường đã được thêm thành công và chờ duyệt!');
      } else {
        const payload = {
          Product: {
            Name: formData.productName,
            Description: formData.description,
            Tags: formData.tags.trim() || "Đấu giá",
            CategoryId: parseInt(formData.category) || 1,
            StoreId: storeId,
            BranchId: branchId,
            Images: formData.images.join('|'),
            Weight: parseFloat(formData.weight),
          },
          StartPrice: parseFloat(formData.startPrice),
          StepPrice: parseFloat(formData.stepPrice),
          StartTime: new Date(formData.startTime).toISOString(),
          EndTime: new Date(formData.endTime).toISOString()
        };
        await createAuction(payload);
        alert('Sản phẩm Đấu Giá đã được lên lịch thành công và chờ duyệt!');
      }

      // Navigate to home after success
      navigate('/');
    } catch (error) {
      console.error(error);
      alert('Đã xảy ra lỗi khi thêm sản phẩm: ' + (error.response?.data?.status || error.message));
    }
  };

  const handleSaveDraft = () => {
    console.log('Draft saved:', formData);
    alert('Nháp đã được lưu!');
  };

  return (
    <Paper elevation={0} sx={{ p: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight="600" gutterBottom>
          Đăng tải sản phẩm
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Vui lòng tuân thủ các quy định của sàn để tránh bị xóa sản phẩm hoặc khóa tài khoản
        </Typography>
      </Box>

      {/* Stepper */}
      <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
        {steps.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      {/* Errors */}
      {errors.length > 0 && (
        <Alert severity="error" sx={{ mb: 3 }}>
          <Typography variant="subtitle2" fontWeight="600" gutterBottom>
            Vui lòng sửa các lỗi sau:
          </Typography>
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            {errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </Alert>
      )}

      {/* STEP 1 */}
      {activeStep === 0 && (
        <Box>
          <Typography variant="h6" fontWeight="600" gutterBottom>
            1. Thông tin cơ bản
          </Typography>
          <Divider sx={{ mb: 3 }} />

          {/* Product Name */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" fontWeight="600" gutterBottom>
              Tên sản phẩm <span style={{ color: 'red' }}>*</span>
            </Typography>
            <TextField
              fullWidth
              placeholder="Nhập tên sản phẩm (VD: Áo thun nam cotton basic form rộng)"
              value={formData.productName}
              onChange={(e) =>
                setFormData({ ...formData, productName: e.target.value })
              }
              helperText={`${formData.productName.length}/120 ký tự - Tên sản phẩm phải rõ ràng, mô tả đúng loại hàng và thương hiệu`}
              inputProps={{ maxLength: 120 }}
            />
          </Box>

          {/* Category */}
          <Box sx={{ mb: 3 }}>
            <CategorySelector
              value={formData.category}
              onChange={(value) =>
                setFormData({ ...formData, category: value })
              }
            />
          </Box>

          {/* Sell Type */}
          <Box sx={{ mb: 3 }}>
            <FormControl component="fieldset">
              <Typography variant="subtitle2" fontWeight="600" gutterBottom>
                Hình thức bán <span style={{ color: 'red' }}>*</span>
              </Typography>
              <RadioGroup
                row
                value={sellType}
                onChange={(e) => setSellType(e.target.value)}
              >
                <FormControlLabel value="regular" control={<Radio />} label="Bán thông thường" />
                <FormControlLabel value="auction" control={<Radio />} label="Bán đấu giá" />
              </RadioGroup>
            </FormControl>
          </Box>

          {/* Tags */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" fontWeight="600" gutterBottom>
              Nhãn / Thẻ mô tả (Tags)
            </Typography>
            <TextField
              fullWidth
              placeholder="VD: Mới, Giảm giá, Thời trang (phân tách bởi dấu phẩy)"
              value={formData.tags}
              onChange={(e) =>
                setFormData({ ...formData, tags: e.target.value })
              }
            />
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 4 }}>
            <Button variant="contained" onClick={() => setActiveStep(1)}>
              Tiếp theo
            </Button>
          </Box>
        </Box>
      )}

      {/* STEP 2 */}
      {activeStep === 1 && (
        <Box>
          <Typography variant="h6" fontWeight="600" gutterBottom>
            2. Hình ảnh & Video sản phẩm
          </Typography>
          <Divider sx={{ mb: 3 }} />

          <ImageUpload
            images={formData.images}
            onChange={(images) =>
              setFormData({ ...formData, images })
            }
          />

          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
            <Button onClick={() => setActiveStep(0)}>Quay lại</Button>
            <Button variant="contained" onClick={() => setActiveStep(2)}>
              Tiếp theo
            </Button>
          </Box>
        </Box>
      )}

      {/* STEP 3 */}
      {activeStep === 2 && (
        <Box>
          <Typography variant="h6" fontWeight="600" gutterBottom>
            {sellType === 'auction' ? '3. Thông tin đấu giá' : '3. Phân loại hàng'}
          </Typography>
          <Divider sx={{ mb: 3 }} />

          {sellType === 'regular' ? (
            <Box>
              {formData.variants.length === 0 && (
                <Grid container spacing={3} sx={{ mb: 4 }}>
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle2" fontWeight="600" gutterBottom>
                      Giá bán (VNĐ) <span style={{ color: 'red' }}>*</span>
                    </Typography>
                    <TextField
                      fullWidth
                      type="number"
                      placeholder="Nhập giá cơ bản"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle2" fontWeight="600" gutterBottom>
                      Số lượng kho <span style={{ color: 'red' }}>*</span>
                    </Typography>
                    <TextField
                      fullWidth
                      type="number"
                      placeholder="Nhập số lượng kho cơ bản"
                      value={formData.stockQuantity}
                      onChange={(e) => setFormData({ ...formData, stockQuantity: e.target.value })}
                    />
                  </Grid>
                </Grid>
              )}

              <ProductVariants
                variants={formData.variants}
                onChange={(variants) =>
                  setFormData({ ...formData, variants })
                }
              />
            </Box>
          ) : (
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" fontWeight="600" gutterBottom>
                  Giá khởi điểm (VNĐ) <span style={{ color: 'red' }}>*</span>
                </Typography>
                <TextField
                  fullWidth
                  type="number"
                  placeholder="Nhập giá khởi điểm"
                  value={formData.startPrice}
                  onChange={(e) => setFormData({ ...formData, startPrice: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" fontWeight="600" gutterBottom>
                  Bước giá (VNĐ) <span style={{ color: 'red' }}>*</span>
                </Typography>
                <TextField
                  fullWidth
                  type="number"
                  placeholder="Nhập bước giá tối thiểu mạng lại"
                  value={formData.stepPrice}
                  onChange={(e) => setFormData({ ...formData, stepPrice: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" fontWeight="600" gutterBottom>
                  Thời gian bắt đầu <span style={{ color: 'red' }}>*</span>
                </Typography>
                <TextField
                  fullWidth
                  type="datetime-local"
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" fontWeight="600" gutterBottom>
                  Thời gian kết thúc <span style={{ color: 'red' }}>*</span>
                </Typography>
                <TextField
                  fullWidth
                  type="datetime-local"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </Grid>
          )}

          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
            <Button onClick={() => setActiveStep(1)}>Quay lại</Button>
            <Button variant="contained" onClick={() => setActiveStep(3)}>
              Tiếp theo
            </Button>
          </Box>
        </Box>
      )}

      {/* STEP 4 */}
      {activeStep === 3 && (
        <Box>
          <Typography variant="h6" fontWeight="600" gutterBottom>
            4. Thông tin chi tiết
          </Typography>
          <Divider sx={{ mb: 3 }} />

          {/* Description */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" fontWeight="600" gutterBottom>
              Mô tả sản phẩm <span style={{ color: 'red' }}>*</span>
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 1 }} display="block">
              Cần nêu chi tiết: chất liệu, kích thước, công dụng, thông số kỹ thuật
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={6}
              placeholder="Nhập mô tả chi tiết về sản phẩm..."
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              helperText={`${formData.description.length}/3000 ký tự`}
              inputProps={{ maxLength: 3000 }}
            />
          </Box>

          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Typography variant="subtitle2" fontWeight="600" gutterBottom>
                Trọng lượng (kg) <span style={{ color: 'red' }}>*</span>
              </Typography>
              <TextField
                fullWidth
                type="number"
                inputProps={{ step: "0.01" }}
                placeholder="VD: 0.5 (Nửa cân)"
                value={formData.weight}
                onChange={(e) =>
                  setFormData({ ...formData, weight: e.target.value })
                }
              />
            </Grid>
          </Grid>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
            <Button onClick={() => setActiveStep(2)}>Quay lại</Button>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button
                variant="outlined"
                startIcon={<SaveIcon />}
                onClick={handleSaveDraft}
              >
                Lưu nháp
              </Button>
              <Button
                variant="contained"
                startIcon={<PublishIcon />}
                onClick={handleSubmit}
              >
                Đăng sản phẩm
              </Button>
            </Box>
          </Box>
        </Box>
      )}
    </Paper>
  );
}
