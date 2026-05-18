import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function UserDashboard() {
  const { user } = useAuth();
  const [stores, setStores] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchStores();
  }, [search]);

  const fetchStores = async () => {
    const query = search ? `?search=${search}` : '';
    const res = await fetch(`http://localhost:5000/api/user/stores${query}`, {
      headers: { Authorization: `Bearer ${user.token}` }
    });
    if (res.ok) {
      setStores(await res.json());
    }
  };

  const handleRate = async (storeId, score) => {
    try {
      const res = await fetch(`http://localhost:5000/api/user/stores/${storeId}/rate`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}` 
        },
        body: JSON.stringify({ score })
      });
      if (res.ok) {
        fetchStores(); // Refresh to show new ratings
      }
    } catch (err) {
      console.error('Failed to rate');
    }
  };

  return (
    <div>
      <h2>Explore Stores</h2>
      
      <div className="form-group" style={{ maxWidth: '400px', marginBottom: '24px' }}>
        <input 
          type="text" 
          placeholder="Search by name or address..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
        {stores.map(store => (
          <div key={store.id} className="auth-card" style={{ padding: '20px' }}>
            <h3 style={{ margin: '0 0 8px 0' }}>{store.name}</h3>
            <p style={{ margin: '0 0 16px 0', color: '#666', fontSize: '14px' }}>{store.address}</p>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div>
                <span style={{ fontSize: '12px', color: '#888' }}>Overall</span><br/>
                <strong>{store.overallRating.toFixed(1)} / 5</strong>
              </div>
              <div>
                <span style={{ fontSize: '12px', color: '#888' }}>Your Rating</span><br/>
                <strong>{store.myRating ? `${store.myRating} / 5` : 'None'}</strong>
              </div>
            </div>

            <div style={{ borderTop: '1px solid #eee', paddingTop: '16px' }}>
              <span style={{ fontSize: '14px', marginRight: '8px' }}>Rate this store:</span>
              {[1, 2, 3, 4, 5].map(star => (
                <button 
                  key={star}
                  onClick={() => handleRate(store.id, star)}
                  style={{
                    background: store.myRating === star ? '#0066cc' : '#eee',
                    color: store.myRating === star ? 'white' : 'black',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '4px 8px',
                    marginRight: '4px',
                    cursor: 'pointer'
                  }}
                >
                  {star}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
