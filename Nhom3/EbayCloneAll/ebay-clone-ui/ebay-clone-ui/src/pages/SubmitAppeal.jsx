import React, { useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Chip,
  Alert,
  AlertTitle,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Button,
  Stack,
  Paper,
  Divider,
} from '@mui/material';
import {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineConnector,
  TimelineContent,
  TimelineDot,
  timelineItemClasses,
} from '@mui/lab';
import ShieldIcon from '@mui/icons-material/Shield';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import GavelIcon from '@mui/icons-material/Gavel';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ArticleIcon from '@mui/icons-material/Article';

const SubmitAppeal = () => {
  const [appealReason, setAppealReason] = useState('');

  return (
    <Box sx={{ p: 4, maxWidth: '1000px', margin: '0 auto', bgcolor: '#f8fafc', minHeight: '100vh' }}>
      {/* Page Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 4 }}>
        <Box sx={{ p: 1, bgcolor: '#2563eb', borderRadius: '8px', display: 'flex' }}>
          <ShieldIcon sx={{ color: 'white', fontSize: '2rem' }} />
        </Box>
        <Box>
          <Typography variant="h4" fontWeight="bold" sx={{ color: '#1e293b' }}>
            Submit Appeal
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Request a review for your suspended or restricted seller account
          </Typography>
        </Box>
      </Box>

      <Stack spacing={4}>
        {/* Violation Information Card */}
        <Card variant="outlined" sx={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
          <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#ffffff' }}>
            <Typography variant="subtitle1" fontWeight="bold">Violation Information</Typography>
            <Chip label="Suspended" color="error" size="small" sx={{ fontWeight: 'bold' }} />
          </Box>
          <Divider />
          <CardContent sx={{ p: 3 }}>
            <Grid container spacing={4} sx={{ mb: 3 }}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">Appeal ID</Typography>
                <Typography variant="body1" fontWeight="bold">#APL-2026-03847</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">Account Status</Typography>
                <Typography variant="body1" color="error" fontWeight="bold">Suspended</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">Violation Type</Typography>
                <Typography variant="body1" fontWeight="bold">Policy Violation - Counterfeit Goods</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">Violation Date</Typography>
                <Typography variant="body1" fontWeight="bold">March 10, 2026</Typography>
              </Grid>
            </Grid>

            <Alert icon={<ErrorOutlineIcon fontSize="inherit" />} severity="warning" sx={{ 
              bgcolor: '#fffbeb', 
              color: '#92400e', 
              '& .MuiAlert-icon': { color: '#fbbf24' },
              border: '1px solid #fef3c7',
              borderRadius: '8px'
            }}>
              <AlertTitle sx={{ fontWeight: 'bold' }}>System Message</AlertTitle>
              Your account has been suspended due to multiple reports of counterfeit product listings. Our Trust & Safety team identified items that violate our Authenticity Policy. Please provide detailed evidence and corrective actions to support your appeal.
            </Alert>
          </CardContent>
        </Card>

        {/* Appeal Form Card */}
        <Card variant="outlined" sx={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <CardContent sx={{ p: 0 }}>
             <Box sx={{ p: 2, bgcolor: '#ffffff' }}>
              <Typography variant="subtitle1" fontWeight="bold">Appeal Form</Typography>
              <Typography variant="caption" color="text.secondary">Provide detailed information to support your appeal request</Typography>
            </Box>
            <Divider />
            <Box sx={{ p: 3 }}>
              <Stack spacing={4}>
                <Box>
                  <Typography variant="subtitle2" fontWeight="bold" gutterBottom>Appeal Reason *</Typography>
                  <FormControl fullWidth size="small">
                    <Select
                      value={appealReason}
                      onChange={(e) => setAppealReason(e.target.value)}
                      displayEmpty
                      sx={{ borderRadius: '8px' }}
                    >
                      <MenuItem value="" disabled>Select a reason for your appeal</MenuItem>
                      <MenuItem value="policy">Policy Clarification</MenuItem>
                      <MenuItem value="error">Factual Error in Violation</MenuItem>
                      <MenuItem value="correction">Violation Corrected</MenuItem>
                    </Select>
                  </FormControl>
                </Box>

                <Box>
                  <Typography variant="subtitle2" fontWeight="bold" gutterBottom>Detailed Explanation *</Typography>
                  <TextField
                    fullWidth
                    multiline
                    rows={4}
                    placeholder="Explain in detail why you believe the suspension should be reviewed. Include any relevant context or circumstances..."
                    variant="outlined"
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                  />
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    Be specific and honest. This will help our team review your case effectively.
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="subtitle2" fontWeight="bold" gutterBottom>Corrective Actions Taken *</Typography>
                  <TextField
                    fullWidth
                    multiline
                    rows={4}
                    placeholder="Describe the specific steps you have already taken to address and fix the issue..."
                    variant="outlined"
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                  />
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    Detail all actions you've completed to resolve the violation.
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="subtitle2" fontWeight="bold" gutterBottom>Future Prevention Plan *</Typography>
                  <TextField
                    fullWidth
                    multiline
                    rows={4}
                    placeholder="Outline your plan to prevent this issue from occurring again in the future..."
                    variant="outlined"
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                  />
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    Explain the measures you'll implement to ensure compliance going forward.
                  </Typography>
                </Box>
              </Stack>
            </Box>
          </CardContent>
        </Card>

        {/* Supporting Evidence Card */}
        <Card variant="outlined" sx={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <Box sx={{ p: 2, bgcolor: '#ffffff' }}>
            <Typography variant="subtitle1" fontWeight="bold">Supporting Evidence</Typography>
            <Typography variant="caption" color="text.secondary">Upload documents, images, or other evidence to support your appeal</Typography>
          </Box>
          <Divider />
          <CardContent sx={{ p: 4 }}>
            <Paper 
              variant="outlined" 
              sx={{ 
                p: 5, 
                borderStyle: 'dashed', 
                borderWidth: 2, 
                borderRadius: '12px', 
                textAlign: 'center',
                bgcolor: '#ffffff'
              }}
            >
              <CloudUploadIcon sx={{ fontSize: '3rem', color: 'text.disabled', mb: 2 }} />
              <Typography variant="body1" fontWeight="bold">Drag and drop files here, or click to browse</Typography>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                Supported formats: PDF, JPG, PNG (Max 10MB per file)
              </Typography>
              <Button variant="outlined" sx={{ textTransform: 'none', borderRadius: '8px' }}>
                Choose Files
              </Button>
            </Paper>
          </CardContent>
        </Card>

        {/* Appeal Process Timeline Card */}
        <Card variant="outlined" sx={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}>
           <Box sx={{ p: 2, bgcolor: '#ffffff' }}>
            <Typography variant="subtitle1" fontWeight="bold">Appeal Process Timeline</Typography>
            <Typography variant="caption" color="text.secondary">Track your appeal through each stage of review</Typography>
          </Box>
          <Divider />
          <CardContent sx={{ p: 3 }}>
            <Timeline
              sx={{
                [`& .${timelineItemClasses.root}:before`]: {
                  flex: 0,
                  padding: 0,
                },
              }}
            >
              <TimelineItem>
                <TimelineSeparator>
                  <TimelineDot sx={{ bgcolor: '#2563eb' }}>
                    <ArticleIcon sx={{ fontSize: '1rem' }} />
                  </TimelineDot>
                  <TimelineConnector />
                </TimelineSeparator>
                <TimelineContent sx={{ py: '12px', px: 2 }}>
                  <Typography variant="subtitle2" fontWeight="bold">Appeal Submitted</Typography>
                  <Typography variant="caption" color="text.secondary">You submit your appeal with all required information and evidence</Typography>
                </TimelineContent>
              </TimelineItem>

              <TimelineItem>
                <TimelineSeparator>
                  <TimelineDot variant="outlined" sx={{ color: 'text.disabled' }}>
                    <AccessTimeIcon sx={{ fontSize: '1rem', color: 'text.disabled' }} />
                  </TimelineDot>
                  <TimelineConnector />
                </TimelineSeparator>
                <TimelineContent sx={{ py: '12px', px: 2 }}>
                  <Typography variant="subtitle2" fontWeight="bold" color="text.disabled">Under Review</Typography>
                  <Typography variant="caption" color="text.secondary">Our Trust & Safety team reviews your case (typically 3-5 business days)</Typography>
                </TimelineContent>
              </TimelineItem>

              <TimelineItem>
                <TimelineSeparator>
                  <TimelineDot variant="outlined" sx={{ color: 'text.disabled' }}>
                    <GavelIcon sx={{ fontSize: '1rem', color: 'text.disabled' }} />
                  </TimelineDot>
                  <TimelineConnector />
                </TimelineSeparator>
                <TimelineContent sx={{ py: '12px', px: 2 }}>
                  <Typography variant="subtitle2" fontWeight="bold" color="text.disabled">Admin Decision</Typography>
                  <Typography variant="caption" color="text.secondary">A final decision is made and you receive detailed feedback</Typography>
                </TimelineContent>
              </TimelineItem>

              <TimelineItem>
                <TimelineSeparator>
                  <TimelineDot variant="outlined" sx={{ color: 'text.disabled' }}>
                    <CheckCircleOutlineIcon sx={{ fontSize: '1rem', color: 'text.disabled' }} />
                  </TimelineDot>
                </TimelineSeparator>
                <TimelineContent sx={{ py: '12px', px: 2 }}>
                  <Typography variant="subtitle2" fontWeight="bold" color="text.disabled">Resolved</Typography>
                  <Typography variant="caption" color="text.secondary">Appeal is complete and your account status is updated accordingly</Typography>
                </TimelineContent>
              </TimelineItem>
            </Timeline>
          </CardContent>
        </Card>

        {/* Action Footer */}
        <Card variant="outlined" sx={{ borderRadius: '12px', border: '1px solid #e2e8f0', bgcolor: '#ffffff' }}>
          <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 2 }}>
            <Box>
              <Typography variant="subtitle2" fontWeight="bold">Need help with your appeal?</Typography>
              <Typography variant="caption" color="text.secondary">Contact our support team for guidance</Typography>
            </Box>
            <Stack direction="row" spacing={2}>
              <Button variant="outlined" color="error" sx={{ textTransform: 'none', borderRadius: '8px', px: 3 }}>
                Cancel
              </Button>
              <Button variant="outlined" sx={{ textTransform: 'none', borderRadius: '8px', px: 3, color: 'text.primary', borderColor: '#e2e8f0' }}>
                Save Draft
              </Button>
              <Button variant="contained" sx={{ bgcolor: '#2563eb', textTransform: 'none', borderRadius: '8px', px: 4, fontWeight: 'bold' }}>
                Submit Appeal
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
};

export default SubmitAppeal;
