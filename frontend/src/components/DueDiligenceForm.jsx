import { useState } from 'react';
import axios from 'axios';

const initialFormState = {
  legalCompanyName: '',
  dba: '',
  taxId: '',
  companyAddress: '',
  primaryContactRole: '',
  phoneNumber: '',
  percentOwnership: '',
  status: 'Pending'
};

function DueDiligenceForm({ userId, token }) {
  const [formData, setFormData] = useState(initialFormState);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    const payload = {
      userId,
      ...formData,
      percentOwnership: Number(formData.percentOwnership)
    };

    try {
      console.log('Due diligence payload:', payload);
      await axios.post('/api/auth/duediligence', payload, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setSuccess('Due diligence submitted successfully.');
      setFormData(initialFormState);
    } catch (apiError) {
      setError(apiError.response?.data?.message || 'Failed to submit due diligence form.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-2xl font-semibold text-slate-900">Company Due Diligence</h2>

      {error && <p className="rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded bg-emerald-100 p-3 text-sm text-emerald-700">{success}</p>}

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="legalCompanyName">
          Legal Company Name
        </label>
        <input
          id="legalCompanyName"
          name="legalCompanyName"
          value={formData.legalCompanyName}
          onChange={handleChange}
          className="w-full rounded border border-slate-300 p-2 focus:border-blue-500 focus:outline-none"
          required
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="dba">
          DBA
        </label>
        <input
          id="dba"
          name="dba"
          value={formData.dba}
          onChange={handleChange}
          className="w-full rounded border border-slate-300 p-2 focus:border-blue-500 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="taxId">
          Tax ID
        </label>
        <input
          id="taxId"
          name="taxId"
          value={formData.taxId}
          onChange={handleChange}
          className="w-full rounded border border-slate-300 p-2 focus:border-blue-500 focus:outline-none"
          required
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="companyAddress">
          Company Address
        </label>
        <input
          id="companyAddress"
          name="companyAddress"
          value={formData.companyAddress}
          onChange={handleChange}
          className="w-full rounded border border-slate-300 p-2 focus:border-blue-500 focus:outline-none"
          required
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="primaryContactRole">
          Primary Contact Role
        </label>
        <input
          id="primaryContactRole"
          name="primaryContactRole"
          value={formData.primaryContactRole}
          onChange={handleChange}
          className="w-full rounded border border-slate-300 p-2 focus:border-blue-500 focus:outline-none"
          required
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="phoneNumber">
          Phone Number
        </label>
        <input
          id="phoneNumber"
          name="phoneNumber"
          value={formData.phoneNumber}
          onChange={handleChange}
          className="w-full rounded border border-slate-300 p-2 focus:border-blue-500 focus:outline-none"
          required
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="percentOwnership">
          Percent Ownership
        </label>
        <input
          id="percentOwnership"
          name="percentOwnership"
          type="number"
          min="0"
          max="100"
          value={formData.percentOwnership}
          onChange={handleChange}
          className="w-full rounded border border-slate-300 p-2 focus:border-blue-500 focus:outline-none"
          required
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded bg-blue-600 px-4 py-2 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
      >
        {loading ? 'Submitting...' : 'Submit Due Diligence'}
      </button>
    </form>
  );
}

export default DueDiligenceForm;
