import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, TextField, Button,
  IconButton, InputAdornment, Divider, Link,
  Select, MenuItem, CircularProgress
} from '@mui/material';
import {
  Visibility, VisibilityOff,
  Google, Facebook, Apple, QuestionMark,
  ArrowBack
} from '@mui/icons-material';
import requestApi from '../apis/apis';

const COUNTRY_CODES = [
  { code: '+84', country: 'VN', flag: '🇻🇳', label: 'Vietnam' },
  { code: '+1', country: 'US', flag: '🇺🇸', label: 'United States' },
  { code: '+44', country: 'UK', flag: '🇬🇧', label: 'United Kingdom' },
  { code: '+81', country: 'JP', flag: '🇯🇵', label: 'Japan' },
  { code: '+82', country: 'KR', flag: '🇰🇷', label: 'South Korea' },
  { code: '+86', country: 'CN', flag: '🇨🇳', label: 'China' },
];

export default function RegisterPage() {
  const navigate = useNavigate();

  // Step: 1 = Form, 2 = Phone, 3 = OTP
  const [step, setStep] = useState(1);
  const [isPersonal, setIsPersonal] = useState(true);

  // Personal State
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');

  // Business State
  const [businessName, setBusinessName] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [businessLocation, setBusinessLocation] = useState('');
  const [onlyBuying, setOnlyBuying] = useState(false);

  // Common State
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [registerError, setRegisterError] = useState('');

  // Phone State
  const [countryCode, setCountryCode] = useState('+84');
  const [phoneNumber, setPhoneNumber] = useState('');

  // OTP State
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const otpRefs = useRef([]);

  const isPersonalValid = firstName.trim() !== '' && lastName.trim() !== '' && email.trim() !== '' && password.trim() !== '';
  const isBusinessValid = businessName.trim() !== '' && businessEmail.trim() !== '' && password.trim() !== '' && businessLocation !== '';
  const isFormFilled = isPersonal ? isPersonalValid : isBusinessValid;
  const isPhoneFilled = phoneNumber.trim().length >= 4;
  const isOtpFilled = otpDigits.every(d => d !== '');

  // Step 1 → Step 2
  const handleGoToPhone = async (e) => {
    e.preventDefault();
    if (!isFormFilled) return;
    setRegisterError('');
    setIsLoading(true);

    try {
      const emailToCheck = isPersonal ? email : businessEmail;
      const response = await requestApi(`auth/check-email?email=${encodeURIComponent(emailToCheck)}`, 'GET');
      
      if (response && response.status === 200) {
        if (response.data?.data?.exists) {
          setRegisterError('Email này đã được đăng ký. Vui lòng sử dụng email khác.');
          setIsLoading(false);
          return;
        }

        if (isPersonal) {
          setStep(2);
          setIsLoading(false);
        } else {
          // For Business, register immediately and go to Step 3
          await handleRegister();
        }
      }
    } catch (error) {
      console.error('Check email error:', error);
      setRegisterError(error.response?.data?.message || 'Có lỗi xảy ra khi kiểm tra email.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2 → Call API → Step 3
  const handleRegister = async () => {
    if (isPersonal && !isPhoneFilled) return;
    setRegisterError('');
    setIsLoading(true);

    try {
      const fullPhone = countryCode + phoneNumber;
      const endpoint = isPersonal ? 'auth/register/personal' : 'auth/register/business';
      const payload = isPersonal ? {
        FirstName: firstName,
        LastName: lastName,
        Email: email,
        Password: password,
        PhoneNumber: fullPhone
      } : {
        BusinessName: businessName,
        BusinessEmail: businessEmail,
        Password: password,
        Country: businessLocation,
        IsBuyingOnly: onlyBuying
      };

      const response = await requestApi(endpoint, 'POST', payload);
      if (response && (response.status === 200 || response.status === 201)) {
        const data = response.data?.data;
        setRegisteredEmail(data?.email || (isPersonal ? email : businessEmail));
        setStep(3);
      }
    } catch (error) {
      console.error('Register error:', error);
      setRegisterError(error.response?.data?.message || 'Đăng ký thất bại. Xin vui lòng thử lại.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 3 → Verify OTP → /login
  const handleVerifyOtp = async () => {
    if (!isOtpFilled) return;
    setRegisterError('');
    setIsLoading(true);

    try {
      const otp = otpDigits.join('');
      const endpoint = isPersonal ? 'auth/register/personal/verify-otp1' : 'auth/register/business/verify-otp';
      const response = await requestApi(endpoint, 'POST', {
        Email: registeredEmail,
        Otp: otp
      });

      if (response && (response.status === 200 || response.status === 201)) {
        navigate('/login');
      }
    } catch (error) {
      console.error('OTP error:', error);
      setRegisterError(error.response?.data?.message || 'Mã OTP không đúng. Vui lòng thử lại.');
      setOtpDigits(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  // OTP input handlers
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newDigits = [...otpDigits];
    newDigits[index] = value.slice(-1);
    setOtpDigits(newDigits);
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtpDigits(pasted.split(''));
      otpRefs.current[5]?.focus();
    }
  };

  const handleResendOtp = async () => {
    setRegisterError('');
    setIsLoading(true);
    try {
      const fullPhone = countryCode + phoneNumber;
      const endpoint = isPersonal ? 'auth/register/personal' : 'auth/register/business';
      const payload = isPersonal ? {
        FirstName: firstName,
        LastName: lastName,
        Email: email,
        Password: password,
        PhoneNumber: fullPhone
      } : {
        BusinessName: businessName,
        BusinessEmail: businessEmail,
        Password: password,
        Country: businessLocation,
        IsBuyingOnly: onlyBuying
      };
      await requestApi(endpoint, 'POST', payload);
      setRegisterError('Mã OTP mới đã được gửi!');
    } catch (error) {
      setRegisterError(error.response?.data?.message || 'Gửi lại OTP thất bại.');
    } finally {
      setIsLoading(false);
    }
  };

  const inputStyles = {
    '& .MuiOutlinedInput-root': {
      bgcolor: '#fff', borderRadius: '8px',
      '& fieldset': { borderColor: '#b0b0b0' },
      '&:hover fieldset': { borderColor: '#191919' },
      '&.Mui-focused fieldset': { borderColor: '#3665f3', borderWidth: '2px' }
    },
    '& input': { py: 1.5, fontSize: '16px' }
  };

  const selectedCountry = COUNTRY_CODES.find(c => c.code === countryCode) || COUNTRY_CODES[0];

  // ===================== STEP 2: PHONE NUMBER =====================
  const renderPhoneStep = () => (
    <Box sx={{ width: '100%', maxWidth: '460px' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <IconButton onClick={() => { setStep(1); setRegisterError(''); }} sx={{ mr: 1 }}>
          <ArrowBack sx={{ fontSize: 24, color: '#191919' }} />
        </IconButton>
        <Typography variant="h5" sx={{ fontWeight: 700, color: '#191919', fontSize: '1.5rem' }}>
          Add your phone number
        </Typography>
      </Box>

      <Typography sx={{ fontSize: '14px', color: '#707070', mb: 4, pl: 6 }}>
        We'll text a security code to your mobile phone to finish setting up your account.
      </Typography>

      <Box sx={{
        display: 'flex',
        border: '1px solid #b0b0b0',
        borderRadius: '8px',
        overflow: 'hidden',
        mb: 1,
        '&:focus-within': { borderColor: '#3665f3', borderWidth: '2px' }
      }}>
        {/* Country code selector */}
        <Select
          value={countryCode}
          onChange={(e) => setCountryCode(e.target.value)}
          variant="standard"
          disableUnderline
          sx={{
            minWidth: '100px',
            px: 1.5,
            bgcolor: '#f7f7f7',
            borderRight: '1px solid #b0b0b0',
            '& .MuiSelect-select': {
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              py: 1.5,
              fontSize: '16px'
            }
          }}
          renderValue={() => (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <span style={{ fontSize: '20px' }}>{selectedCountry.flag}</span>
              <Typography sx={{ fontSize: '14px', color: '#707070' }}>▾</Typography>
            </Box>
          )}
        >
          {COUNTRY_CODES.map(c => (
            <MenuItem key={c.code} value={c.code}>
              <span style={{ fontSize: '20px', marginRight: 8 }}>{c.flag}</span>
              {c.label} ({c.code})
            </MenuItem>
          ))}
        </Select>

        {/* Phone input */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', px: 2, py: 1 }}>
          <Typography sx={{ fontSize: '12px', color: '#707070', lineHeight: 1 }}>Phone number</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Typography sx={{ fontSize: '16px', color: '#191919', fontWeight: 500 }}>{countryCode}</Typography>
            <Box
              component="input"
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
              placeholder=""
              style={{
                border: 'none',
                outline: 'none',
                fontSize: '16px',
                flex: 1,
                padding: 0,
                fontFamily: 'inherit',
                background: 'transparent'
              }}
            />
          </Box>
        </Box>
      </Box>

      <Typography sx={{ fontSize: '12px', color: '#707070', mb: 4, mt: 2 }}>
        By selecting <strong>Continue</strong>, you agree to receive a text message with a security code. Standard rates may apply.
      </Typography>

      {registerError && (
        <Typography sx={{ color: registerError.includes('đã được gửi') ? 'success.main' : 'error.main', fontSize: '14px', mb: 2 }}>
          {registerError}
        </Typography>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button
          onClick={handleRegister}
          variant="contained"
          disabled={!isPhoneFilled || isLoading}
          sx={{
            bgcolor: '#3665f3',
            color: '#fff',
            borderRadius: '30px',
            px: 5,
            py: 1.5,
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '16px',
            boxShadow: 'none',
            '&.Mui-disabled': { bgcolor: '#e5e5e5', color: '#999' },
            '&:hover': { bgcolor: '#2b50c5', boxShadow: 'none' }
          }}
        >
          {isLoading ? <CircularProgress size={24} sx={{ color: '#fff' }} /> : 'Continue'}
        </Button>
      </Box>
    </Box>
  );

  // ===================== STEP 3: OTP =====================
  const renderOtpStep = () => (
    <Box sx={{ width: '100%', maxWidth: '460px' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <IconButton onClick={() => { setStep(isPersonal ? 2 : 1); setRegisterError(''); setOtpDigits(['', '', '', '', '', '']); }} sx={{ mr: 1 }}>
          <ArrowBack sx={{ fontSize: 24, color: '#191919' }} />
        </IconButton>
        <Typography variant="h5" sx={{ fontWeight: 700, color: '#191919', fontSize: '1.5rem' }}>
          Enter security code
        </Typography>
      </Box>

      <Typography sx={{ fontSize: '14px', color: '#707070', mb: 1, pl: 6 }}>
        {isPersonal 
          ? <>We sent a security code to <strong>{countryCode} {phoneNumber}</strong></>
          : <>Mã OTP đã được gửi đến email doanh nghiệp của bạn: <strong>{businessEmail}</strong></>}
      </Typography>
      <Typography sx={{ fontSize: '13px', color: '#707070', mb: 4, pl: 6 }}>
        Enter the code to verify your account.
      </Typography>

      {/* OTP inputs */}
      <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'center', mb: 3 }}>
        {otpDigits.map((digit, i) => (
          <Box
            key={i}
            component="input"
            ref={el => otpRefs.current[i] = el}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => handleOtpChange(i, e.target.value)}
            onKeyDown={(e) => handleOtpKeyDown(i, e)}
            onPaste={i === 0 ? handleOtpPaste : undefined}
            sx={{
              width: '52px',
              height: '56px',
              borderRadius: '8px',
              border: digit ? '2px solid #3665f3' : '1px solid #b0b0b0',
              textAlign: 'center',
              fontSize: '24px',
              fontWeight: 600,
              color: '#191919',
              outline: 'none',
              fontFamily: 'inherit',
              transition: 'border-color 0.2s',
              '&:focus': {
                borderColor: '#3665f3',
                borderWidth: '2px',
                boxShadow: '0 0 0 3px rgba(54,101,243,0.1)'
              }
            }}
          />
        ))}
      </Box>

      {registerError && (
        <Typography sx={{ color: registerError.includes('đã được gửi') ? 'success.main' : 'error.main', fontSize: '14px', mb: 2, textAlign: 'center' }}>
          {registerError}
        </Typography>
      )}

      <Box sx={{ textAlign: 'center', mb: 4 }}>
        <Link
          component="button"
          onClick={handleResendOtp}
          underline="hover"
          sx={{ color: '#3665f3', fontSize: '14px', cursor: 'pointer' }}
          disabled={isLoading}
        >
          Resend code
        </Link>
      </Box>

      <Button
        onClick={handleVerifyOtp}
        fullWidth
        variant="contained"
        disabled={!isOtpFilled || isLoading}
        sx={{
          bgcolor: '#3665f3',
          color: '#fff',
          borderRadius: '30px',
          py: 1.5,
          textTransform: 'none',
          fontWeight: 600,
          fontSize: '16px',
          boxShadow: 'none',
          '&.Mui-disabled': { bgcolor: '#e5e5e5', color: '#999' },
          '&:hover': { bgcolor: '#2b50c5', boxShadow: 'none' },
        }}
      >
        {isLoading ? <CircularProgress size={24} sx={{ color: '#fff' }} /> : 'Verify'}
      </Button>
    </Box>
  );

  // ===================== STEP 1: FORM =====================
  const renderFormStep = () => (
    <Box sx={{ width: '100%', maxWidth: '400px' }}>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 4, color: '#191919', fontSize: '2rem' }}>
        Create an account
      </Typography>

      {/* Account Type Toggle */}
      <Box sx={{ display: 'flex', mb: isPersonal ? 4 : 2, border: '1px solid #dcdcdc', borderRadius: '30px', p: 0.5 }}>
        <Button
          fullWidth
          onClick={() => setIsPersonal(true)}
          sx={{
            borderRadius: '25px',
            bgcolor: isPersonal ? '#191919' : 'transparent',
            color: isPersonal ? '#fff' : '#191919',
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '14px',
            boxShadow: 'none',
            '&:hover': { bgcolor: isPersonal ? '#191919' : 'rgba(0,0,0,0.04)', boxShadow: 'none' }
          }}
        >
          Personal
        </Button>
        <Button
          fullWidth
          onClick={() => setIsPersonal(false)}
          sx={{
            borderRadius: '25px',
            bgcolor: !isPersonal ? '#191919' : 'transparent',
            color: !isPersonal ? '#fff' : '#191919',
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '14px',
            boxShadow: 'none',
            '&:hover': { bgcolor: !isPersonal ? '#191919' : 'rgba(0,0,0,0.04)', boxShadow: 'none' }
          }}
        >
          Business
        </Button>
      </Box>

      {!isPersonal && (
        <Typography sx={{ fontSize: '13px', color: '#191919', mb: 3 }}>
          Continue to register as a <strong>business or nonprofit</strong>, or if you plan to sell a large number of goods.
        </Typography>
      )}

      <Box component="form" onSubmit={handleGoToPhone}>
        {isPersonal ? (
          <>
            <Box sx={{ display: 'flex', gap: 2, mb: 2.5 }}>
              <TextField
                fullWidth
                placeholder="First name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                sx={inputStyles}
              />
              <TextField
                fullWidth
                placeholder="Last name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                sx={inputStyles}
              />
            </Box>
            <TextField
              fullWidth
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              sx={{ mb: 2.5, ...inputStyles }}
            />
            <TextField
              fullWidth
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small">
                      {showPassword ? <VisibilityOff sx={{ fontSize: 20 }} /> : <Visibility sx={{ fontSize: 20 }} />}
                    </IconButton>
                  </InputAdornment>
                )
              }}
              sx={{ mb: 0, ...inputStyles }}
            />
          </>
        ) : (
          <>
            <TextField
              fullWidth
              placeholder="Business name"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              sx={{ mb: 2.5, ...inputStyles }}
            />
            <TextField
              fullWidth
              placeholder="Business email"
              value={businessEmail}
              onChange={(e) => setBusinessEmail(e.target.value)}
              sx={{ mb: 2.5, ...inputStyles }}
            />
            <TextField
              fullWidth
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small">
                      {showPassword ? <VisibilityOff sx={{ fontSize: 20 }} /> : <Visibility sx={{ fontSize: 20 }} />}
                    </IconButton>
                  </InputAdornment>
                )
              }}
              sx={{ mb: 2.5, ...inputStyles }}
            />
            <TextField
              select
              fullWidth
              value={businessLocation}
              onChange={(e) => setBusinessLocation(e.target.value)}
              SelectProps={{ native: true }}
              sx={{
                ...inputStyles,
                '& .MuiNativeSelect-select': { py: 1.5, fontSize: '16px', color: businessLocation ? '#191919' : '#707070' }
              }}
            >
              <option value="" disabled hidden>Where is your business registered?</option>
              <option value="VN">Vietnam</option>
              <option value="US">United States</option>
              <option value="UK">United Kingdom</option>
            </TextField>
            <Typography sx={{ fontSize: '11px', color: '#707070', mt: 0.5, mb: 2 }}>
              If your business isn't registered, select your country of residence.
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
              <Box
                component="input"
                type="checkbox"
                checked={onlyBuying}
                onChange={(e) => setOnlyBuying(e.target.checked)}
                sx={{ accentColor: '#3665f3', width: 20, height: 20, mr: 1.5, cursor: 'pointer', borderRadius: '4px' }}
              />
              <Typography sx={{ fontSize: '14px', color: '#191919' }}>I'm only interested in buying on eBay for now</Typography>
            </Box>
          </>
        )}

        <Typography sx={{ fontSize: '12px', color: '#707070', mt: isPersonal ? 1 : 2, mb: 4, lineHeight: 1.6 }}>
          By selecting <strong>Create {isPersonal ? 'personal' : 'business'} account</strong>, you agree to our{' '}
          <Link href="#" underline="hover" sx={{ color: '#3665f3' }}>User Agreement</Link> and acknowledge reading our{' '}
          <Link href="#" underline="hover" sx={{ color: '#3665f3' }}>User Privacy Notice</Link>.
        </Typography>

        {registerError && (
          <Typography sx={{ color: 'error.main', fontSize: '14px', mb: 2 }}>
            {registerError}
          </Typography>
        )}

        <Button
          type="submit"
          fullWidth
          variant="contained"
          disabled={!isFormFilled}
          sx={{
            bgcolor: '#3665f3',
            color: '#fff',
            borderRadius: '30px',
            py: 1.5,
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '16px',
            boxShadow: 'none',
            '&.Mui-disabled': {
              bgcolor: '#e5e5e5',
              color: '#999'
            },
            '&:hover': { bgcolor: '#2b50c5', boxShadow: 'none' },
            mb: 4
          }}
        >
          {`Create ${isPersonal ? 'personal' : 'business'} account`}
        </Button>

        {isPersonal && (
          <>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
              <Divider sx={{ flex: 1, borderColor: '#e5e5e5' }} />
              <Typography sx={{ px: 2, fontSize: '12px', color: '#707070' }}>or continue with</Typography>
              <Divider sx={{ flex: 1, borderColor: '#e5e5e5' }} />
            </Box>

            <Box sx={{ display: 'flex', gap: { xs: 1, sm: 2 } }}>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<Google sx={{ color: '#ea4335' }} />}
                sx={{
                  borderRadius: '30px',
                  py: 1,
                  textTransform: 'none',
                  color: '#191919',
                  borderColor: '#b0b0b0',
                  fontWeight: 600,
                  fontSize: { xs: '12px', sm: '14px' },
                  '&:hover': { bgcolor: 'rgba(0,0,0,0.04)', borderColor: '#191919' }
                }}
              >
                Google
              </Button>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<Apple sx={{ color: '#000' }} />}
                sx={{
                  borderRadius: '30px',
                  py: 1,
                  textTransform: 'none',
                  color: '#191919',
                  borderColor: '#b0b0b0',
                  fontWeight: 600,
                  fontSize: { xs: '12px', sm: '14px' },
                  '&:hover': { bgcolor: 'rgba(0,0,0,0.04)', borderColor: '#191919' }
                }}
              >
                Apple
              </Button>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<Facebook sx={{ color: '#1877f2' }} />}
                sx={{
                  borderRadius: '30px',
                  py: 1,
                  textTransform: 'none',
                  color: '#191919',
                  borderColor: '#b0b0b0',
                  fontWeight: 600,
                  fontSize: { xs: '12px', sm: '14px' },
                  '&:hover': { bgcolor: 'rgba(0,0,0,0.04)', borderColor: '#191919' }
                }}
              >
                Facebook
              </Button>
            </Box>
          </>
        )}
      </Box>
    </Box>
  );

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: '#fff', fontFamily: '"Market Sans", Arial, sans-serif' }}>
      {/* Header */}
      <Box sx={{ p: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box component="a" href="/" sx={{ display: 'inline-block' }}>
          <img
            src="https://upload.wikimedia.org/wikipedia/commons/1/1b/EBay_logo.svg"
            alt="eBay"
            style={{ height: '40px', width: 'auto' }}
          />
        </Box>
        <Typography sx={{ fontSize: '14px', color: '#707070' }}>
          Already have an account? <Link href="/login" underline="hover" sx={{ color: '#191919', fontWeight: 600 }}>Sign in</Link>
        </Typography>
      </Box>

      {/* Main Content */}
      <Box sx={{ flex: 1, display: 'flex' }}>
        {/* Left Column - Image (hidden on xs, only on step 1) */}
        {step === 1 && (
          <Box sx={{ flex: 1, display: { xs: 'none', md: 'block' }, p: 3, pr: 0, pb: 0 }}>
            <Box
              component="img"
              src={isPersonal
                ? "https://picsum.photos/seed/ebaypersonal/800/1200"
                : "https://picsum.photos/seed/ebaybusiness/800/1200"}
              alt="Register background"
              sx={{
                height: 'calc(100vh - 120px)',
                minHeight: '600px',
                width: '100%',
                borderRadius: '24px',
                objectFit: 'cover',
                display: 'block'
              }}
            />
          </Box>
        )}

        {/* Right Column / Center Column */}
        <Box sx={{
          flex: 1,
          display: 'flex',
          justifyContent: 'center',
          alignItems: step !== 1 ? 'flex-start' : 'flex-start',
          p: { xs: 2, md: 4 },
          pt: { xs: 4, md: step !== 1 ? 10 : 8 }
        }}>
          {step === 1 && renderFormStep()}
          {step === 2 && renderPhoneStep()}
          {step === 3 && renderOtpStep()}
        </Box>
      </Box>

      {/* Floating Help Button */}
      <IconButton
        sx={{
          position: 'fixed',
          bottom: 40,
          right: 40,
          bgcolor: '#fff',
          border: '1px solid #dcdcdc',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          '&:hover': { bgcolor: '#f5f5f5' }
        }}
      >
        <QuestionMark sx={{ fontSize: 20, color: '#191919' }} />
      </IconButton>

      {/* Footer */}
      <Box sx={{ py: 4, px: 2, borderTop: '1px solid #e5e5e5', bgcolor: '#fff' }}>
        <Typography variant="caption" sx={{ color: '#707070', textAlign: 'center', display: 'block', lineHeight: 1.8, fontSize: '12px' }}>
          Copyright © 1995-2026 eBay Inc. All Rights Reserved.{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>Accessibility</Box>,{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>User Agreement</Box>,{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>Privacy</Box>,{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>Consumer Health Data</Box>,{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>Payments Terms of Use</Box>,{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>Cookies</Box>,{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>CA Privacy Notice</Box>,{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>Your Privacy Choices</Box> and{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>AdChoice</Box>
        </Typography>
      </Box>
    </Box>
  );
}
