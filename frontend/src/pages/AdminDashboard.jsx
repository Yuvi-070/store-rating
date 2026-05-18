import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ totalUsers: 0, totalStores: 0, totalRatings: 0 });
  const [users, setUsers] = useState([]);
  const [stores, setStores] = useState([]);
  
  // Sorting states
  const [storeSort, setStoreSort] = useState('name');
  const [userSort, setUserSort] = useState('name');

  useEffect(() => {
    fetchStats();
    fetchUsers();
    fetchStores();
  }, []);

  const fetchStats = async () => {
    const res = await fetch('http://localhost:5000/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${user.token}` }
    });
    if (res.ok) {
      setStats(await res.json());
    }
  };

  const fetchUsers = async () => {
    const res = await fetch(`http://localhost:5000/api/admin/users?sortBy=${userSort}`, {
      headers: { Authorization: `Bearer ${user.token}` }
    });
    if (res.ok) setUsers(await res.json());
  };

  const fetchStores = async () => {
    const res = await fetch(`http://localhost:5000/api/admin/stores?sortBy=${storeSort}`, {
      headers: { Authorization: `Bearer ${user.token}` }
    });
    if (res.ok) setStores(await res.json());
  };

  useEffect(() => {
    fetchUsers();
  }, [userSort]);

  useEffect(() => {
    fetchStores();
  }, [storeSort]);

  return (
    <div>
      <h2>System Administrator Dashboard</h2>
      
      <div style={{ display: 'flex', gap: '20px', marginBottom: '24px' }}>
        <div className="auth-card" style={{ padding: '20px', flex: 1 }}>
          <h3>Total Users</h3>
          <p style={{ fontSize: '24px', fontWeight: 'bold' }}>{stats.totalUsers}</p>
        </div>
        <div className="auth-card" style={{ padding: '20px', flex: 1 }}>
          <h3>Total Stores</h3>
          <p style={{ fontSize: '24px', fontWeight: 'bold' }}>{stats.totalStores}</p>
        </div>
        <div className="auth-card" style={{ padding: '20px', flex: 1 }}>
          <h3>Total Ratings</h3>
          <p style={{ fontSize: '24px', fontWeight: 'bold' }}>{stats.totalRatings}</p>
        </div>
      </div>

      <h3>Registered Stores</h3>
      <div style={{ marginBottom: '8px' }}>
        Sort by: 
        <select value={storeSort} onChange={e => setStoreSort(e.target.value)} style={{ marginLeft: '8px', padding: '4px' }}>
          <option value="name">Name</option>
          <option value="email">Email</option>
        </select>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '24px' }}>
        <thead>
          <tr style={{ background: '#eee', textAlign: 'left' }}>
            <th style={{ padding: '8px' }}>Name</th>
            <th style={{ padding: '8px' }}>Email</th>
            <th style={{ padding: '8px' }}>Address</th>
            <th style={{ padding: '8px' }}>Rating</th>
          </tr>
        </thead>
        <tbody>
          {stores.map(store => (
            <tr key={store.id} style={{ borderBottom: '1px solid #ddd' }}>
              <td style={{ padding: '8px' }}>{store.name}</td>
              <td style={{ padding: '8px' }}>{store.email}</td>
              <td style={{ padding: '8px' }}>{store.address}</td>
              <td style={{ padding: '8px' }}>{store.rating}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Registered Users</h3>
      <div style={{ marginBottom: '8px' }}>
        Sort by: 
        <select value={userSort} onChange={e => setUserSort(e.target.value)} style={{ marginLeft: '8px', padding: '4px' }}>
          <option value="name">Name</option>
          <option value="email">Email</option>
          <option value="role">Role</option>
        </select>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#eee', textAlign: 'left' }}>
            <th style={{ padding: '8px' }}>Name</th>
            <th style={{ padding: '8px' }}>Email</th>
            <th style={{ padding: '8px' }}>Role</th>
            <th style={{ padding: '8px' }}>Store Rating</th>
          </tr>
        </thead>
        <tbody>
          {users.map(u => (
            <tr key={u.id} style={{ borderBottom: '1px solid #ddd' }}>
              <td style={{ padding: '8px' }}>{u.name}</td>
              <td style={{ padding: '8px' }}>{u.email}</td>
              <td style={{ padding: '8px' }}>{u.role}</td>
              <td style={{ padding: '8px' }}>{u.storeRating || 'N/A'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
