import fs from 'fs';

const path = "c:/Users/-ASUS-/Downloads/PRJPRN232/ebay-clone-ui/src/pages/DisputeAdminPage.jsx";
let text = fs.readFileSync(path, 'utf8');

// 1. Remove Grid from @mui/material import
text = text.replace('IconButton, Grid, CircularProgress,', 'IconButton, CircularProgress,');

// 2. Add Grid v2 and requestApi imports
const importAddition = "import Grid from '@mui/material/Grid';\nimport requestApi from '../apis/apis';\n";
text = text.replace("import * as signalR from '@microsoft/signalr';", importAddition + "import * as signalR from '@microsoft/signalr';");

// 3. Remove 'item' from Grid tags using regex
text = text.replace(/<Grid\s+item/g, '<Grid');

// 4. Fix requestMoreEvidence param
text = text.replace("requestMoreEvidence(selectedId, { note: noteText })", "requestMoreEvidence(selectedId, noteText)");

fs.writeFileSync(path, text, 'utf8');
console.log("Fixed DisputeAdminPage.jsx successfully!");
