import { useMemo, useState } from 'react';
import axios from 'axios';
import DueDiligenceForm from './components/DueDiligenceForm';

axios.defaults.baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const phaseTitles = {
  1: 'Phase 1: Register',
  2: 'Phase 2: Verify Email',
  3: 'Phase 3: Finalize Account',
  4: 'Phase 4: Company Due Diligence'
};

function App() {
  const [phase, setPhase] = useState(1);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    code: '',
    username: '',
    password: ''
  });
  const [token, setToken] = useState('');
  const [userId, setUserId] = useState('');
  const [emailPreviewUrl, setEmailPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const passwordPolicyText = useMemo(
    () => 'Minimum 8 chars, at least 1 uppercase, 1 lowercase, 1 number, and 1 special character.',
    []
  );

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const submitRegister = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await axios.post('/api/auth/register', {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email
      });

      setEmailPreviewUrl(response.data.emailPreviewUrl || '');
      setUserId(response.data.userId || '');
      setSuccess('Verification code sent. Please check your email preview link below.');
      setPhase(2);
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const submitVerify = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await axios.post('/api/auth/verify', {
        email: form.email,
        code: form.code
      });

      setSuccess('Email verified successfully. Continue to finalize account.');
      setPhase(3);
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const submitFinalize = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await axios.post('/api/auth/finalize', {
        email: form.email,
        username: form.username,
        password: form.password
      });

      setToken(response.data.token);
      setUserId(response.data.user.id);
      setSuccess('Account finalized. JWT generated. Proceed to due diligence.');
      setPhase(4);
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Finalization failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-12">
      <div className="mx-auto w-full max-w-xl rounded-lg bg-white p-8 shadow">
        <h1 className="mb-2 text-3xl font-bold text-slate-900">Compliance Onboarding</h1>
        <p className="mb-6 text-sm text-slate-500">{phaseTitles[phase]}</p>

        {error && <p className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}
        {success && <p className="mb-4 rounded bg-emerald-100 p-3 text-sm text-emerald-700">{success}</p>}

        {phase === 1 && (
          <form className="space-y-4" onSubmit={submitRegister}>
            <div>
              <label htmlFor="firstName" className="mb-1 block text-sm font-medium text-slate-700">
                First Name
              </label>
              <input
                id="firstName"
                name="firstName"
                value={form.firstName}
                onChange={updateField}
                className="w-full rounded border border-slate-300 p-2 focus:border-blue-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="lastName" className="mb-1 block text-sm font-medium text-slate-700">
                Last Name
              </label>
              <input
                id="lastName"
                name="lastName"
                value={form.lastName}
                onChange={updateField}
                className="w-full rounded border border-slate-300 p-2 focus:border-blue-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={updateField}
                className="w-full rounded border border-slate-300 p-2 focus:border-blue-500 focus:outline-none"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded bg-blue-600 px-4 py-2 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
            >
              {loading ? 'Sending Code...' : 'Register'}
            </button>
          </form>
        )}

        {phase === 2 && (
          <form className="space-y-4" onSubmit={submitVerify}>
            <div>
              <label htmlFor="code" className="mb-1 block text-sm font-medium text-slate-700">
                6-Digit Verification Code
              </label>
              <input
                id="code"
                name="code"
                inputMode="numeric"
                maxLength={6}
                value={form.code}
                onChange={updateField}
                className="w-full rounded border border-slate-300 p-2 tracking-[0.3em] focus:border-blue-500 focus:outline-none"
                required
              />
            </div>

            {emailPreviewUrl && (
              <a
                href={emailPreviewUrl}
                target="_blank"
                rel="noreferrer"
                className="block text-sm text-blue-600 underline"
              >
                Open Ethereal Email Preview
              </a>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded bg-blue-600 px-4 py-2 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
            >
              {loading ? 'Verifying...' : 'Verify Code'}
            </button>
          </form>
        )}

        {phase === 3 && (
          <form className="space-y-4" onSubmit={submitFinalize}>
            <div>
              <label htmlFor="username" className="mb-1 block text-sm font-medium text-slate-700">
                Username
              </label>
              <input
                id="username"
                name="username"
                value={form.username}
                onChange={updateField}
                className="w-full rounded border border-slate-300 p-2 focus:border-blue-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                value={form.password}
                onChange={updateField}
                className="w-full rounded border border-slate-300 p-2 focus:border-blue-500 focus:outline-none"
                required
              />
              <p className="mt-1 text-xs text-slate-500">{passwordPolicyText}</p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded bg-blue-600 px-4 py-2 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
            >
              {loading ? 'Finalizing...' : 'Finalize Account'}
            </button>
          </form>
        )}

        {phase === 4 && <DueDiligenceForm userId={userId} token={token} />}
      </div>
    </main>
  );
}

export default App;
