import React, { useState, useEffect } from 'react';
import { SpeedInsights } from '@vercel/speed-insights/react';

// API Configuration - Uses relative path in development (proxied by Vite) or env var in production
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export default function App() {
  // State definitions
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [token, setToken] = useState(null);
  const [userEmail, setUserEmail] = useState(null);
  const [protectedData, setProtectedData] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [fetchingProtected, setFetchingProtected] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Automatic Session Restore on Component Mount
  useEffect(() => {
    const storedToken = localStorage.getItem('jwt_token');
    const storedEmail = localStorage.getItem('user_email');

    if (storedToken && storedEmail) {
      setToken(storedToken);
      setUserEmail(storedEmail);
      fetchProtectedData(storedToken);
    }
  }, []);

  // Fetch Protected Data using Authorization Bearer Header
  const fetchProtectedData = async (authToken) => {
    setFetchingProtected(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/protected-data`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setProtectedData(data.secretMessage);
      } else {
        // If token expired or invalid, log out user
        handleLogout();
        setErrorMessage('Session expired. Please log in again.');
      }
    } catch (err) {
      console.error('Error fetching protected data:', err);
      setErrorMessage('Could not connect to backend service.');
    } finally {
      setFetchingProtected(false);
    }
  };

  // Input Field Change Handler
  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Toggle Mode Handler
  const toggleMode = () => {
    setIsRegisterMode(!isRegisterMode);
    setErrorMessage('');
    setSuccessMessage('');
    setFormData({ email: '', password: '' });
  };

  // Form Submission (Login / Register)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!formData.email || !formData.password) {
      setErrorMessage('Please fill in all fields.');
      return;
    }

    setLoading(true);

    const endpoint = isRegisterMode ? '/api/register' : '/api/login';

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'An error occurred during authentication.');
      }

      if (isRegisterMode) {
        setSuccessMessage(data.message || 'Registration successful! You can now log in.');
        setIsRegisterMode(false);
        setFormData({ email: '', password: '' });
      } else {
        // Successful Login
        const jwtToken = data.token;
        const email = data.email;

        // Persist session to localStorage
        localStorage.setItem('jwt_token', jwtToken);
        localStorage.setItem('user_email', email);

        setToken(jwtToken);
        setUserEmail(email);
        setFormData({ email: '', password: '' });

        // Retrieve protected data
        fetchProtectedData(jwtToken);
      }
    } catch (err) {
      setErrorMessage(err.message || 'Failed to communicate with API server.');
    } finally {
      setLoading(false);
    }
  };

  // Logout Handler
  const handleLogout = () => {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('user_email');
    setToken(null);
    setUserEmail(null);
    setProtectedData(null);
    setErrorMessage('');
    setSuccessMessage('Logged out successfully.');
  };

  return (
    <div className="container py-5">
      <header className="text-center mb-5">
        <h1 className="display-5 fw-bold text-primary">
          <i className="bi bi-shield-lock-fill me-2"></i>AuthVault
        </h1>
        <p className="lead text-muted">
          Full-Stack User Authentication App (.NET 8 Minimal API + React + PostgreSQL)
        </p>
      </header>

      <div className="row justify-content-center">
        <div className="col-12 col-md-8 col-lg-6">

          {/* Alert Messages */}
          {errorMessage && (
            <div className="alert alert-danger alert-dismissible fade show shadow-sm" role="alert">
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              {errorMessage}
              <button 
                type="button" 
                className="btn-close" 
                onClick={() => setErrorMessage('')} 
                aria-label="Close"
              ></button>
            </div>
          )}

          {successMessage && (
            <div className="alert alert-success alert-dismissible fade show shadow-sm" role="alert">
              <i className="bi bi-check-circle-fill me-2"></i>
              {successMessage}
              <button 
                type="button" 
                className="btn-close" 
                onClick={() => setSuccessMessage('')} 
                aria-label="Close"
              ></button>
            </div>
          )}

          {/* AUTHENTICATED DASHBOARD STATE */}
          {token ? (
            <div className="card shadow-lg border-0 rounded-4">
              <div className="card-header bg-primary text-white text-center py-4 rounded-top-4">
                <i className="bi bi-person-circle display-4 d-block mb-2"></i>
                <h3 className="card-title mb-0">User Dashboard</h3>
              </div>
              <div className="card-body p-4 p-md-5">
                <div className="mb-4">
                  <label className="text-uppercase fw-bold text-muted small">Logged-In Email</label>
                  <div className="fs-5 fw-semibold text-dark p-3 bg-light rounded border">
                    <i className="bi bi-envelope-fill me-2 text-primary"></i>
                    {userEmail}
                  </div>
                </div>

                <div className="mb-4">
                  <label className="text-uppercase fw-bold text-muted small">Protected API Payload</label>
                  <div className="p-3 bg-light rounded border">
                    {fetchingProtected ? (
                      <div className="d-flex align-items-center text-secondary">
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Validating JWT Token...
                      </div>
                    ) : (
                      <div className="text-success fw-semibold fs-6">
                        <i className="bi bi-lock-fill me-2"></i>
                        {protectedData || 'No protected data available.'}
                      </div>
                    )}
                  </div>
                </div>

                <div className="d-grid gap-2">
                  <button 
                    onClick={() => fetchProtectedData(token)} 
                    className="btn btn-outline-primary btn-lg rounded-3 fw-semibold mb-2"
                  >
                    <i className="bi bi-arrow-clockwise me-2"></i>Re-verify Token & Fetch Data
                  </button>

                  <button 
                    onClick={handleLogout} 
                    className="btn btn-danger btn-lg rounded-3 fw-semibold"
                  >
                    <i className="bi bi-box-arrow-right me-2"></i>Log Out
                  </button>
                </div>
              </div>
            </div>
          ) : (

            /* UNAUTHENTICATED LOGIN / REGISTER FORM STATE */
            <div className="card shadow-lg border-0 rounded-4">
              <div className="card-body p-4 p-md-5">
                <div className="text-center mb-4">
                  <h2 className="fw-bold text-dark mb-1">
                    {isRegisterMode ? 'Create Account' : 'Welcome Back'}
                  </h2>
                  <p className="text-muted">
                    {isRegisterMode 
                      ? 'Register with email and password to get started' 
                      : 'Sign in to access your protected dashboard'}
                  </p>
                </div>

                <form onSubmit={handleSubmit}>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Email Address</label>
                    <div className="input-group">
                      <span className="input-group-text bg-light text-muted">
                        <i className="bi bi-envelope"></i>
                      </span>
                      <input 
                        type="email"
                        name="email"
                        className="form-control form-control-lg fs-6"
                        placeholder="user@example.com"
                        value={formData.email}
                        onChange={handleInputChange}
                        required 
                      />
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="form-label fw-semibold">Password</label>
                    <div className="input-group">
                      <span className="input-group-text bg-light text-muted">
                        <i className="bi bi-key"></i>
                      </span>
                      <input 
                        type="password"
                        name="password"
                        className="form-control form-control-lg fs-6"
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={handleInputChange}
                        required 
                      />
                    </div>
                  </div>

                  <div className="d-grid mb-4">
                    <button 
                      type="submit" 
                      className="btn btn-primary btn-lg rounded-3 fw-semibold"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                          Processing...
                        </>
                      ) : (
                        <>
                          <i className={`bi ${isRegisterMode ? 'bi-person-plus-fill' : 'bi-box-arrow-in-right'} me-2`}></i>
                          {isRegisterMode ? 'Register' : 'Log In'}
                        </>
                      )}
                    </button>
                  </div>
                </form>

                <div className="text-center pt-3 border-top">
                  <p className="mb-0 text-muted">
                    {isRegisterMode ? 'Already have an account?' : "Don't have an account?"}{' '}
                    <button 
                      type="button" 
                      onClick={toggleMode} 
                      className="btn btn-link text-decoration-none fw-bold p-0 ms-1"
                    >
                      {isRegisterMode ? 'Sign In Here' : 'Register Here'}
                    </button>
                  </p>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
      <SpeedInsights />
    </div>
  );
}
