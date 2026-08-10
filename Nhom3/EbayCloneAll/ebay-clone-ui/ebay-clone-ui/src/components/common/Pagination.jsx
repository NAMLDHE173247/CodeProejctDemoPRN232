import React from 'react';
import { Box, Pagination } from '@mui/material';

export default function PaginationControl({ currentPage, totalPages, onPageChange }) {
  
  const handleChange = (event, page) => {
    onPageChange(page);
  };

  return (
    <Box display="flex" justifyContent="center" mt={4}>
      <Pagination
        count={totalPages}
        page={currentPage}
        onChange={handleChange}
        color="primary"
        size="large"
        showFirstButton
        showLastButton
      />
    </Box>
  );
}