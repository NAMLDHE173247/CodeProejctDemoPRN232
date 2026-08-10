import { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  TextField,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
} from '@mui/material';
import { Add, Delete } from '@mui/icons-material';

export function ProductVariants({ variants, onChange }) {
  const [variantGroups, setVariantGroups] = useState([
    { name: '', options: [''] },
  ]);
  const [showVariants, setShowVariants] = useState(false);

  const addVariantGroup = () => {
    setVariantGroups([...variantGroups, { name: '', options: [''] }]);
  };

  const removeVariantGroup = (index) => {
    const newGroups = variantGroups.filter((_, i) => i !== index);
    setVariantGroups(newGroups);
    if (newGroups.length === 0) {
      setShowVariants(false);
    }
  };

  const updateGroupName = (index, name) => {
    const newGroups = [...variantGroups];
    newGroups[index].name = name;
    setVariantGroups(newGroups);
  };

  const addOption = (groupIndex) => {
    const newGroups = [...variantGroups];
    newGroups[groupIndex].options.push('');
    setVariantGroups(newGroups);
  };

  const updateOption = (groupIndex, optionIndex, value) => {
    const newGroups = [...variantGroups];
    newGroups[groupIndex].options[optionIndex] = value;
    setVariantGroups(newGroups);
  };

  const removeOption = (groupIndex, optionIndex) => {
    const newGroups = [...variantGroups];
    newGroups[groupIndex].options = newGroups[groupIndex].options.filter(
      (_, i) => i !== optionIndex
    );
    setVariantGroups(newGroups);
  };

  const generateVariantTable = () => {
    if (!variantGroups.some(g => g.name && g.options.some(o => o))) {
      return [];
    }

    const combinations = [];

    const generate = (current, depth) => {
      if (depth === variantGroups.length) {
        combinations.push({ ...current, price: '', stock: '', sku: '' });
        return;
      }

      const group = variantGroups[depth];
      if (!group.name) {
        generate(current, depth + 1);
        return;
      }

      group.options.forEach(option => {
        if (option) {
          generate({ ...current, [group.name]: option }, depth + 1);
        }
      });
    };

    generate({}, 0);
    return combinations;
  };

  const variantTable = generateVariantTable();

  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Nếu sản phẩm có nhiều phân loại (VD: màu sắc, kích thước), hãy thêm các phân loại hàng.
        Mỗi phân loại phải có giá và số lượng kho tương ứng.
      </Typography>

      {!showVariants ? (
        <Button
          variant="outlined"
          startIcon={<Add />}
          onClick={() => setShowVariants(true)}
        >
          Thêm phân loại hàng
        </Button>
      ) : (
        <Box>
          {/* Variant Groups */}
          {variantGroups.map((group, groupIndex) => (
            <Paper
              key={groupIndex}
              sx={{ p: 3, mb: 2 }}
              elevation={0}
              variant="outlined"
            >
              <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
                <TextField
                  label="Tên nhóm phân loại"
                  placeholder="VD: Màu sắc, Kích thước"
                  value={group.name}
                  onChange={(e) =>
                    updateGroupName(groupIndex, e.target.value)
                  }
                  size="small"
                  sx={{ flex: 1 }}
                />
                <IconButton
                  color="error"
                  onClick={() => removeVariantGroup(groupIndex)}
                >
                  <Delete />
                </IconButton>
              </Box>

              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ mb: 1, display: 'block' }}
              >
                Các tùy chọn:
              </Typography>

              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                {group.options.map((option, optionIndex) => (
                  <Box key={optionIndex} sx={{ display: 'flex', gap: 1 }}>
                    <TextField
                      placeholder={`Tùy chọn ${optionIndex + 1}`}
                      value={option}
                      onChange={(e) =>
                        updateOption(groupIndex, optionIndex, e.target.value)
                      }
                      size="small"
                      sx={{ width: 150 }}
                    />
                    {group.options.length > 1 && (
                      <IconButton
                        size="small"
                        onClick={() =>
                          removeOption(groupIndex, optionIndex)
                        }
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    )}
                  </Box>
                ))}
              </Box>

              <Button
                size="small"
                startIcon={<Add />}
                onClick={() => addOption(groupIndex)}
              >
                Thêm tùy chọn
              </Button>
            </Paper>
          ))}

          {variantGroups.length < 3 && (
            <Button
              variant="outlined"
              startIcon={<Add />}
              onClick={addVariantGroup}
              sx={{ mb: 3 }}
            >
              Thêm nhóm phân loại khác
            </Button>
          )}

          {/* Variant Table */}
          {variantTable.length > 0 && (
            <Box sx={{ mt: 3 }}>
              <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                Bảng giá và kho hàng theo phân loại
              </Typography>

              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      {variantGroups
                        .filter(g => g.name)
                        .map((group, i) => (
                          <TableCell key={i} sx={{ fontWeight: 600 }}>
                            {group.name}
                          </TableCell>
                        ))}
                      <TableCell sx={{ fontWeight: 600 }}>Giá (₫)</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Kho</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>SKU</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {variantTable.map((variant, index) => (
                      <TableRow key={index}>
                        {variantGroups
                          .filter(g => g.name)
                          .map((group, i) => (
                            <TableCell key={i}>
                              <Chip
                                label={variant[group.name]}
                                size="small"
                              />
                            </TableCell>
                          ))}
                        <TableCell>
                          <TextField type="number" size="small" sx={{ width: 100 }} />
                        </TableCell>
                        <TableCell>
                          <TextField type="number" size="small" sx={{ width: 80 }} />
                        </TableCell>
                        <TableCell>
                          <TextField size="small" sx={{ width: 100 }} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}
