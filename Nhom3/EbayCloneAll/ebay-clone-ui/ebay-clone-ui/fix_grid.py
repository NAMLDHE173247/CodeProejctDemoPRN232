import re

file_path = r'c:\Users\-ASUS-\Downloads\PRJPRN232\ebay-clone-ui\src\pages\DisputeAdminPage.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Remove Grid from @mui/material import
text = text.replace('IconButton, Grid, CircularProgress,', 'IconButton, CircularProgress,')

# 2. Add Grid v2 and requestApi imports
import_addition = "import Grid from '@mui/material/Unstable_Grid2';\nimport requestApi from '../apis/apis';\n"
text = text.replace("import * as signalR from '@microsoft/signalr';", import_addition + "import * as signalR from '@microsoft/signalr';")

# 3. Remove 'item' from Grid tags using regex
# Matches <Grid item xs={...} or <Grid item key={...}
text = re.sub(r'<Grid\s+item\s+', '<Grid ', text)

# 4. Fix requestMoreEvidence param
text = text.replace('requestMoreEvidence(selectedId, { note: noteText })', 'requestMoreEvidence(selectedId, noteText)')

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(text)

print("Fixed DisputeAdminPage.jsx successfully!")
