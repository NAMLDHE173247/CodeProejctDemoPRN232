import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Divider,
  Stack,
  TextField,
  Chip,
  Paper,
  CircularProgress,
  Alert
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import requestApi from '../../apis/apis';
import { toast } from 'sonner';

const COMPANY_QUESTIONS = [
  "1. The name of your firm?",
  "2. Do you have a website or physical store? Both? If you have a website, enter its URL-address.",
  "3. Enter your taxpayer identification number."
];

const getStepLabel = (step) => {
  switch (step) {
    case 0: return "Not Started";
    case 1: return "Appeal Initiated";
    case 2: return "Questionnaire Sent";
    case 3: return "Response Submitted";
    case 4: return "Review Completed";
    default: return "Unknown";
  }
};

const AppealReviewModal = ({ open, handleClose, sellerId, onUpdate }) => {
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [caseData, setCaseData] = useState(null);
  const [adminNote, setAdminNote] = useState('');

  useEffect(() => {
    if (open && sellerId) {
      fetchActiveCase();
    }
  }, [open, sellerId]);

  const fetchActiveCase = async () => {
    setLoading(true);
    try {
      const response = await requestApi(`admin-safety/cases/seller/${sellerId}/active`, 'GET');
      setCaseData(response.data.data);
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch appeal data");
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action) => {
    if (!caseData) return;
    try {
      setActionLoading(true);
      await requestApi(`admin-safety/cases/${caseData.id}/review`, 'POST', {
        action,
        adminNote: adminNote.trim() || null
      });
      toast.success(action === 'ACTIVATE' ? 'Account activated successfully!' : 'Appeal rejected.');
      handleClose();
      if (onUpdate) onUpdate();
    } catch (err) {
      toast.error("Action failed: " + (err?.response?.data?.message || err.message));
    } finally {
      setActionLoading(false);
    }
  };

  // Parse questions from inquiryJson and answers from responseJson
  const renderQA = () => {
    if (!caseData) return null;

    let questions = [];
    let answers = {};

    try {
      const parsed = JSON.parse(caseData.inquiryJson || '[]');
      questions = Array.isArray(parsed) ? parsed.map(item => item.q || item) : [];
    } catch {
      questions = [];
    }

    try {
      answers = JSON.parse(caseData.responseJson || '{}');
    } catch {
      answers = {};
    }

    const hasResponse = caseData.responseJson && Object.keys(answers).length > 0;

    return (
      <Box>
        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
          Questionnaire & Seller Responses
        </Typography>
        <Paper variant="outlined" sx={{ p: 3, mt: 1, bgcolor: hasResponse ? '#f0fdf4' : '#fafafa', border: hasResponse ? '1px solid #dcfce7' : '1px solid #e5e7eb' }}>
          {!hasResponse && (
            <Alert severity="info" sx={{ mb: 2 }}>The seller has not yet submitted their answers.</Alert>
          )}
          <Stack spacing={3}>
            {questions.map((q, idx) => (
              <Box key={idx}>
                <Typography variant="body2" fontWeight="bold" color={hasResponse ? '#166534' : '#374151'}>
                  {q}
                </Typography>
                <Typography variant="body2" sx={{ ml: 2, mt: 0.5, p: 1.5, bgcolor: 'white', borderRadius: 1, border: '1px solid #e5e7eb', color: answers[`q${idx + 1}`] ? '#111827' : '#9ca3af', fontStyle: answers[`q${idx + 1}`] ? 'normal' : 'italic' }}>
                  {answers[`q${idx + 1}`] || 'No answer provided'}
                </Typography>
              </Box>
            ))}

            {/* Company section */}
            {(answers.c1 || answers.c2 || answers.c3) && (
              <>
                <Divider />
                <Typography variant="subtitle2" fontWeight="bold" color="#166534">
                  Company Information
                </Typography>
                {COMPANY_QUESTIONS.map((q, idx) => (
                  <Box key={`c-${idx}`}>
                    <Typography variant="body2" fontWeight="bold" color="#166534">{q}</Typography>
                    <Typography variant="body2" sx={{ ml: 2, mt: 0.5, p: 1.5, bgcolor: 'white', borderRadius: 1, border: '1px solid #e5e7eb', color: answers[`c${idx + 1}`] ? '#111827' : '#9ca3af', fontStyle: answers[`c${idx + 1}`] ? 'normal' : 'italic' }}>
                      {answers[`c${idx + 1}`] || 'No answer provided'}
                    </Typography>
                  </Box>
                ))}
              </>
            )}
          </Stack>
        </Paper>
      </Box>
    );
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 2 } }}>
      <DialogTitle sx={{ fontWeight: 'bold', borderBottom: '1px solid #e5e7eb', pb: 2 }}>
        Review Seller Appeal
        {caseData && (
          <Box sx={{ mt: 1, display: 'flex', gap: 1 }}>
            <Chip label={`Step ${caseData.appealStep}/4: ${getStepLabel(caseData.appealStep)}`} color="primary" size="small" />
            <Chip label={`Case #${caseData.id}`} variant="outlined" size="small" />
          </Box>
        )}
      </DialogTitle>

      <DialogContent sx={{ pt: 3, minHeight: 350 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : !caseData ? (
          <Alert severity="warning">No active appeal case found for this seller.</Alert>
        ) : (
          <Stack spacing={3}>

            {/* Case Summary */}
            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Case Summary</Typography>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#fefce8', border: '1px solid #fef08a' }}>
                <Typography variant="body2" fontWeight="bold">{caseData.summary}</Typography>
              </Paper>
            </Box>

            {/* Initial Appeal Text */}
            {caseData.appealText && (
              <Box>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>Seller's Initial Message</Typography>
                <Paper variant="outlined" sx={{ p: 2, bgcolor: '#f8fafc' }}>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{caseData.appealText}</Typography>
                </Paper>
              </Box>
            )}

            {/* Q&A Section - always show if inquiryJson exists */}
            {caseData.inquiryJson && renderQA()}

            <Divider />

            {/* Admin Note */}
            <Box>
              <Typography variant="subtitle2" gutterBottom>Admin Note (optional)</Typography>
              <TextField
                fullWidth multiline rows={3}
                placeholder="Leave feedback or internal notes for this decision..."
                value={adminNote}
                onChange={e => setAdminNote(e.target.value)}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1 } }}
              />
            </Box>
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 3, borderTop: '1px solid #e5e7eb', gap: 1 }}>
        <Button onClick={handleClose} disabled={actionLoading} variant="outlined">
          Cancel
        </Button>
        <Box sx={{ flexGrow: 1 }} />
        <Button
          variant="contained"
          color="error"
          disabled={actionLoading || !caseData}
          startIcon={<CancelIcon />}
          onClick={() => handleAction('REJECT')}
          sx={{ borderRadius: 1, textTransform: 'none', px: 3 }}
        >
          Reject Appeal
        </Button>
        <Button
          variant="contained"
          color="success"
          disabled={actionLoading || !caseData}
          startIcon={actionLoading ? <CircularProgress size={16} color="inherit" /> : <CheckCircleIcon />}
          onClick={() => handleAction('ACTIVATE')}
          sx={{ borderRadius: 1, textTransform: 'none', px: 3 }}
        >
          Approve & Activate
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AppealReviewModal;
