import React from 'react';
import { Container, Box } from '@mui/material';
import { ProductUploadForm } from '../components/product/ProductUploadForm';
import UserNavbar from '../components/UserNavbar';

export default function ProductUpload() {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#fff' }}>
      <UserNavbar />
      <Container maxWidth="lg">
        <Box sx={{ py: 4 }}>
          <ProductUploadForm />
        </Box>
      </Container>
    </Box>
  );
}
