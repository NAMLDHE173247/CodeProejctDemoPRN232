import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import requestApi from '../../apis/apis';
import {
    Box, Typography, Paper, Grid, TextField, Button,
    FormControl, Select, MenuItem, IconButton, CircularProgress,
    Tooltip, Dialog, DialogTitle, DialogContent, DialogActions,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    Checkbox, TablePagination, InputAdornment, Chip,
    Menu, List, ListItemButton, ListItemText, Collapse
} from '@mui/material';
import EmailIcon from '@mui/icons-material/Email';
import DeleteIcon from '@mui/icons-material/Delete';
import SendIcon from '@mui/icons-material/Send';
import LibraryAddIcon from '@mui/icons-material/LibraryAdd';
import SearchIcon from '@mui/icons-material/Search';
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PersonIcon from '@mui/icons-material/Person';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';

const SYSTEM_EVENTS = [
    { code: 'CUSTOM', label: 'Tùy chỉnh (Gửi tự do theo Nhóm/Cá nhân)' },
    { code: 'BAN_USER', label: 'Hệ thống Khóa tài khoản (Ban User)' },
    { code: 'UNBAN_USER', label: 'Hệ thống Mở khóa tài khoản (Unban User)' },
    { code: 'ORDER_CONFIRM', label: 'Hệ thống Xác nhận Đơn hàng' },
    { code: 'OUTBID_ALERT', label: 'Hệ thống Cảnh báo Trả giá (Outbid)' }
];

const VariableSelector = ({ availableModels, onInsert }) => {
    const [anchorEl, setAnchorEl] = useState(null);
    const open = Boolean(anchorEl);
    const [openModels, setOpenModels] = useState({});

    const handleClick = (event) => setAnchorEl(event.currentTarget);
    const handleClose = () => setAnchorEl(null);

    const toggleModel = (modelName) => {
        setOpenModels(prev => ({ ...prev, [modelName]: !prev[modelName] }));
    };

    if (!availableModels || availableModels.length === 0) return null;

    return (
        <Box sx={{ mb: 1 }}>
            <Button
                size="small"
                variant="outlined"
                startIcon={<LibraryAddIcon />}
                onClick={handleClick}
                sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, color: '#4338CA', borderColor: '#4338CA', '&:hover': { bgcolor: '#EEF2FF' } }}
            >
                [+] Chèn Biến Tự Động
            </Button>
            <Menu
                anchorEl={anchorEl}
                open={open}
                onClose={handleClose}
                PaperProps={{ style: { maxHeight: 400, minWidth: 280, borderRadius: 12, padding: 0 } }}
                MenuListProps={{ sx: { padding: 0 } }}
            >
                <List sx={{ width: '100%', bgcolor: 'background.paper', p: 0 }} component="nav">
                    {availableModels.map((model, index) => (
                        <React.Fragment key={`model-${index}`}>
                            <ListItemButton onClick={() => toggleModel(model.name)} sx={{ bgcolor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', py: 1.5 }}>
                                <ListItemText primary={model.name} primaryTypographyProps={{ fontWeight: 700, color: '#0F172A', fontSize: '0.9rem' }} />
                                {openModels[model.name] ? <ExpandLess sx={{ color: '#64748B' }} /> : <ExpandMore sx={{ color: '#64748B' }} />}
                            </ListItemButton>
                            <Collapse in={openModels[model.name]} timeout="auto" unmountOnExit>
                                <List component="div" disablePadding>
                                    {model.fields.map(field => (
                                        <MenuItem 
                                            key={field.v} 
                                            onClick={() => { onInsert(field.v); handleClose(); }}
                                            sx={{ pl: 4, py: 1, borderBottom: '1px solid #F1F5F9' }}
                                        >
                                            <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                                                <Typography variant="body2" fontWeight={600} color="#334155">{field.l}</Typography>
                                                <Typography variant="caption" sx={{ fontFamily: 'monospace', bgcolor: '#E2E8F0', px: 1, borderRadius: 1, width: 'fit-content', mt: 0.5, color: '#0F172A' }}>
                                                    {`{{${field.v}}}`}
                                                </Typography>
                                            </Box>
                                        </MenuItem>
                                    ))}
                                </List>
                            </Collapse>
                        </React.Fragment>
                    ))}
                </List>
            </Menu>
        </Box>
    );
};

const EmailManagement = () => {
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(false);
    const [bannedWords, setBannedWords] = useState([]);
    const [dbModels, setDbModels] = useState([]); // New state for DB models

    // Send Email State
    const [toEmails, setToEmails] = useState('');
    const [targetRole, setTargetRole] = useState('');
    const [selectedTemplateId, setSelectedTemplateId] = useState('');
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const [isUserDialogOpen, setIsUserDialogOpen] = useState(false);

    const systemRoles = ['Admin', 'Seller', 'Buyer'];

    // Create Template State
    const [newTemplateName, setNewTemplateName] = useState('');
    const [newTemplateSubject, setNewTemplateSubject] = useState('');
    const [newTemplateBody, setNewTemplateBody] = useState('');
    const [newTemplateCode, setNewTemplateCode] = useState('');
    const [usageTarget, setUsageTarget] = useState('CUSTOM');
    // newAvailableVariables is no longer needed as variables are dynamically selected from dbModels

    const bodyInputRef = useRef(null);
    const newBodyInputRef = useRef(null);

    useEffect(() => {
        fetchTemplates();
        fetchBannedWords();
        fetchDbModels();
    }, []);

    const fetchDbModels = async () => {
        try {
            const response = await requestApi('admin/email-templates/db-models', 'GET');
            if (response.data.success) {
                const formattedModels = response.data.data.map(m => ({
                    name: m.name === 'SystemInfo' ? 'Thông Tin Hệ Thống' : `Bảng Model: ${m.name}`,
                    fields: m.fields.map(f => ({ v: m.name === 'SystemInfo' ? f : `${m.name}.${f}`, l: f }))
                }));
                // Sort models alphabetically for better UX
                formattedModels.sort((a, b) => a.name.localeCompare(b.name));
                setDbModels(formattedModels);
            }
        } catch (error) {
            console.error('Failed to fetch DB models dynamically');
        }
    };

    const fetchBannedWords = async () => {
        try {
            const response = await requestApi('admin/email-templates/banned-words', 'GET');
            if (response.data.success) {
                setBannedWords(response.data.data);
            }
        } catch (error) {
            console.error('Failed to fetch banned words');
        }
    };

    const fetchTemplates = async () => {
        try {
            const response = await requestApi('admin/email-templates', 'GET');
            const data = response.data;
            if (data.success) {
                setTemplates(data.data);
            }
        } catch (error) {
            toast.error('Failed to load email templates');
        }
    };

    const handleTemplateSelect = (e) => {
        const id = e.target.value;
        setSelectedTemplateId(id);
        if (id) {
            const template = templates.find(t => t.id === parseInt(id));
            if (template) {
                setSubject(template.subject);
                setBody(template.bodyContent);
            }
        } else {
            setSubject('');
            setBody('');
        }
    };

    const insertVariableToBody = (variableName, isCreateForm = false) => {
        const varString = `{{${variableName}}}`;

        if (isCreateForm) {
            const input = newBodyInputRef.current;
            if (input) {
                const startPos = input.selectionStart || newTemplateBody.length;
                const newValue = newTemplateBody.substring(0, startPos) + varString + newTemplateBody.substring(input.selectionEnd || startPos);
                setNewTemplateBody(newValue);
                setTimeout(() => {
                    input.focus();
                    input.setSelectionRange(startPos + varString.length, startPos + varString.length);
                }, 0);
            } else {
                setNewTemplateBody(prev => prev + (prev && !prev.endsWith(' ') ? ' ' : '') + varString);
            }
        } else {
            const input = bodyInputRef.current;
            if (input) {
                const startPos = input.selectionStart || body.length;
                const newValue = body.substring(0, startPos) + varString + body.substring(input.selectionEnd || startPos);
                setBody(newValue);
                setTimeout(() => {
                    input.focus();
                    input.setSelectionRange(startPos + varString.length, startPos + varString.length);
                }, 0);
            } else {
                setBody(prev => prev + (prev && !prev.endsWith(' ') ? ' ' : '') + varString);
            }
        }
    };

    // Calculate variables to display for Send Email form
    const currentSendVariables = () => {
        // Since we now use Dynamic Database Reflection, we just supply dbModels to the VariableSelector!
        // No more hardcoding models per template, the admin has absolute power to use any field of any model.
        return []; // This function is now effectively deprecated for display purposes, VariableSelector handles it.
    };

    // currentCreateVariables is no longer needed as VariableSelector handles dynamic variable selection.

    const handleSendEmail = async (e) => {
        e.preventDefault();

        // Client-side banned words check
        const findBanned = (text) => {
            if (!text) return null;
            return bannedWords.find(word => text.toLowerCase().includes(word.toLowerCase()));
        };

        const bannedSub = findBanned(subject);
        if (bannedSub) return toast.error(`Tiêu đề email chứa từ cấm: ${bannedSub}`);

        const bannedBody = findBanned(body);
        if (bannedBody) return toast.error(`Nội dung email chứa từ cấm: ${bannedBody}`);

        if (!toEmails.trim() && !targetRole) {
            toast.error('Vui lòng nhập Email hoặc chọn Role để gửi');
            return;
        }

        if (!subject.trim() || !body.trim()) {
            toast.error('Vui lòng nhập tiêu đề và nội dung email');
            return;
        }

        setLoading(true);
        const emailList = toEmails.split(',').map(e => e.trim()).filter(e => e);

        try {
            const response = await requestApi('admin/email/send', 'POST', {
                toEmails: emailList.length > 0 ? emailList : null,
                targetRole: targetRole || null,
                templateId: selectedTemplateId ? parseInt(selectedTemplateId) : null,
                subject: subject,
                bodyContent: body
            });

            const data = response.data;
            if (data.success) {
                toast.success(data.message || 'Đã gửi email thành công!');
                setToEmails('');
                setTargetRole('');
                setSelectedTemplateId('');
                setSubject('');
                setBody('');
            } else {
                toast.error('Lỗi: ' + (data.message || 'Không thể gửi email'));
            }
        } catch (error) {
            console.error('Email send error:', error);
            const serverMessage = error.response?.data?.data?.message || error.response?.data?.message;
            toast.error(serverMessage ? `Lỗi từ hệ thống: ${serverMessage}` : 'Không thể kết nối đến máy chủ email');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateTemplate = async (e) => {
        e.preventDefault();

        // Client-side banned words check
        const findBanned = (text) => {
            if (!text) return null;
            return bannedWords.find(word => text.toLowerCase().includes(word.toLowerCase()));
        };

        const bannedName = findBanned(newTemplateName);
        if (bannedName) return toast.error(`Tên mẫu chứa từ cấm: ${bannedName}`);

        const bannedSub = findBanned(newTemplateSubject);
        if (bannedSub) return toast.error(`Tiêu đề mẫu chứa từ cấm: ${bannedSub}`);

        const bannedBody = findBanned(newTemplateBody);
        if (bannedBody) return toast.error(`Nội dung mẫu chứa từ cấm: ${bannedBody}`);

        try {
            const response = await requestApi('admin/email-templates', 'POST', {
                name: newTemplateName,
                subject: newTemplateSubject,
                bodyContent: newTemplateBody,
                templateCode: newTemplateCode,
                // availableVariables is no longer sent from frontend, backend will infer or not use it.
            });

            const data = response.data;
            if (data.success) {
                toast.success('Tạo template thành công');
                setNewTemplateName('');
                setNewTemplateSubject('');
                setNewTemplateBody('');
                setUsageTarget('CUSTOM');
                setNewTemplateCode('');
                // setNewAvailableVariables('user_name, user_email, system_name'); // No longer needed
                fetchTemplates();
            } else {
                toast.error('Lỗi khi tạo template');
            }
        } catch (error) {
            console.error('Template creation error:', error);
            const serverMessage = error.response?.data?.data?.message || error.response?.data?.message;
            toast.error(serverMessage ? `Lỗi: ${serverMessage}` : 'Lỗi hệ thống khi tạo template');
        }
    };

    const handleDeleteTemplate = async (id) => {
        if (!window.confirm('Bạn có chắc chắn muốn xóa mẫu email này?')) return;
        try {
            const response = await requestApi(`admin/email-templates/${id}`, 'DELETE');

            const data = response.data;
            if (data.success) {
                toast.success('Xóa template thành công');
                fetchTemplates();
            } else {
                toast.error('Lỗi khi xóa template');
            }
        } catch (error) {
            toast.error('Lỗi hệ thống khi xóa template');
        }
    };

    return (
        <Box sx={{ p: { xs: 2, md: 4 } }}>
            {/* Header */}
            <Box sx={{ mb: 4, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box sx={{ width: 44, height: 44, bgcolor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <EmailIcon sx={{ color: '#2563EB', fontSize: 24 }} />
                    </Box>
                    <Box>
                        <Typography variant="h5" fontWeight={700} color="#1E293B">Quản Lý Gửi Email</Typography>
                        <Typography variant="body2" color="text.secondary">Gửi thông báo hàng loạt và quản lý mẫu thư</Typography>
                    </Box>
                </Box>
            </Box>

            <Grid container spacing={3}>
                {/* Left Col: Send Email */}
                <Grid item xs={12} lg={6}>
                    <Paper elevation={0} sx={{ p: 4, borderRadius: 3, border: '1px solid #E5E7EB', height: '100%' }}>
                        <Typography variant="h6" fontWeight={700} color="#1E293B" mb={3} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <SendIcon sx={{ color: '#3B82F6' }} fontSize="small" /> Gửi Email Hàng Loạt
                        </Typography>

                        <Box component="form" onSubmit={handleSendEmail} sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                            <Box>
                                <Typography variant="subtitle2" sx={{ mb: 1, color: '#4B5563', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                    Nhập Email (cách nhau bởi dấu phẩy) hoặc chọn từ danh sách
                                    <Button
                                        size="small"
                                        startIcon={<GroupAddIcon />}
                                        onClick={() => setIsUserDialogOpen(true)}
                                        sx={{ textTransform: 'none', color: '#2563EB', fontWeight: 700 }}
                                    >
                                        Chọn người nhận
                                    </Button>
                                </Typography>
                                <TextField
                                    fullWidth
                                    placeholder="user1@example.com, user2@example.com..."
                                    value={toEmails}
                                    onChange={(e) => setToEmails(e.target.value)}
                                    multiline
                                    rows={2}
                                    InputProps={{
                                        sx: { borderRadius: 2 },
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <PersonIcon sx={{ color: '#94A3B8' }} />
                                            </InputAdornment>
                                        )
                                    }}
                                />
                                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                                    💡 Mẹo: Bạn có thể lọc người nhận theo Role trong bảng "Chọn người nhận".
                                </Typography>
                            </Box>

                            <FormControl fullWidth size="small">
                                <Typography variant="body2" fontWeight={600} mb={1} color="#475569">Sử dụng Mẫu (Tuỳ chọn)</Typography>
                                <Select
                                    value={selectedTemplateId}
                                    onChange={handleTemplateSelect}
                                    displayEmpty
                                    sx={{ borderRadius: 2 }}
                                >
                                    <MenuItem value=""><em>-- Không dùng mẫu --</em></MenuItem>
                                    {templates.map(t => (
                                        <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>

                            <Box>
                                <Typography variant="body2" fontWeight={600} mb={1} color="#475569">Tiêu Đề (Subject) <span style={{ color: 'red' }}>*</span></Typography>
                                <TextField
                                    fullWidth size="small" required
                                    value={subject}
                                    onChange={e => setSubject(e.target.value)}
                                    InputProps={{ sx: { borderRadius: 2 } }}
                                />
                            </Box>

                            <Box>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                                    <Typography variant="body2" fontWeight={600} color="#475569">Nội Dung Thư <span style={{ color: 'red' }}>*</span></Typography>
                                </Box>

                                {/* Variable Selector Menu (Dynamically reads Database via API) */}
                                <VariableSelector
                                    availableModels={dbModels}
                                    onInsert={(v) => insertVariableToBody(v, false)}
                                />

                                <TextField
                                    fullWidth multiline rows={8} size="small" required
                                    value={body}
                                    onChange={e => setBody(e.target.value)}
                                    inputRef={bodyInputRef}
                                    InputProps={{ sx: { borderRadius: 2 } }}
                                />
                            </Box>

                            <Button
                                type="submit"
                                variant="contained"
                                disabled={loading}
                                startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SendIcon />}
                                sx={{
                                    mt: 1, py: 1.5, textTransform: 'none', fontWeight: 700, fontSize: '1rem',
                                    borderRadius: 2, bgcolor: '#2563EB', boxShadow: 'none',
                                    '&:hover': { bgcolor: '#1D4ED8', boxShadow: 'none' }
                                }}
                            >
                                {loading ? 'Đang gửi...' : 'Gửi Email Ngay'}
                            </Button>
                        </Box>
                    </Paper>
                </Grid>

                {/* Right Col: Templates */}
                <Grid item xs={12} lg={6}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, height: '100%' }}>
                        {/* Create Template */}
                        <Paper elevation={0} sx={{ p: 4, borderRadius: 3, border: '1px solid #E5E7EB' }}>
                            <Typography variant="h6" fontWeight={700} color="#1E293B" mb={3} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <LibraryAddIcon sx={{ color: '#10B981' }} fontSize="small" /> Tạo Mẫu Email Mới
                            </Typography>
                            <Box component="form" onSubmit={handleCreateTemplate} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                                    <Box sx={{ flex: 1, minWidth: '200px' }}>
                                        <Typography variant="caption" fontWeight={600} color="text.secondary" mb={0.5} display="block">Tên Gọi Mẫu</Typography>
                                        <TextField
                                            fullWidth size="small" required
                                            value={newTemplateName}
                                            onChange={e => setNewTemplateName(e.target.value)}
                                            InputProps={{ sx: { borderRadius: 2 } }}
                                        />
                                    </Box>
                                    <Box sx={{ flex: 1, minWidth: '200px' }}>
                                        <Typography variant="caption" fontWeight={600} color="text.secondary" mb={0.5} display="block">Tiêu Đề (Subject)</Typography>
                                        <TextField
                                            fullWidth size="small" required
                                            value={newTemplateSubject}
                                            onChange={(e) => setNewTemplateSubject(e.target.value)}
                                            InputProps={{ sx: { borderRadius: 2 } }}
                                        />
                                    </Box>
                                </Box>

                                <Box>
                                    <Typography variant="caption" fontWeight={600} color="text.secondary" mb={0.5} display="block">Mục Đích Sử Dụng (Tự Động Sinh Biến)<span style={{ color: 'red' }}>*</span></Typography>
                                    <FormControl fullWidth size="small">
                                        <Select
                                            value={usageTarget}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                setUsageTarget(val);
                                                if (val !== 'CUSTOM') {
                                                    const ev = SYSTEM_EVENTS.find(x => x.code === val);
                                                    if (ev) {
                                                        setNewTemplateCode(ev.code);
                                                        // setNewAvailableVariables(ev.variables); // No longer needed
                                                    }
                                                } else {
                                                    setNewTemplateCode('');
                                                    // setNewAvailableVariables('user_name, user_email, system_name'); // No longer needed
                                                }
                                            }}
                                            sx={{ borderRadius: 2 }}
                                        >
                                            {SYSTEM_EVENTS.map(ev => (
                                                <MenuItem key={ev.code} value={ev.code}>{ev.label}</MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                </Box>

                                {usageTarget === 'CUSTOM' && (
                                    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                                        <Box sx={{ flex: 1, minWidth: '200px' }}>
                                            <Typography variant="caption" fontWeight={600} color="text.secondary" mb={0.5} display="block">Mã Định Danh (Template Code) <span style={{ color: 'red' }}>*</span></Typography>
                                            <TextField
                                                fullWidth size="small" required
                                                placeholder="VD: KHUYEN_MAI_01"
                                                value={newTemplateCode}
                                                onChange={e => setNewTemplateCode(e.target.value)}
                                                InputProps={{ sx: { borderRadius: 2 } }}
                                            />
                                        </Box>
                                        <Box sx={{ flex: 1, minWidth: '200px' }}>
                                            <Typography variant="caption" fontWeight={600} color="text.secondary" mb={0.5} display="block">Các Biến Hỗ Trợ Ghi Chú</Typography>
                                            <TextField
                                                fullWidth size="small"
                                                placeholder="VD: user_name, reason..."
                                                // value={newAvailableVariables} // No longer needed
                                                // onChange={(e) => setNewAvailableVariables(e.target.value)} // No longer needed
                                                InputProps={{ sx: { borderRadius: 2 } }}
                                            />
                                        </Box>
                                    </Box>
                                )}
                                <Box>
                                    <Typography variant="caption" fontWeight={600} color="text.secondary" mb={0.5} display="block">Nội Dung Template</Typography>

                                    {/* Variable Selector Menu for Create (Dynamically reads Database via API) */}
                                    <VariableSelector
                                        availableModels={dbModels}
                                        onInsert={(v) => insertVariableToBody(v, true)}
                                    />

                                    <TextField
                                        fullWidth multiline rows={10} size="small" required
                                        value={newTemplateBody}
                                        onChange={e => setNewTemplateBody(e.target.value)}
                                        inputRef={newBodyInputRef}
                                        InputProps={{ sx: { borderRadius: 2 } }}
                                    />
                                </Box>
                                <Button
                                    type="submit" variant="contained"
                                    sx={{
                                        py: 1.2, textTransform: 'none', fontWeight: 700, borderRadius: 2,
                                        bgcolor: '#10B981', boxShadow: 'none', mt: 1,
                                        '&:hover': { bgcolor: '#059669', boxShadow: 'none' }
                                    }}
                                >
                                    Lưu Mẫu Này
                                </Button>
                            </Box>
                        </Paper>

                        {/* List Templates */}
                        <Paper elevation={0} sx={{ p: 4, borderRadius: 3, border: '1px solid #E5E7EB', flex: 1, display: 'flex', flexDirection: 'column' }}>
                            <Typography variant="h6" fontWeight={700} color="#1E293B" mb={2} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span>Thư Viện Mẫu</span>
                                <Typography component="span" variant="body2" sx={{ bgcolor: '#EFF6FF', color: '#2563EB', px: 1.5, py: 0.5, borderRadius: 5, fontWeight: 700 }}>
                                    {templates.length}
                                </Typography>
                            </Typography>

                            <Box sx={{ flex: 1, overflowY: 'auto', pr: 1, maxHeight: 1000, display: 'flex', flexDirection: 'column', gap: 2 }}>
                                {templates.length === 0 ? (
                                    <Typography color="text.secondary" align="center" sx={{ py: 6 }}>Chưa có mẫu nào.</Typography>
                                ) : (
                                    templates.map(t => (
                                        <Paper key={t.id} variant="outlined" sx={{ p: 2, borderRadius: 2, position: 'relative', borderColor: '#E2E8F0', bgcolor: '#F8FAFC', '&:hover .delete-btn': { opacity: 1, visibility: 'visible' } }}>
                                            <Typography variant="subtitle2" fontWeight={700} color="#0F172A">{t.name}</Typography>

                                            <Box sx={{ mt: 1, mb: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                                                <Chip label={t.templateCode} size="small" sx={{ bgcolor: '#E0E7FF', color: '#4338CA', fontWeight: 700, fontSize: '0.7rem' }} />
                                                {t.availableVariables && (
                                                    <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center' }}>
                                                        Các biến: <Typography component="span" variant="caption" fontWeight={700} color="#1E293B" ml={0.5}>{t.availableVariables}</Typography>
                                                    </Typography>
                                                )}
                                            </Box>

                                            <Typography variant="body2" fontWeight={600} color="#334155" sx={{ mt: 0.5 }}>Chủ đề: {t.subject}</Typography>
                                            <Typography variant="body2" color="#64748B" sx={{ mt: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                {t.bodyContent}
                                            </Typography>
                                            <Tooltip title="Xóa mẫu này" placement="top">
                                                <IconButton
                                                    className="delete-btn"
                                                    size="small"
                                                    onClick={() => handleDeleteTemplate(t.id)}
                                                    sx={{ position: 'absolute', top: 8, right: 8, color: '#EF4444', bgcolor: '#FEF2F2', opacity: 0, visibility: 'hidden', transition: 'all 0.2s', '&:hover': { bgcolor: '#FEE2E2' } }}
                                                >
                                                    <DeleteIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                        </Paper>
                                    ))
                                )}
                            </Box>
                        </Paper>
                    </Box>
                </Grid>
            </Grid>
            {/* User Selection Dialog */}
            <UserSelectionDialog
                open={isUserDialogOpen}
                roles={systemRoles}
                onClose={() => setIsUserDialogOpen(false)}
                onSelect={(selectedEmails) => {
                    const currentEmails = toEmails ? toEmails.split(',').map(e => e.trim()).filter(e => e) : [];
                    const newEmails = [...new Set([...currentEmails, ...selectedEmails])];
                    setToEmails(newEmails.join(', '));
                    setIsUserDialogOpen(false);
                }}
            />
        </Box>
    );
};

// --- Sub-component: User Selection Dialog ---
const UserSelectionDialog = ({ open, onClose, onSelect, roles = [] }) => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [targetRole, setTargetRole] = useState('All');
    const [selectedUsers, setSelectedUsers] = useState([]);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(5);
    const [totalItems, setTotalItems] = useState(0);

    useEffect(() => {
        if (open) {
            fetchUsers();
        } else {
            // Reset state when closing
            setSearchTerm('');
            setTargetRole('All');
            setSelectedUsers([]);
            setPage(0);
        }
    }, [open, page, rowsPerPage, searchTerm, targetRole]);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const roleQuery = targetRole ? `&role=${targetRole}` : '';
            const response = await requestApi(`user?page=${page + 1}&pageSize=${rowsPerPage}&searchTerm=${searchTerm}${roleQuery}`, 'GET');
            if (response.data.status === "SUCCESS") {
                setUsers(response.data.data.items);
                setTotalItems(response.data.data.totalItems);
            }
        } catch (error) {
            toast.error('Không thể tải danh sách người dùng');
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        if (e) e.preventDefault();
        setPage(0);
        // fetchUsers will be triggered by useEffect
    };

    const handleRoleChange = (e) => {
        setTargetRole(e.target.value);
        setPage(0);
        // fetchUsers will be triggered by useEffect
    };

    const handleToggleUser = (email) => {
        if (selectedUsers.includes(email)) {
            setSelectedUsers(selectedUsers.filter(e => e !== email));
        } else {
            setSelectedUsers([...selectedUsers, email]);
        }
    };

    const handleSelectAll = (event) => {
        if (event.target.checked) {
            const newSelections = users.map(u => u.email).filter(e => !selectedUsers.includes(e));
            setSelectedUsers([...selectedUsers, ...newSelections]);
        } else {
            const emailsOnPage = users.map(u => u.email);
            setSelectedUsers(selectedUsers.filter(e => !emailsOnPage.includes(e)));
        }
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: '#F8FAFC' }}>
                <PersonIcon color="primary" />
                <Typography variant="h6" fontWeight={700}>Chọn người nhận</Typography>
            </DialogTitle>
            <DialogContent dividers>
                <Box component="form" onSubmit={handleSearch} sx={{ mb: 3, display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                    <TextField
                        sx={{ flex: 1, minWidth: '200px' }}
                        size="small"
                        placeholder="Tìm theo tên hoặc email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon sx={{ color: '#94A3B8' }} />
                                </InputAdornment>
                            ),
                            sx: { borderRadius: 2 }
                        }}
                    />

                    <FormControl size="small" sx={{ minWidth: '180px' }}>
                        <Select
                            value={targetRole || 'All'}
                            onChange={handleRoleChange}
                            displayEmpty
                            sx={{ borderRadius: 2 }}
                        >
                            <MenuItem value="All"><em>-- Tất cả vai trò --</em></MenuItem>
                            {roles.map(role => (
                                <MenuItem key={role} value={role}>{role}</MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    <Button variant="contained" type="submit" sx={{ borderRadius: 2, px: 3, textTransform: 'none', fontWeight: 700 }}>
                        TÌM
                    </Button>
                </Box>

                <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E2E8F0', borderRadius: 2 }}>
                    <Table size="small">
                        <TableHead sx={{ bgcolor: '#F1F5F9' }}>
                            <TableRow>
                                <TableCell padding="checkbox">
                                    <Checkbox
                                        indeterminate={selectedUsers.length > 0 && selectedUsers.length < users.length}
                                        checked={users.length > 0 && users.every(u => selectedUsers.includes(u.email))}
                                        onChange={handleSelectAll}
                                    />
                                </TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Người dùng</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Vai trò</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={4} align="center" sx={{ py: 3 }}>
                                        <CircularProgress size={24} />
                                    </TableCell>
                                </TableRow>
                            ) : users.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} align="center" sx={{ py: 3 }}>
                                        <Typography color="textSecondary">Không tìm thấy người dùng nào</Typography>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                users.map((user) => (
                                    <TableRow key={user.id} hover>
                                        <TableCell padding="checkbox">
                                            <Checkbox
                                                checked={selectedUsers.includes(user.email)}
                                                onChange={() => handleToggleUser(user.email)}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2" fontWeight={600}>{user.name}</Typography>
                                        </TableCell>
                                        <TableCell>{user.email}</TableCell>
                                        <TableCell>
                                            <Chip
                                                label={user.role}
                                                size="small"
                                                sx={{
                                                    fontSize: '0.7rem',
                                                    fontWeight: 700,
                                                    bgcolor: user.role === 'Admin' ? '#FEE2E2' : '#E0F2FE',
                                                    color: user.role === 'Admin' ? '#991B1B' : '#075985'
                                                }}
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>

                <TablePagination
                    component="div"
                    count={totalItems}
                    page={page}
                    onPageChange={(e, newPage) => setPage(newPage)}
                    rowsPerPage={rowsPerPage}
                    onRowsPerPageChange={(e) => {
                        setRowsPerPage(parseInt(e.target.value, 10));
                        setPage(0);
                    }}
                    rowsPerPageOptions={[5, 10, 25]}
                    labelRowsPerPage="Số dòng:"
                    sx={{ border: 'none' }}
                />

                {selectedUsers.length > 0 && (
                    <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        <Typography variant="caption" sx={{ width: '100%', mb: 0.5, fontWeight: 700, color: '#64748B' }}>
                            Đã chọn ({selectedUsers.length}):
                        </Typography>
                        {selectedUsers.map(email => (
                            <Chip
                                key={email}
                                label={email}
                                size="small"
                                onDelete={() => setSelectedUsers(selectedUsers.filter(e => e !== email))}
                                sx={{ borderRadius: 1.5, bgcolor: '#EFF6FF', color: '#1D4ED8' }}
                            />
                        ))}
                    </Box>
                )}
            </DialogContent>
            <DialogActions sx={{ p: 2, bgcolor: '#F8FAFC' }}>
                <Button onClick={onClose} sx={{ color: '#64748B' }}>Hủy</Button>
                <Button
                    variant="contained"
                    onClick={() => onSelect(selectedUsers)}
                    disabled={selectedUsers.length === 0}
                    startIcon={<CheckCircleIcon />}
                    sx={{ borderRadius: 2, px: 3 }}
                >
                    Xác nhận
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default EmailManagement;
