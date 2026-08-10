import { useState } from 'react';
import {
  FormControl,
  Select,
  MenuItem,
  Typography,
  Box,
  Chip,
} from '@mui/material';

const categories = {
  'Thời trang': {
    subcategories: ['Áo nam', 'Quần nam', 'Áo nữ', 'Quần nữ', 'Váy', 'Đồ bộ', 'Phụ kiện thời trang'],
  },
  'Điện thoại & Phụ kiện': {
    subcategories: ['Điện thoại', 'Tai nghe', 'Ốp lưng', 'Cáp sạc', 'Pin dự phòng', 'Sạc dự phòng'],
  },
  'Thiết bị điện tử': {
    subcategories: ['Laptop', 'Máy tính bảng', 'Máy ảnh', 'Phụ kiện máy tính', 'Thiết bị âm thanh'],
  },
  'Sắc đẹp': {
    subcategories: ['Chăm sóc da mặt', 'Trang điểm', 'Chăm sóc tóc', 'Nước hoa', 'Chăm sóc cơ thể'],
  },
  'Thực phẩm & Đồ uống': {
    subcategories: ['Thực phẩm tươi sống', 'Đồ khô', 'Đồ uống', 'Thực phẩm chức năng', 'Bánh kẹo'],
  },
  'Nhà cửa & Đời sống': {
    subcategories: ['Đồ gia dụng', 'Nội thất', 'Đèn', 'Đồ trang trí', 'Chăn ga gối'],
  },
  'Sức khỏe': {
    subcategories: ['Thực phẩm chức năng', 'Thiết bị y tế', 'Chăm sóc sức khỏe', 'Dược phẩm'],
  },
};

export function CategorySelector({ value, onChange }) {
  const [mainCategory, setMainCategory] = useState('');
  const [subCategory, setSubCategory] = useState('');
  const [attributes, setAttributes] = useState({
    color: '',
    size: '',
    gender: '',
  });

  const handleMainCategoryChange = (category) => {
    setMainCategory(category);
    setSubCategory('');
    onChange('');
  };

  const handleSubCategoryChange = (sub) => {
    setSubCategory(sub);
    onChange(`${mainCategory} > ${sub}`);
  };

  return (
    <Box>
      <Typography variant="subtitle2" fontWeight="600" gutterBottom>
        Danh mục sản phẩm <span style={{ color: 'red' }}>*</span>
      </Typography>

      <Typography variant="caption" color="text.secondary" sx={{ mb: 2 }} display="block">
        Chọn đúng danh mục để sản phẩm hiển thị cho đúng đối tượng khách hàng
      </Typography>

      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        {/* Main Category */}
        <FormControl fullWidth>
          <Typography variant="caption" gutterBottom>
            Ngành hàng chính
          </Typography>
          <Select
            value={mainCategory}
            onChange={(e) => handleMainCategoryChange(e.target.value)}
            displayEmpty
          >
            <MenuItem value="" disabled>
              Chọn ngành hàng
            </MenuItem>
            {Object.keys(categories).map((cat) => (
              <MenuItem key={cat} value={cat}>
                {cat}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* Sub Category */}
        <FormControl fullWidth disabled={!mainCategory}>
          <Typography variant="caption" gutterBottom>
            Danh mục chi tiết
          </Typography>
          <Select
            value={subCategory}
            onChange={(e) => handleSubCategoryChange(e.target.value)}
            displayEmpty
          >
            <MenuItem value="" disabled>
              Chọn danh mục
            </MenuItem>
            {mainCategory &&
              categories[mainCategory].subcategories.map((sub) => (
                <MenuItem key={sub} value={sub}>
                  {sub}
                </MenuItem>
              ))}
          </Select>
        </FormControl>
      </Box>

      {/* Selected Category */}
      {value && (
        <Box sx={{ mb: 3 }}>
          <Typography variant="caption" color="text.secondary">
            Danh mục đã chọn:
          </Typography>
          <Box sx={{ mt: 1 }}>
            <Chip label={value} color="primary" variant="outlined" />
          </Box>
        </Box>
      )}

      {/* Attributes */}
      {subCategory && (
        <Box>
          <Typography variant="subtitle2" fontWeight="600" gutterBottom>
            Thuộc tính sản phẩm
          </Typography>

          <Typography variant="caption" color="text.secondary" sx={{ mb: 2 }} display="block">
            Điền đầy đủ các thuộc tính để tăng khả năng hiển thị
          </Typography>

          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            {/* Color */}
            {(mainCategory === 'Thời trang' || mainCategory === 'Sắc đẹp') && (
              <FormControl sx={{ minWidth: 200 }}>
                <Typography variant="caption" gutterBottom>
                  Màu sắc
                </Typography>
                <Select
                  value={attributes.color}
                  onChange={(e) =>
                    setAttributes({ ...attributes, color: e.target.value })
                  }
                  displayEmpty
                  size="small"
                >
                  <MenuItem value="">Chọn màu</MenuItem>
                  <MenuItem value="Đen">Đen</MenuItem>
                  <MenuItem value="Trắng">Trắng</MenuItem>
                  <MenuItem value="Xanh">Xanh</MenuItem>
                  <MenuItem value="Đỏ">Đỏ</MenuItem>
                  <MenuItem value="Vàng">Vàng</MenuItem>
                  <MenuItem value="Khác">Khác</MenuItem>
                </Select>
              </FormControl>
            )}

            {/* Size */}
            {mainCategory === 'Thời trang' && (
              <FormControl sx={{ minWidth: 200 }}>
                <Typography variant="caption" gutterBottom>
                  Kích thước
                </Typography>
                <Select
                  value={attributes.size}
                  onChange={(e) =>
                    setAttributes({ ...attributes, size: e.target.value })
                  }
                  displayEmpty
                  size="small"
                >
                  <MenuItem value="">Chọn size</MenuItem>
                  <MenuItem value="S">S</MenuItem>
                  <MenuItem value="M">M</MenuItem>
                  <MenuItem value="L">L</MenuItem>
                  <MenuItem value="XL">XL</MenuItem>
                  <MenuItem value="XXL">XXL</MenuItem>
                  <MenuItem value="Freesize">Freesize</MenuItem>
                </Select>
              </FormControl>
            )}

            {/* Gender */}
            {mainCategory === 'Thời trang' && (
              <FormControl sx={{ minWidth: 200 }}>
                <Typography variant="caption" gutterBottom>
                  Giới tính
                </Typography>
                <Select
                  value={attributes.gender}
                  onChange={(e) =>
                    setAttributes({ ...attributes, gender: e.target.value })
                  }
                  displayEmpty
                  size="small"
                >
                  <MenuItem value="">Chọn giới tính</MenuItem>
                  <MenuItem value="Nam">Nam</MenuItem>
                  <MenuItem value="Nữ">Nữ</MenuItem>
                  <MenuItem value="Unisex">Unisex</MenuItem>
                </Select>
              </FormControl>
            )}
          </Box>
        </Box>
      )}
    </Box>
  );
}
