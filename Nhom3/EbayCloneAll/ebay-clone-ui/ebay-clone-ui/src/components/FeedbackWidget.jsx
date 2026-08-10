import React, { useState } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Button,
  Drawer,
  Rating,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  TextField,
  Fab,
  Tooltip,
  FormHelperText,
  CircularProgress} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { createFeedback } from '../apis/feedbackApi';

// Enum matches backend
const FeedbackTopic = {
  Shopping: 1,
  Selling: 2,
  Payment: 3,
  Account: 4,
  Other: 5
};

const FeedbackWidget = () => {
  const [open, setOpen] = useState(false);
  
  // Form State
  const [rating, setRating] = useState(0); // 0 means unselected
  const [topic, setTopic] = useState('');
  const [comment, setComment] = useState('');
  
  // Submit State
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleOpen = () => setOpen(true);
  
  const handleClose = () => {
    setOpen(false);
    // Reset state after closing animation
    setTimeout(() => {
      setRating(0);
      setTopic('');
      setComment('');
      setSuccess(false);
      setErrorMsg('');
    }, 300);
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      setErrorMsg('Please select a rating.');
      return;
    }
    
    setLoading(true);
    setErrorMsg('');
    
    // User logic can be derived from existing context/store if necessary
    // Here we'll pass null or omit UserId if not available
    const userDataStr = localStorage.getItem('user');
    let userId = null;
    if (userDataStr) {
      try {
        const u = JSON.parse(userDataStr);
        userId = u.id || null;
      } catch (error) {
        console.error('Failed to parse user data from localStorage', error);
      }
    }

    const payload = {
      userId: userId,
      rating: rating,
      topic: topic ? parseInt(topic) : null,
      comment: comment || null
    };

    try {
      const res = await createFeedback(payload);
      if (res.data?.status?.toLowerCase() === 'success' || res.status === 200) {
        setSuccess(true);
      } else {
        setErrorMsg('Something went wrong. Please try again.');
      }
    } catch (error) {
       setErrorMsg('Failed to submit feedback. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Feedback Button */}
      <Tooltip title="Leave feedback" placement="left">
        <Fab 
          color="primary" 
          aria-label="feedback" 
          sx={{ 
            position: 'fixed', 
            bottom: 30, 
            right: 30, 
            zIndex: 1000,
            bgcolor: '#0654ba',
            '&:hover': { bgcolor: '#00429f' }
          }}
          onClick={handleOpen}
        >
          <ChatBubbleOutlineIcon />
        </Fab>
      </Tooltip>

      {/* Slide-out Feedback Drawer */}
      <Drawer
        anchor="right"
        open={open}
        onClose={handleClose}
        PaperProps={{
          sx: { width: { xs: '100%', sm: 400 }, p: 0, borderRadius: { sm: '16px 0 0 16px' } }
        }}
      >
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 2, borderBottom: '1px solid #e5e7eb' }}>
          <IconButton onClick={handleClose} size="small">
             <ArrowBackIosNewIcon fontSize="small" />
          </IconButton>
          <Typography variant="h6" fontWeight="bold" sx={{ fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif' }}>
            Send feedback
          </Typography>
          <IconButton onClick={handleClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>

        <Box sx={{ p: 3, flex: 1, overflowY: 'auto' }}>
          {success ? (
            <Box sx={{ mt: 2, px: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 2 }}>
                <CheckCircleIcon sx={{ color: '#2d842b', fontSize: 26, mr: 1.5, mt: '-2px' }} />
                <Typography variant="body1" fontWeight={700} sx={{ fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif' }}>
                  Thank you for helping to improve eBay.
                </Typography>
              </Box>
              
              <Typography variant="body2" sx={{ fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif', color: '#191919', mb: 3, lineHeight: 1.5 }}>
                While we are not able to respond directly to your comments, we will carefully review them to improve your experience with eBay!
              </Typography>
              
              <Typography variant="body2" sx={{ fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif', color: '#191919' }}>
                If you need help, contact{' '}
                <Box component="span" sx={{ textDecoration: 'underline', cursor: 'pointer', '&:hover': { color: '#3665f3' } }}>
                  Customer Service
                </Box>.
              </Typography>
            </Box>
          ) : (
            <>
              {errorMsg && (
                <Typography color="error" variant="body2" sx={{ mb: 2, p: 1, bgcolor: '#fef2f2', border: '1px solid #f87171', borderRadius: 1 }}>
                  {errorMsg}
                </Typography>
              )}

              {/* Rating Section */}
              <Box sx={{ mb: 4 }}>
                <Typography variant="body1" fontWeight="bold" sx={{ mb: 1.5 }}>
                  Please rate your experience with the eBay page or feature you are currently using.
                </Typography>
                <Rating
                  name="feedback-rating"
                  value={rating}
                  onChange={(event, newValue) => {
                    setRating(newValue);
                  }}
                  size="large"
                />
              </Box>

              {/* Topic Section */}
              <Box sx={{ mb: 4 }}>
                <Typography variant="subtitle2" fontWeight="bold" sx={{ mb: 0.5 }}>
                  What best describes your feedback topic?
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                  (Optional)
                </Typography>
                <FormControl component="fieldset">
                  <RadioGroup
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  >
                    <FormControlLabel value={FeedbackTopic.Shopping} control={<Radio size="small" />} label={<Typography variant="body2">Shopping</Typography>} />
                    <FormControlLabel value={FeedbackTopic.Selling} control={<Radio size="small" />} label={<Typography variant="body2">Selling</Typography>} />
                    <FormControlLabel value={FeedbackTopic.Payment} control={<Radio size="small" />} label={<Typography variant="body2">Payment</Typography>} />
                    <FormControlLabel value={FeedbackTopic.Account} control={<Radio size="small" />} label={<Typography variant="body2">Account</Typography>} />
                    <FormControlLabel value={FeedbackTopic.Other} control={<Radio size="small" />} label={<Typography variant="body2">Other</Typography>} />
                  </RadioGroup>
                </FormControl>
              </Box>

              {/* Comment Section */}
              <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
                   <Typography variant="subtitle2" fontWeight="bold" sx={{ mr: 1 }}>
                     Why did you leave this rating?
                   </Typography>
                   <Typography variant="caption" color="text.secondary">(Optional)</Typography>
                </Box>
                <TextField
                  multiline
                  rows={4}
                  fullWidth
                  placeholder="For your own safety, please avoid including any personal information"
                  value={comment}
                  onChange={(e) => {
                    if (e.target.value.length <= 1000) {
                      setComment(e.target.value);
                    }
                  }}
                  variant="outlined"
                  InputProps={{ sx: { fontSize: '14px' } }}
                />
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.5 }}>
                   <Typography variant="caption" color="text.secondary">
                     {comment.length}/1000
                   </Typography>
                </Box>
              </Box>

              {/* Disclaimer */}
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2, lineHeight: 1.4 }}>
                Don't include personal information like your name, address, or phone number.<br/><br/>
                By selecting Send, you give eBay the right to use your feedback, including your user ID and a record of your session, to improve its services. To learn how we process your data, see the <a href="#" style={{color: '#3665f3'}}>Privacy Notice</a> and <a href="#" style={{color: '#3665f3'}}>User Agreement</a>.
              </Typography>

              {/* Send Button */}
              <Button
                variant="contained"
                fullWidth
                onClick={handleSubmit}
                disabled={loading}
                sx={{
                  bgcolor: '#3665f3',
                  color: 'white',
                  borderRadius: 6,
                  textTransform: 'none',
                  py: 1.5,
                  fontSize: '16px',
                  fontWeight: 'bold',
                  '&:hover': { bgcolor: '#274aab' },
                  mt: 1
                }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : 'Send'}
              </Button>
            </>
          )}
        </Box>
      </Drawer>
    </>
  );
};

export default FeedbackWidget;
