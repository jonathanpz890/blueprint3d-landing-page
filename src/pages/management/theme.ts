import { createTheme } from '@mui/material/styles';
const heading = { fontFamily: 'Rubik, Assistant, sans-serif', fontWeight: 700, color: '#0b193d' };
export const managementTheme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#173fde' },
    secondary: { main: '#c14b08' },
    background: { default: '#f5f7fc', paper: '#fff' },
    text: { primary: '#0b193d', secondary: '#50617c' },
    divider: '#dce3ef',
  },
  typography: {
    fontFamily: 'Assistant, sans-serif',
    h1: heading,
    h2: heading,
    h3: heading,
    h4: heading,
    h5: heading,
    h6: heading,
    caption: { fontSize: 14 },
    body2: { fontSize: 15 },
  },
  shape: { borderRadius: 9 },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 700, fontSize: 15, minHeight: 38, paddingInline: 16 },
      },
    },
    MuiCard: {
      styleOverrides: { root: { boxShadow: 'none', border: '1px solid #dce3ef', borderRadius: 14 } },
    },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 18, boxShadow: '0 30px 90px #06163635' } } },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: '#e4eaf3', fontSize: 15 },
        head: {
          background: '#f5f8fe',
          fontWeight: 700,
          fontSize: 14,
          whiteSpace: 'nowrap',
          color: '#405374',
        },
      },
    },
    MuiOutlinedInput: { styleOverrides: { root: { backgroundColor: 'white' } } },
    MuiChip: { styleOverrides: { root: { fontWeight: 700 } } },
    MuiToggleButton: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } } },
  },
});
