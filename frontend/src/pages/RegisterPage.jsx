import React,{useState} from 'react';
import API from '../api';
import { useNavigate } from 'react-router-dom';

export default function RegisterPage(){
  const [name,setName]=useState('');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    try {
      await API.post('/auth/register', { name, email, password });
      alert('Registered successfully. Please login.');
      nav('/login');
    } catch (err) {
      alert(err.response?.data?.message || 'Registration failed');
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
              </div>
              <h2 className="text-3xl font-bold text-white mb-2 tracking-wide">Create Account</h2>
              <p className="text-gray-400 text-sm">Join us today and start chatting</p>
            </div>

            <form onSubmit={submit}>
              <div className="mb-6">
                <label htmlFor="name" className="block text-gray-400 text-sm font-medium mb-2">Full Name</label>
                <input
                  id="name"
                  type="text"
                  className="w-full px-4 py-3 bg-[#111315] border border-gray-800 rounded-xl focus:ring-1 focus:ring-gray-600 focus:border-gray-600 transition text-white placeholder-gray-600 outline-none"
                  placeholder="John Doe"
                  value={name}
                  onChange={e=>setName(e.target.value)}
                  required
                />
              </div>

              <div className="mb-6">
                <label htmlFor="email" className="block text-gray-400 text-sm font-medium mb-2">Email Address</label>
                <input
                  id="email"
                  type="email"
                  className="w-full px-4 py-3 bg-[#111315] border border-gray-800 rounded-xl focus:ring-1 focus:ring-gray-600 focus:border-gray-600 transition text-white placeholder-gray-600 outline-none"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e=>setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="mb-6">
                <label htmlFor="password" className="block text-gray-400 text-sm font-medium mb-2">Password</label>
                <input
                  id="password"
                  type="password"
                  className="w-full px-4 py-3 bg-[#111315] border border-gray-800 rounded-xl focus:ring-1 focus:ring-gray-600 focus:border-gray-600 transition text-white placeholder-gray-600 outline-none"
                  placeholder="••••••••"
                  value={password}
                  onChange={e=>setPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-green-500 hover:bg-green-600 text-[#111315] font-semibold py-3 px-4 rounded-xl transition duration-300 ease-in-out transform hover:-translate-y-0.5"
              >
                Create Account
              </button>
            </form>
          </div>

          <div className="bg-[#111315] border-t border-gray-800 px-6 py-5">
            <div className="text-center text-sm text-gray-500">
              Already have an account?{' '}
              <button
                onClick={() => nav('/login')}
                className="text-green-500 hover:text-green-400 font-semibold transition-colors"
              >
                Login
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}