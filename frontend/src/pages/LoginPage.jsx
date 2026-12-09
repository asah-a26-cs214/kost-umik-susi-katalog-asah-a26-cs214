// Halaman login admin. Salin ke frontend/src/pages/LoginPage.jsx
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { login } from '../api/auth';

export default function LoginPage({ onSuccess, initialMessage = '' }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(initialMessage);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const admin = await login(email, password);
      onSuccess?.(admin);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={styles.page}>
      <form onSubmit={handleSubmit} style={styles.card}>
        <h1 style={styles.title}>Login Pengelola</h1>
        <p style={styles.subtitle}>Kost Umik Susi</p>

        <label style={styles.label}>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            style={styles.input}
          />
        </label>

        <label style={styles.label}>
          Password
          <span style={styles.passwordInput}>
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              style={styles.passwordField}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              style={styles.visibilityButton}
            >
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </span>
        </label>

        {error && <p role="alert" style={styles.error}>{error}</p>}

        <button type="submit" disabled={loading} style={styles.button}>
          {loading ? 'Memproses...' : 'Masuk'}
        </button>
      </form>
    </main>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    boxSizing: 'border-box',
    background: '#f5f7f6',
    fontFamily: 'system-ui, sans-serif',
  },
  card: {
    width: '100%',
    maxWidth: 360,
    background: '#fff',
    padding: 24,
    borderRadius: 12,
    boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    boxSizing: 'border-box',
  },
  title: { margin: 0, fontSize: 22 },
  subtitle: { margin: 0, color: '#555', fontSize: 14 },
  label: { display: 'flex', flexDirection: 'column', gap: 4, fontSize: 14 },
  input: {
    padding: '10px 12px',
    fontSize: 16,
    borderRadius: 8,
    border: '1px solid #ccc',
  },
  passwordInput: { position: 'relative', display: 'flex', alignItems: 'center' },
  passwordField: {
    width: '100%',
    padding: '10px 42px 10px 12px',
    fontSize: 16,
    borderRadius: 8,
    border: '1px solid #ccc',
    boxSizing: 'border-box',
  },
  visibilityButton: {
    position: 'absolute',
    right: 8,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    border: 'none',
    background: 'transparent',
    color: '#555',
    cursor: 'pointer',
  },
  error: { margin: 0, color: '#b00020', fontSize: 14 },
  button: {
    padding: '12px',
    fontSize: 16,
    borderRadius: 8,
    border: 'none',
    background: '#0f7a6b',
    color: '#fff',
    cursor: 'pointer',
  },
};
