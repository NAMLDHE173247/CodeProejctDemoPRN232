import { useState } from 'react';
import {
  Box,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  Paper,
  Grid,
  InputAdornment,
} from '@mui/material';
import { Search, FilterList } from '@mui/icons-material';

export default function FilterBar({ categories = [], filters = {}, onFilterChange }) {
  // Khởi tạo state
  const [keyword, setKeyword] = useState(filters.keyword || '');
  const [categoryId, setCategoryId] = useState(filters.categoryId || '');
  const [minPrice, setMinPrice] = useState(filters.minPrice?.toString() || '');
  const [maxPrice, setMaxPrice] = useState(filters.maxPrice?.toString() || '');

  const handleSearch = () => {
    onFilterChange({
      keyword: keyword || undefined,
      categoryId: categoryId ? Number(categoryId) : undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
    });
  };

  const handleReset = () => {
    setKeyword('');
    setCategoryId('');
    setMinPrice('');
    setMaxPrice('');
    onFilterChange({
      keyword: undefined,
      categoryId: undefined,
      minPrice: undefined,
      maxPrice: undefined,
    });
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
      <Grid container spacing={2} alignItems="center">
        {/* Ô Tìm kiếm */}
        <Grid item xs={12} md={4}>
          <TextField
            fullWidth
            label="Tìm kiếm sản phẩm"
            variant="outlined"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyPress={handleKeyPress}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        {/* Ô Danh mục */}
        <Grid item xs={12} sm={6} md={2}>
          <FormControl fullWidth sx={{ minWidth: 120 }}>
            <InputLabel id="category-filter-label">Danh mục</InputLabel>
            <Select
              labelId="category-filter-label"
              id="category-filter"
              value={categoryId}
              label="Danh mục"
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <MenuItem value=""><em>Tất cả</em></MenuItem>
              {categories.map((category) => (
                <MenuItem key={category.id} value={category.id}>
                  {category.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>

        {/* Giá tối thiểu */}
        <Grid item xs={12} sm={6} md={2}>
          <TextField
            fullWidth
            label="Giá tối thiểu"
            type="number"
            variant="outlined"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            onKeyPress={handleKeyPress}
            InputProps={{ inputProps: { min: 0 } }}
          />
        </Grid>

        {/* Giá tối đa */}
        <Grid item xs={12} sm={6} md={2}>
          <TextField
            fullWidth
            label="Giá tối đa"
            type="number"
            variant="outlined"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            onKeyPress={handleKeyPress}
            InputProps={{ inputProps: { min: 0 } }}
          />
        </Grid>

        {/* Nút bấm */}
        <Grid item xs={12} sm={6} md={2}>
          <Box display="flex" gap={1}>
            <Button
              variant="contained"
              fullWidth
              onClick={handleSearch}
              startIcon={<FilterList />}
            >
              Lọc
            </Button>
            <Button
              variant="outlined"
              fullWidth
              onClick={handleReset}
            >
              Reset
            </Button>
          </Box>
        </Grid>
      </Grid>
    </Paper>
  );
}