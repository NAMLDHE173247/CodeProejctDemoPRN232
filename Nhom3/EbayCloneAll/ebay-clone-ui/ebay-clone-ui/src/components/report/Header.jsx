import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import NotificationsIcon from '@mui/icons-material/Notifications';
import SearchIcon from '@mui/icons-material/Search';
import { useState } from 'react';

export function Header() {
  const [search, setSearch] = useState('');

  return (
    <header style={{
      height: 64,
      background: '#fff',
      borderBottom: '1px solid #e8eaf0',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      gap: 16,
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      {/* Left */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          onClick={() => window.history.back()}
          style={{
            width: 34, height: 34,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid #e0e0e0', borderRadius: 8,
            background: '#fafafa', cursor: 'pointer', color: '#555',
          }}
        >
          <ArrowBackIcon style={{ fontSize: 18 }} />
        </button>

        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1a2e' }}>Product Reports</div>
          <div style={{ fontSize: 12, color: '#9e9e9e', marginTop: 1 }}>Review & resolve product complaints</div>
        </div>
      </div>

      {/* Right */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ position: 'relative' }}>
          <SearchIcon style={{ fontSize: 16, color: '#9e9e9e', position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search..."
            style={{
              paddingLeft: 34, paddingRight: 12, height: 34,
              border: '1px solid #e0e0e0', borderRadius: 8,
              background: '#f9f9fc', fontSize: 13, color: '#333',
              outline: 'none', width: 200,
            }}
          />
        </div>

        <button style={{
          position: 'relative', width: 34, height: 34,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: '1px solid #e0e0e0', borderRadius: 8,
          background: '#fafafa', cursor: 'pointer', color: '#555',
        }}>
          <NotificationsIcon style={{ fontSize: 18 }} />
          <span style={{
            position: 'absolute', top: 7, right: 7,
            width: 7, height: 7, borderRadius: '50%',
            background: '#ef4444', border: '1.5px solid #fff',
          }} />
        </button>

        <div style={{ width: 1, height: 24, background: '#e0e0e0' }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <div style={{
            width: 34, height: 34, borderRadius: 8,
            background: 'linear-gradient(135deg,#4f46e5,#7c3aed)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#fff' }}>AD</span>
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#1a1a2e', lineHeight: 1.2 }}>Admin</div>
            <div style={{ fontSize: 11, color: '#9e9e9e' }}>Super Admin</div>
          </div>
        </div>
      </div>
    </header>
  );
}
