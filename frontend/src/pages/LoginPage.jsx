import React, { useState } from 'react';
import API from '../api'; // Your Axios instance
import { reconnectSocket } from '../socket';
import { useNavigate, Link } from 'react-router-dom';
import { decryptData } from '../utility/apiService';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const nav = useNavigate();

const submit = async (e) => {
    e.preventDefault();
    try {
      // Axios interceptor will now automatically decrypt if you set it up
      const res = await API.post('/auth/login', { email, password });
      
      // If the interceptor handled the decryption, res.data is already the clean object
      const { token, user } = res.data;

      if (!token || !user) throw new Error("Invalid response format");

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));

      reconnectSocket();
      nav('/');
    } catch (err) {
      console.error("Login Error:", err);
      // Use optional chaining to safely get the error message
      alert(err.response?.data?.message || 'Login failed. Please check your credentials.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0c0d10]">
      <div className="w-full max-w-md">
        <div className="bg-[#1a1d21] shadow-2xl rounded-2xl overflow-hidden border border-gray-800">
          <div className="px-6 py-8">
            <div className="text-center mb-8">
              <div className="mx-auto bg-green-500/20 rounded-full w-16 h-16 flex items-center justify-center mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
              </div>
              <h2 className="text-3xl font-bold text-white mb-2 tracking-wide">Chat-App</h2>
              <p className="text-gray-400 text-sm">Sign in to continue</p>
            </div>

            <form onSubmit={submit}>
              <div className="mb-6">
                <label className="block text-gray-400 text-sm font-medium mb-2">Email Address</label>
                <input
                  type="email"
                  className="w-full px-4 py-3 bg-[#111315] border border-gray-800 rounded-xl focus:ring-1 focus:ring-gray-600 outline-none text-white"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="mb-6">
                <label className="block text-gray-400 text-sm font-medium mb-2">Password</label>
                <input
                  type="password"
                  className="w-full px-4 py-3 bg-[#111315] border border-gray-800 rounded-xl focus:ring-1 focus:ring-gray-600 outline-none text-white"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-green-500 hover:bg-green-600 text-[#111315] font-semibold py-3 px-4 rounded-xl transition"
              >
                Login
              </button>

              <div className="mt-6 flex flex-col items-center space-y-3">
                <Link to="/forgot-password" className="text-sm text-gray-400 hover:text-white transition-colors">
                  Forgot your password?
                </Link>
                <div className="text-sm text-gray-400">
                  Don't have an account?{' '}
                  <Link to="/register" className="text-green-500 hover:text-green-400 font-medium transition-colors">
                    Sign up
                  </Link>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}