import { useState } from 'react';
import {
  Box,
  Typography,
  Alert,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import { ExpandMore, Warning, Block } from '@mui/icons-material';

export function ProhibitedItems() {
  const [expanded, setExpanded] = useState(false);

  const prohibitedCategories = [
    {
      title: 'Hàng giả, xâm phạm bản quyền',
      items: [
        'Sản phẩm nhái, làm giả thương hiệu',
        'Hàng hóa vi phạm quyền sở hữu trí tuệ',
        'Phần mềm, nội dung số bất hợp pháp',
      ],
    },
    {
      title: 'Hàng hóa nguy hiểm, bất hợp pháp',
      items: [
        'Vũ khí, chất nổ, hóa chất nguy hiểm',
        'Ma túy, chất gây nghiện',
        'Thuốc lá, rượu không rõ nguồn gốc',
        'Thực phẩm chức năng không có giấy phép',
      ],
    },
    {
      title: 'Nội dung không phù hợp',
      items: [
        'Sản phẩm khiêu dâm, phản cảm',
        'Nội dung bạo lực, kỳ thị',
        'Sản phẩm mê tín, phản động',
      ],
    },
    {
      title: 'Động vật hoang dã & sản phẩm từ động vật',
      items: [
        'Động vật hoang dã và các bộ phận của chúng',
        'Sản phẩm từ động vật quý hiếm',
        'Thú cưng không có giấy phép',
      ],
    },
    {
      title: 'Dịch vụ không được phép',
      items: [
        'Dịch vụ tài chính không có giấy phép',
        'Bán tài khoản, thẻ cào bất hợp pháp',
        'Dịch vụ cá cược, đánh bạc',
      ],
    },
  ];

  const consequences = [
    'Sản phẩm vi phạm sẽ bị xóa ngay lập tức',
    'Tài khoản người bán có thể bị khóa tạm thời hoặc vĩnh viễn',
    'Bị yêu cầu bồi thường thiệt hại cho khách hàng',
    'Có thể bị xử lý theo pháp luật trong các trường hợp nghiêm trọng',
  ];

  return (
    <Box>
      <Alert severity="error" sx={{ mb: 2 }}>
        <Typography variant="subtitle2" fontWeight={600} gutterBottom>
          <Warning sx={{ verticalAlign: 'middle', mr: 1 }} />
          Chính sách cấm & hạn chế sản phẩm
        </Typography>
        <Typography variant="body2">
          Vui lòng đảm bảo sản phẩm của bạn KHÔNG nằm trong danh sách các mặt hàng bị cấm hoặc hạn chế.
          Vi phạm có thể dẫn đến việc xóa sản phẩm hoặc khóa tài khoản.
        </Typography>
      </Alert>

      <Accordion expanded={expanded} onChange={() => setExpanded(!expanded)}>
        <AccordionSummary expandIcon={<ExpandMore />}>
          <Typography fontWeight={600}>
            <Block sx={{ verticalAlign: 'middle', mr: 1 }} />
            Xem danh sách sản phẩm bị cấm
          </Typography>
        </AccordionSummary>

        <AccordionDetails>
          {prohibitedCategories.map((category, index) => (
            <Box key={index} sx={{ mb: 3 }}>
              <Typography
                variant="subtitle2"
                fontWeight={600}
                color="error"
                gutterBottom
              >
                {category.title}
              </Typography>

              <List dense>
                {category.items.map((item, itemIndex) => (
                  <ListItem key={itemIndex} sx={{ py: 0 }}>
                    <ListItemIcon sx={{ minWidth: 30 }}>
                      <Block fontSize="small" color="error" />
                    </ListItemIcon>
                    <ListItemText
                      primary={item}
                      primaryTypographyProps={{ variant: 'body2' }}
                    />
                  </ListItem>
                ))}
              </List>
            </Box>
          ))}

          <Box sx={{ mt: 3, p: 2, bgcolor: 'error.50', borderRadius: 1 }}>
            <Typography variant="subtitle2" fontWeight={600} gutterBottom>
              Hậu quả khi vi phạm:
            </Typography>
            <List dense>
              {consequences.map((consequence, index) => (
                <ListItem key={index} sx={{ py: 0.5 }}>
                  <ListItemIcon sx={{ minWidth: 30 }}>
                    <Warning fontSize="small" color="error" />
                  </ListItemIcon>
                  <ListItemText
                    primary={consequence}
                    primaryTypographyProps={{ variant: 'body2' }}
                  />
                </ListItem>
              ))}
            </List>
          </Box>
        </AccordionDetails>
      </Accordion>
    </Box>
  );
}
