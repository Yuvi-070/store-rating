import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function StoreOwnerDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/store-owner/dashboard', {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      if (res.ok) {
        setData(await res.json());
      } else {
        const errData = await res.json();
        setError(errData.error || 'Failed to load data');
      }
    } catch (err) {
      setError('An error occurred');
    }
  };

  if (error) return <div className="form-error">{error}</div>;
  if (!data) return <div>Loading...</div>;

  return (
    <div>
      <h2>Dashboard for: {data.storeName}</h2>
      
      <div style={{ display: 'flex', gap: '20px', marginBottom: '24px' }}>
        <div className="auth-card" style={{ padding: '20px', flex: 1 }}>
          <h3>Average Rating</h3>
          <p style={{ fontSize: '24px', fontWeight: 'bold' }}>{data.averageRating.toFixed(1)} / 5</p>
        </div>
        <div className="auth-card" style={{ padding: '20px', flex: 1 }}>
          <h3>Total Ratings</h3>
          <p style={{ fontSize: '24px', fontWeight: 'bold' }}>{data.totalRatings}</p>
        </div>
      </div>

      <h3>Recent Ratings</h3>
      {data.raters.length === 0 ? (
        <p>No ratings yet.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#eee', textAlign: 'left' }}>
              <th style={{ padding: '8px' }}>User Name</th>
              <th style={{ padding: '8px' }}>Score</th>
              <th style={{ padding: '8px' }}>Date</th>
            </tr>
          </thead>
          <tbody>
            {data.raters.map(r => (
              <tr key={r.id} style={{ borderBottom: '1px solid #ddd' }}>
                <td style={{ padding: '8px' }}>{r.userName}</td>
                <td style={{ padding: '8px', fontWeight: 'bold' }}>{r.score}</td>
                <td style={{ padding: '8px' }}>{new Date(r.date).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
