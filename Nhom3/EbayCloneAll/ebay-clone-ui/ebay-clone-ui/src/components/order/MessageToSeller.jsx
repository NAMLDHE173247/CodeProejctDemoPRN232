import { Box, Typography, TextField, Paper } from '@mui/material';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';

export default function MessageToSeller({ message, onMessageChange }) {
  return (
    <Paper
      elevation={0}
      sx={{
        mb: 1.5,
        overflow: 'hidden',
        border: '1px solid #f0f0f0',
        borderRadius: 2,
        boxShadow: '0 1px 6px rgba(0,0,0,0.06)',
      }}
    >
      <Box
        sx={{
          px: 2.5,
          py: 2,
          display: 'flex',
          alignItems: 'flex-start',
          gap: 2,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 150, pt: 0.5 }}>
          <ChatBubbleOutlineIcon sx={{ color: '#ee4d2d', fontSize: '1.15rem' }} />
          <Typography sx={{ fontWeight: 600, fontSize: '0.9rem', color: '#333' }}>
            Lời nhắn:
          </Typography>
        </Box>

        <TextField
          multiline
          rows={2}
          fullWidth
          placeholder="Lưu ý cho Người bán... (ví dụ: giao hàng giờ hành chính, đóng gói cẩn thận)"
          value={message}
          onChange={(e) => onMessageChange(e.target.value)}
          inputProps={{ maxLength: 300 }}
          sx={{
            '& .MuiOutlinedInput-root': {
              fontSize: '0.9rem',
              bgcolor: '#fafafa',
              borderRadius: 1.5,
              '&:hover fieldset': { borderColor: '#ee4d2d' },
              '&.Mui-focused fieldset': { borderColor: '#ee4d2d' },
            },
          }}
        />

        <Typography
          variant="caption"
          sx={{ color: '#bbb', alignSelf: 'flex-end', pb: 0.5, whiteSpace: 'nowrap', fontSize: '0.75rem' }}
        >
          {message.length}/300
        </Typography>
      </Box>
    </Paper>
  );
}
