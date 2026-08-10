import React from "react";
import { Box, Typography, Button, Checkbox, FormControlLabel } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import CheckBoxOutlineBlankIcon from "@mui/icons-material/CheckBoxOutlineBlank";
import CheckBoxIcon from "@mui/icons-material/CheckBox";
import IndeterminateCheckBoxIcon from "@mui/icons-material/IndeterminateCheckBox";

const O = {
  main: "#F57C00",
  light: "#FFCC80",
};

export default function SelectAllToolbar({
  items = [],
  selectedIds = new Set(),
  onSelectAll,
  onDeleteSelected,
}) {
  const total = items.length;
  const selectedCount = selectedIds.size;

  const allChecked = total > 0 && selectedCount === total;
  const indeterminate = selectedCount > 0 && selectedCount < total;

  const handleSelectAll = (event) => {
    if (onSelectAll) {
      onSelectAll(event.target.checked);
    }
  };

  const handleDelete = () => {
    if (onDeleteSelected) {
      onDeleteSelected();
    }
  };

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        bgcolor: "white",
        border: "1px solid",
        borderColor: indeterminate || allChecked ? O.light : "grey.200",
        borderRadius: 3,
        px: 2,
        py: 1,
        mb: 2,
      }}
    >
      <FormControlLabel
        sx={{ m: 0 }}
        control={
          <Checkbox
            checked={allChecked}
            indeterminate={indeterminate}
            onChange={handleSelectAll}
            icon={<CheckBoxOutlineBlankIcon />}
            checkedIcon={<CheckBoxIcon />}
            indeterminateIcon={<IndeterminateCheckBoxIcon />}
            sx={{
              color: "grey.400",
              "&.Mui-checked": { color: O.main },
              "&.MuiCheckbox-indeterminate": { color: O.main },
            }}
          />
        }
        label={
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {allChecked
              ? "Bỏ chọn tất cả"
              : indeterminate
              ? `Đã chọn ${selectedCount}/${total} sản phẩm`
              : "Chọn tất cả"}
          </Typography>
        }
      />

      {selectedCount > 0 && (
        <Button
          size="small"
          color="error"
          variant="outlined"
          startIcon={<DeleteOutlineIcon />}
          onClick={handleDelete}
          sx={{
            borderRadius: 2,
            textTransform: "none",
            fontWeight: 600,
          }}
        >
          Xóa đã chọn ({selectedCount})
        </Button>
      )}
    </Box>
  );
}