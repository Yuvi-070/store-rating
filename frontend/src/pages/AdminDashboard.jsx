import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboard() {
  const { user } = useAuth();
  
  // Dashboard Metrics
  const [stats, setStats] = useState({ totalUsers: 0, totalStores: 0, totalRatings: 0 });
  
  // Listings States
  const [users, setUsers] = useState([]);
  const [stores, setStores] = useState([]);
  
  // Filtering & Sorting States
  const [storeSort, setStoreSort] = useState('name');
  const [userSort, setUserSort] = useState('name');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [storeSearch, setStoreSearch] = useState('');

  // Form States - Add User
  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', address: '', role: 'NORMAL' });
  const [userError, setUserError] = useState('');
  const [userSuccess, setUserSuccess] = useState('');

  // Form States - Add Store
  const [storeForm, setStoreForm] = useState({ name: '', email: '', address: '', ownerId: '', password: '' });
  const [storeError, setStoreError] = useState('');
  const [storeSuccess, setStoreSuccess] = useState('');

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [userSort, userSearch, userRoleFilter]);

  useEffect(() => {
    fetchStores();
  }, [storeSort, storeSearch]);

  const fetchStats = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      if (res.ok) {
        setStats(await res.json());
      }
    } catch (err) {
      console.error('Failed to fetch stats', err);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/admin/users?sortBy=${userSort}&search=${userSearch}&role=${userRoleFilter}`, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      if (res.ok) setUsers(await res.json());
    } catch (err) {
      console.error('Failed to fetch users', err);
    }
  };

  const fetchStores = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/admin/stores?sortBy=${storeSort}&search=${storeSearch}`, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      if (res.ok) setStores(await res.json());
    } catch (err) {
      console.error('Failed to fetch stores', err);
    }
  };

  const handleUserChange = (e) => {
    setUserForm({ ...userForm, [e.target.name]: e.target.value });
  };

  const handleStoreChange = (e) => {
    setStoreForm({ ...storeForm, [e.target.name]: e.target.value });
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setUserError('');
    setUserSuccess('');

    if (userForm.name.length < 20 || userForm.name.length > 60) {
      return setUserError('Name must be between 20 and 60 characters.');
    }
    if (userForm.address.length > 400) {
      return setUserError('Address cannot exceed 400 characters.');
    }
    const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$&*]).{8,16}$/;
    if (!passwordRegex.test(userForm.password)) {
      return setUserError('Password must be 8-16 chars, include 1 uppercase and 1 special character.');
    }

    try {
      const res = await fetch('http://localhost:5000/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`
        },
        body: JSON.stringify(userForm)
      });
      const data = await res.json();
      if (res.ok) {
        setUserSuccess('User created successfully!');
        setUserForm({ name: '', email: '', password: '', address: '', role: 'NORMAL' });
        fetchUsers();
        fetchStats();
      } else {
        setUserError(data.error || 'Failed to create user');
      }
    } catch (err) {
      setUserError('Network error while creating user');
    }
  };

  const handleAddStore = async (e) => {
    e.preventDefault();
    setStoreError('');
    setStoreSuccess('');

    const payload = {
      ...storeForm,
      ownerId: storeForm.ownerId ? parseInt(storeForm.ownerId) : null
    };

    try {
      const res = await fetch('http://localhost:5000/api/admin/stores', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        setStoreSuccess('Store created successfully!');
        setStoreForm({ name: '', email: '', address: '', ownerId: '', password: '' });
        fetchStores();
        fetchUsers(); // IMMEDIATELY sync Registered Users Directory
        fetchStats();
      } else {
        setStoreError(data.error || 'Failed to create store');
      }
    } catch (err) {
      setStoreError('Network error while creating store');
    }
  };

  const handleDeleteUser = async (id, email) => {
    if (email === 'admin') {
      alert('Cannot delete the system administrator!');
      return;
    }
    if (!window.confirm(`Are you sure you want to delete user ${email}?`)) return;
    try {
      const res = await fetch(`http://localhost:5000/api/admin/users/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${user.token}` }
      });
      if (res.ok) {
        fetchUsers();
        fetchStores();
        fetchStats();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete user');
      }
    } catch (err) {
      alert('Network error while deleting user');
    }
  };

  const handleDeleteStore = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete store "${name}"?`)) return;
    try {
      const res = await fetch(`http://localhost:5000/api/admin/stores/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${user.token}` }
      });
      if (res.ok) {
        fetchStores();
        fetchUsers();
        fetchStats();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete store');
      }
    } catch (err) {
      alert('Network error while deleting store');
    }
  };

  const eligibleOwners = users.filter(
    (u) => u.role === 'STORE_OWNER' && !stores.some((s) => s.ownerId === u.id)
  );

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
      {/* Metrics Row */}
      <div style={{ display: 'flex', gap: '20px', marginBottom: '32px' }}>
        <div className="auth-card" style={{ padding: '20px', flex: 1, textAlign: 'center', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
          <h4 style={{ margin: '0 0 10px 0', color: '#666' }}>Total Users</h4>
          <p style={{ fontSize: '32px', fontWeight: 'bold', margin: 0, color: '#333' }}>{stats.totalUsers}</p>
        </div>
        <div className="auth-card" style={{ padding: '20px', flex: 1, textAlign: 'center', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
          <h4 style={{ margin: '0 0 10px 0', color: '#666' }}>Total Stores</h4>
          <p style={{ fontSize: '32px', fontWeight: 'bold', margin: 0, color: '#333' }}>{stats.totalStores}</p>
        </div>
        <div className="auth-card" style={{ padding: '20px', flex: 1, textAlign: 'center', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
          <h4 style={{ margin: '0 0 10px 0', color: '#666' }}>Total Ratings</h4>
          <p style={{ fontSize: '32px', fontWeight: 'bold', margin: 0, color: '#333' }}>{stats.totalRatings}</p>
        </div>
      </div>

      {/* Creation Actions Row */}
      <div style={{ display: 'flex', gap: '30px', marginBottom: '40px' }}>
        {/* Add User Card */}
        <div className="auth-card" style={{ flex: 1, padding: '24px', borderRadius: '8px', border: '1px solid #ddd' }}>
          <h3 style={{ marginTop: 0, borderBottom: '2px solid #eaeaea', paddingBottom: '8px' }}>Add New User</h3>
          <form onSubmit={handleAddUser} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="form-group">
              <label>Full Name</label>
              <input type="text" name="name" value={userForm.name} onChange={handleUserChange} placeholder="Min 20 characters" required />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" name="email" value={userForm.email} onChange={handleUserChange} required />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" name="password" value={userForm.password} onChange={handleUserChange} placeholder="Min 8 chars, 1 upper, 1 special" required />
            </div>
            <div className="form-group">
              <label>Address</label>
              <input type="text" name="address" value={userForm.address} onChange={handleUserChange} placeholder="Max 400 characters" required />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select name="role" value={userForm.role} onChange={handleUserChange}>
                <option value="NORMAL">Normal User</option>
                <option value="STORE_OWNER">Store Owner</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>
            {userError && <div className="form-error" style={{ fontSize: '14px' }}>{userError}</div>}
            {userSuccess && <div style={{ color: 'green', fontSize: '14px' }}>{userSuccess}</div>}
            <button type="submit" className="btn" style={{ padding: '10px' }}>Create User</button>
          </form>
        </div>

        {/* Add Store Card */}
        <div className="auth-card" style={{ flex: 1, padding: '24px', borderRadius: '8px', border: '1px solid #ddd' }}>
          <h3 style={{ marginTop: 0, borderBottom: '2px solid #eaeaea', paddingBottom: '8px' }}>Add New Store</h3>
          <form onSubmit={handleAddStore} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="form-group">
              <label>Store Name</label>
              <input type="text" name="name" value={storeForm.name} onChange={handleStoreChange} required />
            </div>
            <div className="form-group">
              <label>Store Email</label>
              <input type="email" name="email" value={storeForm.email} onChange={handleStoreChange} required />
            </div>
            <div className="form-group">
              <label>Address</label>
              <input type="text" name="address" value={storeForm.address} onChange={handleStoreChange} required />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" name="password" value={storeForm.password} onChange={handleStoreChange} placeholder="Min 8 chars, 1 upper, 1 special" required />
            </div>
            <div className="form-group">
              <label>Assign Owner</label>
              <select name="ownerId" value={storeForm.ownerId} onChange={handleStoreChange}>
                <option value="">-- Select Store Owner --</option>
                {eligibleOwners.map((owner) => (
                  <option key={owner.id} value={owner.id}>
                    {owner.name} ({owner.email})
                  </option>
                ))}
              </select>
            </div>
            {storeError && <div className="form-error" style={{ fontSize: '14px' }}>{storeError}</div>}
            {storeSuccess && <div style={{ color: 'green', fontSize: '14px' }}>{storeSuccess}</div>}
            <button type="submit" className="btn" style={{ padding: '10px' }}>Create Store</button>
          </form>
        </div>
      </div>

      {/* Database Explorer / Tabs */}
      <div>
        <div style={{ display: 'flex', gap: '40px', borderBottom: '2px solid #eee', marginBottom: '24px' }}>
          <h2 style={{ margin: 0, paddingBottom: '10px', borderBottom: '3px solid #0056b3', color: '#333' }}>Database Explorer</h2>
        </div>

        {/* Stores Directory */}
        <div style={{ marginBottom: '40px', padding: '20px', background: '#fafafa', borderRadius: '8px', border: '1px solid #eee' }}>
          <h3 style={{ marginTop: 0 }}>Registered Stores Directory</h3>
          <div style={{ display: 'flex', gap: '16px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input 
              type="text" 
              placeholder="Search by Name, Email, Address..." 
              value={storeSearch} 
              onChange={e => setStoreSearch(e.target.value)} 
              style={{ flex: 1, padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
            />
            <div>
              Sort:
              <select value={storeSort} onChange={e => setStoreSort(e.target.value)} style={{ marginLeft: '8px', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}>
                <option value="name">Name</option>
                <option value="email">Email</option>
                <option value="address">Address</option>
              </select>
            </div>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff' }}>
            <thead>
              <tr style={{ background: '#f0f0f0', textAlign: 'left', borderBottom: '2px solid #ddd' }}>
                <th style={{ padding: '12px 8px' }}>Name</th>
                <th style={{ padding: '12px 8px' }}>Email</th>
                <th style={{ padding: '12px 8px' }}>Address</th>
                <th style={{ padding: '12px 8px' }}>Overall Rating</th>
                <th style={{ padding: '12px 8px', textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {stores.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ padding: '12px', textAlign: 'center', color: '#999' }}>No stores found.</td>
                </tr>
              ) : (
                stores.map(store => (
                  <tr key={store.id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '12px 8px', fontWeight: 'bold' }}>{store.name}</td>
                    <td style={{ padding: '12px 8px' }}>{store.email}</td>
                    <td style={{ padding: '12px 8px' }}>{store.address}</td>
                    <td style={{ padding: '12px 8px' }}>
                      <span style={{ background: '#fdf3cd', color: '#856404', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold' }}>
                        ★ {store.rating.toFixed(1)} / 5.0
                      </span>
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                      <button 
                        onClick={() => handleDeleteStore(store.id, store.name)} 
                        className="btn" 
                        style={{ padding: '6px 12px', background: '#dc3545', width: 'auto', fontSize: '13px' }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Users Directory */}
        <div style={{ padding: '20px', background: '#fafafa', borderRadius: '8px', border: '1px solid #eee' }}>
          <h3 style={{ marginTop: 0 }}>Registered Users Directory</h3>
          <div style={{ display: 'flex', gap: '16px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input 
              type="text" 
              placeholder="Search by Name, Email, Address..." 
              value={userSearch} 
              onChange={e => setUserSearch(e.target.value)} 
              style={{ flex: 1, padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
            />
            <div>
              Role Filter:
              <select value={userRoleFilter} onChange={e => setUserRoleFilter(e.target.value)} style={{ marginLeft: '8px', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}>
                <option value="">All Roles</option>
                <option value="NORMAL">Normal User</option>
                <option value="STORE_OWNER">Store Owner</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>
            <div>
              Sort:
              <select value={userSort} onChange={e => setUserSort(e.target.value)} style={{ marginLeft: '8px', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}>
                <option value="name">Name</option>
                <option value="email">Email</option>
                <option value="role">Role</option>
              </select>
            </div>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff' }}>
            <thead>
              <tr style={{ background: '#f0f0f0', textAlign: 'left', borderBottom: '2px solid #ddd' }}>
                <th style={{ padding: '12px 8px' }}>Name</th>
                <th style={{ padding: '12px 8px' }}>Email</th>
                <th style={{ padding: '12px 8px' }}>Address</th>
                <th style={{ padding: '12px 8px' }}>Role</th>
                <th style={{ padding: '12px 8px' }}>Details / Rating</th>
                <th style={{ padding: '12px 8px', textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: '12px', textAlign: 'center', color: '#999' }}>No users found.</td>
                </tr>
              ) : (
                users.map(u => (
                  <tr key={u.id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '12px 8px', fontWeight: 'bold' }}>{u.name}</td>
                    <td style={{ padding: '12px 8px' }}>{u.email}</td>
                    <td style={{ padding: '12px 8px' }}>{u.address || 'N/A'}</td>
                    <td style={{ padding: '12px 8px' }}>
                      <span style={{
                        padding: '4px 8px', 
                        borderRadius: '4px', 
                        fontSize: '12px',
                        fontWeight: 'bold',
                        background: u.role === 'ADMIN' ? '#d4edda' : u.role === 'STORE_OWNER' ? '#cce5ff' : '#e2e3e5',
                        color: u.role === 'ADMIN' ? '#155724' : u.role === 'STORE_OWNER' ? '#004085' : '#383d41'
                      }}>
                        {u.role}
                      </span>
                    </td>
                    <td style={{ padding: '12px 8px' }}>
                      {u.role === 'STORE_OWNER' ? (
                        <span style={{ color: '#856404', fontWeight: 'bold' }}>
                          Store Rating: ★ {u.storeRating !== null ? u.storeRating.toFixed(1) : 'N/A'}
                        </span>
                      ) : (
                        <span style={{ color: '#777', fontSize: '13px' }}>Standard User</span>
                      )}
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                      {u.email === 'admin' ? (
                        <span style={{ fontSize: '12px', color: '#999', fontStyle: 'italic' }}>Protected</span>
                      ) : (
                        <button 
                          onClick={() => handleDeleteUser(u.id, u.email)} 
                          className="btn" 
                          style={{ padding: '6px 12px', background: '#dc3545', width: 'auto', fontSize: '13px' }}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
