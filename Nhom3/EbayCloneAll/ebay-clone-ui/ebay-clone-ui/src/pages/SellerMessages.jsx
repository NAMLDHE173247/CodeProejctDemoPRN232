import React, { useState, useEffect } from "react";
import { safetyApi } from "../apis/safetyApi";
import {
  Box,
  Typography,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Divider,
  Paper,
  Button,
  TextField,
  Chip,
  IconButton,
  CircularProgress,
  Stack,
  Alert,
  Avatar,
  Tab,
  Tabs,
  InputAdornment,
  Breadcrumbs,
  Link as MuiLink,
  Checkbox,
  FormControlLabel
} from "@mui/material";
import {
  Search as SearchIcon,
  MarkEmailRead as MarkEmailReadIcon,
  SupportAgent as SupportAgentIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  CheckCircle as CheckCircleIcon,
  Email as EmailIcon,
  Delete as DeleteIcon,
  Archive as ArchiveIcon,
  KeyboardArrowLeft as KeyboardArrowLeftIcon,
  Refresh as RefreshIcon,
  NavigateNext as NavigateNextIcon
} from "@mui/icons-material";
import { toast } from "sonner";
import { BASE_SERVER_URL } from "../constants/apiEndpoints";

const SellerMessages = () => {
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState([]);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [subTab, setSubTab] = useState("ebay"); // "members", "ebay"
  
  // Appeal Form States
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [appealText, setAppealText] = useState("My account has been suspended for sales or purchases on ebay.com, i want to know why and how can i get my account back to normal");
  const [responses, setResponses] = useState({}); // { questionId: answer }
  const [sendCopy, setSendCopy] = useState(false);

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const fetchData = async (keepSelectedId = null) => {
    setLoading(true);
    try {
      const [alertsRes, casesRes] = await Promise.all([
        safetyApi.getAlerts(),
        safetyApi.getCases()
      ]);

      const alerts = (alertsRes.data || []).map(a => ({ ...a, msgType: 'alert' }));
      const cases = (casesRes.data || []).map(c => ({ ...c, msgType: 'case' }));
      
      const allMsgs = [...alerts, ...cases].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setMessages(allMsgs);

      // Always update selectedMessage to its refreshed version (so appealStep transitions)
      const idToFind = keepSelectedId || selectedMessage?.id;
      const typeToFind = keepSelectedId ? null : selectedMessage?.msgType;
      if (idToFind) {
        const refreshed = allMsgs.find(m => m.id === idToFind && (typeToFind ? m.msgType === typeToFind : true));
        if (refreshed) setSelectedMessage(refreshed);
      } else if (allMsgs.length > 0) {
        setSelectedMessage(allMsgs[0]);
      }
    } catch (error) {
      toast.error(`Failed to load messages from backend. Please ensure backend is running on ${BASE_SERVER_URL}`);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSelectMessage = (msg) => {
    setSelectedMessage(msg);
    setShowEmailForm(false);
    if (msg.msgType === 'alert' && !msg.isRead) {
      safetyApi.markAlertRead(msg.id).then(() => {
        setMessages(prev => prev.map(m => m.id === msg.id && m.msgType === 'alert' ? { ...m, isRead: true } : m));
      });
    }
  };

  const handleInitiateAppeal = async () => {
    if (!appealText.trim()) {
      toast.error("Please enter a reason for appeal");
      return;
    }
    const caseId = selectedMessage.id;
    try {
      await safetyApi.initiateAppeal(caseId, appealText);
      toast.success("Appeal initiated! Please answer the questions below.");
      setShowEmailForm(false);
      await fetchData(caseId); // refresh and keep selected case
    } catch (err) {
      const msg = err?.response?.data?.message || '';
      // If appeal already initiated, just re-fetch and show the case with questions
      if (msg.toLowerCase().includes('already') || err?.response?.status === 400) {
        toast.info("Your appeal is already in progress. Showing your case.");
        setShowEmailForm(false);
        await fetchData(caseId);
      } else {
        toast.error("Failed to initiate appeal: " + (msg || 'Unknown error'));
        console.error(err);
      }
    }
  };

  const handleSubmitResponse = async () => {
    const caseId = selectedMessage.id;
    try {
      const responseJson = JSON.stringify(responses);
      await safetyApi.submitResponse(caseId, responseJson);
      toast.success("Response submitted successfully!");
      setResponses({});
      await fetchData(caseId); // refresh and stay on the same case -> shows Step 3 "Thank you"
    } catch (err) {
      toast.error("Failed to submit response: " + (err?.response?.data?.message || ''));
    }
  };

  const renderEmailUsForm = () => {
    return (
      <Box sx={{ bgcolor: 'white', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
        {/* eBay Header for Form */}
        <Box sx={{ px: 4, py: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #eee' }}>
           <img src="https://upload.wikimedia.org/wikipedia/commons/1/1b/EBay_logo.svg" alt="eBay" style={{ height: 35 }} />
        </Box>
        
        <Box sx={{ px: 4, py: 3, flex: 1 }}>
          {/* Breadcrumbs */}
          <Breadcrumbs separator={<NavigateNextIcon sx={{ fontSize: '1rem', color: '#707070' }} />} sx={{ mb: 2 }}>
            <MuiLink underline="hover" color="#707070" href="/" sx={{ fontSize: '0.75rem' }}>Home</MuiLink>
            <MuiLink underline="hover" color="#707070" href="#" sx={{ fontSize: '0.75rem' }}>Customer Service</MuiLink>
            <Typography variant="caption" sx={{ color: '#707070', fontSize: '0.75rem' }}>Email us</Typography>
          </Breadcrumbs>

          <Typography variant="h4" sx={{ mb: 4, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#333' }}>Email us</Typography>

          <Box sx={{ mb: 4, bgcolor: '#f2f2f2', p: 2, borderRadius: 0, border: '1px solid #e5e5e5' }}>
             <Typography variant="body2" sx={{ mb: 0.5, color: '#333' }}><strong>To:</strong> eBay Customer Service</Typography>
             <Typography variant="body2" sx={{ mb: 0.5, color: '#333' }}><strong>From:</strong> {user.fullName || user.username || 'User'}</Typography>
             <Typography variant="body2" sx={{ color: '#333' }}><strong>Subject:</strong> Account holds, restrictions, and suspensions</Typography>
          </Box>

          <Typography variant="body1" sx={{ mb: 2, color: '#333', fontSize: '0.95rem' }}>Please provide a brief description of your issue.</Typography>
          
          <TextField
            multiline
            rows={10}
            fullWidth
            value={appealText}
            onChange={(e) => setAppealText(e.target.value)}
            sx={{
              bgcolor: 'white',
              '& .MuiOutlinedInput-root': {
                borderRadius: 0,
                '& fieldset': { borderColor: '#ccc' },
                '&:hover fieldset': { borderColor: '#999' },
                '&.Mui-focused fieldset': { borderColor: '#0053a0', borderWidth: 1 },
              }
            }}
          />
          <Typography variant="caption" sx={{ color: '#767676', display: 'block', mt: 1 }}>
            {10000 - appealText.length} characters left. Don't include HTML or JavaScript.
          </Typography>

          <Box sx={{ mt: 3, display: 'flex', alignItems: 'center' }}>
             <Checkbox 
              size="small"
              checked={sendCopy} 
              onChange={(e) => setSendCopy(e.target.checked)} 
              sx={{ color: '#767676', '&.Mui-checked': { color: '#0053a0' }, p: 0, mr: 1 }} 
             />
             <Typography variant="body2" sx={{ color: '#333' }}>Send a copy of this help request to my email.</Typography>
          </Box>

          <Button 
            variant="contained" 
            onClick={handleInitiateAppeal}
            sx={{ 
              mt: 5, 
              bgcolor: '#0053a0', 
              borderRadius: '3px', 
              px: 6, 
              py: 1,
              textTransform: 'none',
              fontSize: '0.9rem',
              fontWeight: 'bold',
              boxShadow: 'none',
              '&:hover': { bgcolor: '#004586', boxShadow: 'none' }
            }}
          >
            Send
          </Button>
        </Box>
      </Box>
    );
  };

  const renderMessageContent = () => {
    if (!selectedMessage) return <Box sx={{ p: 4, textAlign: 'center' }}><Typography color="text.secondary">Select a message to view</Typography></Box>;

    if (showEmailForm) return renderEmailUsForm();

    if (selectedMessage.msgType === 'alert') {
      const isSuspension = selectedMessage.title?.toLowerCase().includes('tạm ngưng') || 
                          selectedMessage.title?.toLowerCase().includes('suspended') ||
                          selectedMessage.message?.toLowerCase().includes('tạm ngưng') ||
                          selectedMessage.message?.toLowerCase().includes('suspended');

      return (
        <Box sx={{ p: 4 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
            <Box>
              {/* If it's a suspension, we might want to override the title if it's generic, 
                  but usually we just show the title from backend. */}
              <Typography variant="h4" fontWeight="bold" sx={{ color: '#111827', mb: 1 }}>
                {selectedMessage.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">From: eBay Trust & Safety</Typography>
              <Typography variant="body2" color="text.secondary">Date: {new Date(selectedMessage.createdAt).toLocaleString()}</Typography>
            </Box>
            <img src="https://upload.wikimedia.org/wikipedia/commons/1/1b/EBay_logo.svg" alt="eBay" style={{ height: 40 }} />
          </Box>
          <Divider sx={{ mb: 3 }} />
          
          <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, color: '#374151' }}>
            {isSuspension ? (
              <>
                Tài khoản của bạn đã bị tạm ngưng do vi phạm chính sách của chúng tôi. 
                Để tiếp tục bán hàng, bạn cần cung cấp thêm thông tin chứng minh hoạt động kinh doanh của mình.
              </>
            ) : (
              selectedMessage.message
            )}
          </Typography>
          
          {isSuspension && (
            <Box sx={{ mt: 6, p: 4, bgcolor: '#f8fafc', borderRadius: 2, border: '1px solid #e2e8f0', maxWidth: 600 }}>
               <Typography variant="h6" fontWeight="bold" gutterBottom>Need help?</Typography>
               <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  If you have any questions or concerns, just get in touch. We're here to help.
               </Typography>
               <Button 
                variant="contained" 
                sx={{ 
                  bgcolor: '#3665f3', 
                  borderRadius: '80px', 
                  textTransform: 'none',
                  px: 4,
                  py: 1.5,
                  fontWeight: 'bold',
                  boxShadow: 'none',
                  '&:hover': { bgcolor: '#2b52cc' }
                }}
                onClick={() => {
                  const companionCase = messages.find(m => m.msgType === 'case' && m.status === 'Open' && m.appealStep === 0);
                  if (companionCase) {
                    setSelectedMessage(companionCase);
                    setShowEmailForm(true);
                  } else {
                    toast.info("No open appeal case found for this alert.");
                  }
                }}
               >
                 Help and Contact
               </Button>
            </Box>
          )}
        </Box>
      );
    }

    // Case Content (Appeal Flow)
    const predefinedQuestions = [
      "1. What types of products you want to sell on eBay (write in detail what kind of products and manufacturers)?",
      "2. Do you have these in stock?",
      "3. Who is your supplier for these items?",
      "4. What number of products you plan to exhibit on the site?",
      "5. If the goods are new or used?",
      "6. How fast you will send the goods after receiving the payment?",
      "7. What shipping service you plan to use?",
      "8. You are going to use the tracking number and delivery confirmation?",
      "9. Do you have any other eBay accounts to make purchases or sales?",
      "10. Is the registered address valid?",
      "11. Please explain the location of items which you want to list on the site.",
      "12. Do you have proof of merchandise or receipts/invoices from your supplier/manufacturer/store?"
    ];

    const companyQuestions = [
      "1. The name of your firm?",
      "2. Do you have a website or physical store? Both? If you have a website, enter its URL-address.",
      "3. Enter your taxpayer identification number."
    ];
    
    return (
      <Box sx={{ p: 4 }}>
         <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
            <Box>
              <Typography variant="h5" fontWeight="bold" gutterBottom>{selectedMessage.summary}</Typography>
              <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                <Chip label={selectedMessage.status} color={selectedMessage.status === 'Resolved' ? 'success' : 'warning'} size="small" />
                <Chip label={`Step ${selectedMessage.appealStep}/4`} variant="outlined" size="small" />
              </Box>
              <Typography variant="body2" color="text.secondary">Ref: #CASE-{selectedMessage.id}</Typography>
            </Box>
            <Avatar sx={{ bgcolor: '#3665f3' }}><SupportAgentIcon /></Avatar>
          </Box>
          <Divider sx={{ mb: 3 }} />

          {/* Step 0: Initial State (Suspended) */}
          {selectedMessage.appealStep === 0 && (
            <Stack spacing={3}>
              <Alert severity="error">
                Your account is currently suspended. You need to contact us to initiate an appeal.
              </Alert>
              <Box>
                <Button 
                  variant="contained" 
                  onClick={() => setShowEmailForm(true)}
                  sx={{ bgcolor: '#3665f3', borderRadius: 4, textTransform: 'none' }}
                >
                  Go to help and contact
                </Button>
              </Box>
            </Stack>
          )}

          {/* Step 1: Initiated, waiting for inquiry */}
          {selectedMessage.appealStep === 1 && (
            <Box>
              <Alert severity="info" sx={{ mb: 4 }}>
                We've received your appeal request. Our Trust & Safety team is reviewing the information you provided. We will get back to you within 24-48 hours.
              </Alert>
              <Paper variant="outlined" sx={{ p: 3, bgcolor: '#f9fafb' }}>
                <Typography variant="subtitle2" fontWeight="bold" gutterBottom>Your message to us:</Typography>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{selectedMessage.appealText}</Typography>
              </Paper>
            </Box>
          )}

          {/* Step 2: Inquiry Sent, waiting for seller response */}
          {selectedMessage.appealStep === 2 && (
            <Stack spacing={4}>
              <Box sx={{ mb: 2 }}>
                <Typography variant="body1" sx={{ color: '#1f2937', lineHeight: 1.6 }}>
                  Once you will reply us with the answers, we will surely look into it and we will get back to you within 24-48 hours. am waiting for your reply.
                </Typography>
              </Box>
              
              <Stack spacing={3}>
                {predefinedQuestions.map((q, idx) => (
                  <Box key={idx}>
                    <Typography variant="body2" sx={{ fontWeight: 500, mb: 1 }}>{q}</Typography>
                    <TextField 
                      fullWidth multiline rows={2} placeholder="Your answer..." size="small"
                      value={responses[`q${idx+1}`] || ""}
                      onChange={e => setResponses(prev => ({...prev, [`q${idx+1}`]: e.target.value}))}
                      sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1 } }}
                    />
                  </Box>
                ))}
              </Stack>

              <Box sx={{ mt: 2, p: 3, bgcolor: '#f9fafb', borderRadius: 2 }}>
                <Typography variant="subtitle2" fontWeight="bold" sx={{ mb: 2 }}>
                  If you are registered as a company, please answer the following questions.
                </Typography>
                <Stack spacing={3}>
                  {companyQuestions.map((q, idx) => (
                    <Box key={`c-${idx}`}>
                      <Typography variant="body2" sx={{ fontWeight: 500, mb: 1 }}>{q}</Typography>
                      <TextField 
                        fullWidth size="small" 
                        value={responses[`c${idx+1}`] || ""}
                        onChange={e => setResponses(prev => ({...prev, [`c${idx+1}`]: e.target.value}))}
                        sx={{ bgcolor: 'white', '& .MuiOutlinedInput-root': { borderRadius: 1 } }}
                      />
                    </Box>
                  ))}
                </Stack>
              </Box>

              <Box sx={{ pt: 4, borderTop: '1px solid #e5e7eb' }}>
                <Typography variant="body2" sx={{ mb: 2 }}>Kind regards,</Typography>
                <Typography variant="body2" fontWeight="bold" sx={{ mb: 4 }}>Shilpi S.</Typography>
                <Typography variant="body2" sx={{ mb: 4 }}>eBay Customer Service</Typography>
                
                <Button 
                  variant="contained" 
                  onClick={handleSubmitResponse}
                  sx={{ 
                    bgcolor: '#3665f3', 
                    borderRadius: '80px', 
                    px: 8, 
                    py: 1.5,
                    textTransform: 'none',
                    fontWeight: 'bold',
                    boxShadow: 'none',
                    '&:hover': { bgcolor: '#2b52cc' }
                  }}
                >
                  Send Response
                </Button>
              </Box>
            </Stack>
          )}

          {/* Step 3: Response Submitted */}
          {selectedMessage.appealStep === 3 && (
            <Stack spacing={2}>
              <Alert icon={<CheckCircleIcon />} severity="success">
                Thank you for your response. Your case is now under final review.
              </Alert>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#f8fafc' }}>
                <Typography variant="subtitle2" fontWeight="bold" gutterBottom>Review Status:</Typography>
                <Typography variant="body2">Our specialists are analyzing your answers. This typically takes 24-48 hours. You will receive a notification once a decision is made.</Typography>
              </Paper>
            </Stack>
          )}

          {/* Step 4: Completed */}
          {selectedMessage.appealStep === 4 && (
            <Stack spacing={2}>
              <Alert severity={selectedMessage.status === 'Resolved' ? 'success' : 'error'}>
                Decision reached: {selectedMessage.status === 'Resolved' ? 'Your account has been reinstated.' : 'Appeal rejected. The suspension remains in effect.'}
              </Alert>
              {selectedMessage.recommendedAction && (
                <Box sx={{ mt: 2 }}>
                   <Typography variant="subtitle2" fontWeight="bold">Admin Feedback:</Typography>
                   <Paper variant="outlined" sx={{ p: 2, mt: 1 }}>{selectedMessage.recommendedAction}</Paper>
                </Box>
              )}
            </Stack>
          )}
      </Box>
    );
  };

  return (
    <Box sx={{ display: 'flex', height: 'calc(100vh - 64px)', bgcolor: '#ffffff' }}>
      {/* Sidebar - Navigation */}
      <Box sx={{ width: 240, minWidth: 200, borderRight: '1px solid #e5e7eb', p: 2, display: { xs: 'none', md: 'block' } }}>
        <Typography variant="h6" fontWeight="bold" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
          <EmailIcon fontSize="small" /> Messages
        </Typography>
        
        <List sx={{ '& .MuiListItemButton-root': { borderRadius: 1, mb: 0.5 } }}>
          <ListItemButton selected={subTab === 'members'} onClick={() => setSubTab('members')}>
            <ListItemText primary="From members" primaryTypographyProps={{ fontSize: '0.9rem' }} />
          </ListItemButton>
          <ListItemButton selected={subTab === 'ebay'} onClick={() => setSubTab('ebay')}>
            <ListItemText primary="From eBay" primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: 'bold' }} />
          </ListItemButton>
          <ListItemButton>
             <ListItemText primary="Unread" primaryTypographyProps={{ fontSize: '0.9rem' }} />
          </ListItemButton>
          <Divider sx={{ my: 1 }} />
          <ListItemButton>
             <ListItemText primary="Sent" primaryTypographyProps={{ fontSize: '0.9rem' }} />
          </ListItemButton>
          <ListItemButton>
             <ListItemText primary="Archive" primaryTypographyProps={{ fontSize: '0.9rem' }} />
          </ListItemButton>
        </List>
      </Box>

      {/* Middle Column - Message List */}
      <Box sx={{ width: 400, minWidth: 350, borderRight: '1px solid #e5e7eb', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ p: 2, borderBottom: '1px solid #e5e7eb' }}>
          <TextField
             fullWidth size="small" placeholder="Search all member messages"
             InputProps={{ startAdornment: (<InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>) }}
          />
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', p: 1, bgcolor: '#f9fafb' }}>
           <IconButton size="small" onClick={fetchData}><RefreshIcon fontSize="small" /></IconButton>
           <Box>
             <IconButton size="small"><ArchiveIcon fontSize="small" /></IconButton>
             <IconButton size="small"><DeleteIcon fontSize="small" /></IconButton>
           </Box>
        </Box>
        
        <List sx={{ flex: 1, overflowY: 'auto', p: 0 }}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress size={24} /></Box>
          ) : messages.length === 0 ? (
            <Typography variant="body2" sx={{ p: 4, textAlign: 'center' }} color="text.secondary">No messages found</Typography>
          ) : (
            messages.map((msg) => (
              <ListItemButton 
                key={`${msg.msgType}-${msg.id}`} 
                divider 
                selected={selectedMessage?.id === msg.id && selectedMessage?.msgType === msg.msgType}
                onClick={() => handleSelectMessage(msg)}
                sx={{ 
                  flexDirection: 'column', alignItems: 'flex-start', py: 2,
                  bgcolor: (msg.msgType === 'alert' && !msg.isRead) ? '#eff6ff' : 'inherit'
                }}
              >
                <Box sx={{ display: 'flex', width: '100%', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="subtitle2" fontWeight={ (msg.msgType === 'alert' && !msg.isRead) ? "bold" : "normal"}>
                    {msg.msgType === 'alert' ? 'eBay' : 'System Support'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {new Date(msg.createdAt).toLocaleDateString()}
                  </Typography>
                </Box>
                <Typography 
                  variant="body2" noWrap sx={{ width: '100%', fontWeight: (msg.msgType === 'alert' && !msg.isRead) ? "bold" : "normal" }}
                >
                  {msg.msgType === 'alert' ? msg.title : msg.summary}
                </Typography>
                {msg.msgType === 'case' && (
                  <Chip label={`Case #${msg.id}`} size="small" variant="outlined" sx={{ mt: 1, height: 20, fontSize: '0.65rem' }} />
                )}
              </ListItemButton>
            ))
          )}
        </List>
      </Box>

      {/* Right Column - Details */}
      <Box sx={{ flex: 2, overflowY: 'auto' }}>
        {renderMessageContent()}
      </Box>
    </Box>
  );
};

export default SellerMessages;
