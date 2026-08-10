import { useState } from 'react';
import { Box, Typography, IconButton, Paper, Alert } from '@mui/material';
import { CloudUpload, Close, Star } from '@mui/icons-material';

export function ImageUpload({ images, onChange }) {
  const [dragOver, setDragOver] = useState(false);

  const resizeImage = (base64Str, maxWidth = 1200, maxHeight = 1200) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.9)); // Chất lượng cao hơn (90%)
      };
    });
  };

  const handleFileSelect = async (files) => {
    if (!files) return;

    const maxImages = 9;
    const selectedFiles = Array.from(files).slice(0, maxImages - images.length);
    const resizedImages = [];

    for (const file of selectedFiles) {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        const base64Promise = new Promise((resolve) => {
          reader.onload = (e) => resolve(e.target.result);
          reader.readAsDataURL(file);
        });

        const base64 = await base64Promise;
        const resized = await resizeImage(base64);
        resizedImages.push(resized);
      }
    }

    if (resizedImages.length > 0) {
      onChange([...images, ...resizedImages]);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const handleRemove = (index) => {
    const newImages = images.filter((_, i) => i !== index);
    onChange(newImages);
  };

  const handleSetCover = (index) => {
    if (index === 0) return;
    const newImages = [...images];
    const [coverImage] = newImages.splice(index, 1);
    newImages.unshift(coverImage);
    onChange(newImages);
  };

  return (
    <Box>
      <Typography variant="subtitle2" fontWeight="600" gutterBottom>
        Hình ảnh sản phẩm <span style={{ color: 'red' }}>*</span>
      </Typography>

      <Typography variant="caption" color="text.secondary" sx={{ mb: 2 }} display="block">
        Tối thiểu 3 hình ảnh, tối đa 9 hình. Hình đầu tiên sẽ là ảnh bìa
      </Typography>

      {images.length < 3 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Bạn cần tải lên ít nhất 3 hình ảnh. Hiện tại: {images.length}/3
        </Alert>
      )}

      <Alert severity="info" sx={{ mb: 3 }}>
        <Typography variant="caption">
          <strong>Yêu cầu hình ảnh:</strong>
        </Typography>
        <ul style={{ margin: '8px 0 0 0', paddingLeft: 20 }}>
          <li>Hình ảnh rõ nét, không mờ, không chứa watermark</li>
          <li>Phông nền trơn, sản phẩm chiếm tỷ lệ phù hợp</li>
          <li>Không sử dụng hình ảnh từ internet hoặc hình người không liên quan</li>
          <li>Định dạng: JPG, PNG. Kích thước tối thiểu: 500x500px</li>
        </ul>
      </Alert>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
        {/* Existing Images */}
        {images.map((image, index) => (
          <Paper
            key={index}
            elevation={2}
            sx={{
              width: 120,
              height: 120,
              position: 'relative',
              overflow: 'hidden',
              border: index === 0 ? '2px solid #ee4d2d' : 'none',
            }}
          >
            <img
              src={image}
              alt={`Product ${index + 1}`}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />

            {/* Cover Badge */}
            {index === 0 && (
              <Box
                sx={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  bgcolor: 'rgba(238, 77, 45, 0.9)',
                  color: 'white',
                  py: 0.5,
                  textAlign: 'center',
                }}
              >
                <Typography variant="caption" fontWeight="600">
                  Ảnh bìa
                </Typography>
              </Box>
            )}

            {/* Action Buttons */}
            <Box
              sx={{
                position: 'absolute',
                top: 4,
                right: 4,
                display: 'flex',
                gap: 0.5,
              }}
            >
              {index !== 0 && (
                <IconButton
                  size="small"
                  sx={{ bgcolor: 'white', '&:hover': { bgcolor: '#f5f5f5' } }}
                  onClick={() => handleSetCover(index)}
                >
                  <Star fontSize="small" />
                </IconButton>
              )}
              <IconButton
                size="small"
                sx={{ bgcolor: 'white', '&:hover': { bgcolor: '#f5f5f5' } }}
                onClick={() => handleRemove(index)}
              >
                <Close fontSize="small" />
              </IconButton>
            </Box>
          </Paper>
        ))}

        {/* Upload Box */}
        {images.length < 9 && (
          <Paper
            elevation={0}
            sx={{
              width: 120,
              height: 120,
              border: '2px dashed',
              borderColor: dragOver ? 'primary.main' : 'grey.300',
              bgcolor: dragOver ? 'primary.50' : 'grey.50',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.3s',
              '&:hover': {
                borderColor: 'primary.main',
                bgcolor: 'primary.50',
              },
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() =>
              document.getElementById('image-upload-input')?.click()
            }
          >
            <CloudUpload sx={{ fontSize: 32, color: 'primary.main', mb: 1 }} />
            <Typography variant="caption" color="text.secondary" textAlign="center">
              Thêm hình ảnh
              <br />({images.length}/9)
            </Typography>

            <input
              id="image-upload-input"
              type="file"
              hidden
              multiple
              accept="image/*"
              onChange={(e) => handleFileSelect(e.target.files)}
            />
          </Paper>
        )}
      </Box>
    </Box>
  );
}
