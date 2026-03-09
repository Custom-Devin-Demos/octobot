import { useState, FormEvent } from 'react';
import { useAuth } from './AuthContext';
import { useNotifications } from './notifications';

export default function Login() {
  const { doLogin, isLoggedIn } = useAuth();
  const { showError, showSuccess } = useNotifications();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  if (isLoggedIn) {
    return null;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      await doLogin(username, password);
      showSuccess('Logged in successfully');
    } catch {
      showError('Login failed');
    }
  }

  return (
    <form style={{ width: 300 }} onSubmit={handleSubmit}>
      <h2 className="form-signin-heading">Login</h2>
      <div className="form-group">
        <label htmlFor="username">Username</label>
        <input
          type="text"
          className="form-control"
          placeholder="Username"
          required
          autoFocus
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
      </div>
      <div className="form-group">
        <label htmlFor="password">Password</label>
        <input
          type="password"
          className="form-control"
          placeholder="Password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <button className="btn btn-primary" type="submit">Sign in</button>
    </form>
  );
}
