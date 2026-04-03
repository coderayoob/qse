import React, { useEffect, useMemo, useState } from 'react';
import { useAppContext } from '../contexts/AppContext';

const API = String((import.meta.env as any).VITE_API_URL || 'https://a90.in/qse/accounts/api').replace(/\/+$/, '');

interface TimesheetEntry {
  id: string;
  staffId: string;
  projectId?: string;
  date: string;
  startTime?: string;
  endTime?: string;
  hoursWorked: number;
  overtimeHours: number;
  description: string;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  notes?: string;
}

interface TimesheetsProps {
  isDarkMode?: boolean;
}

const toTs = (value?: string): number => {
  if (!value) return 0;
  const ts = Date.parse(value);
  return Number.isFinite(ts) ? ts : 0;
};

const Timesheets: React.FC<TimesheetsProps> = ({ isDarkMode = false }) => {
  const { staffList, projects } = useAppContext();
  const [entries, setEntries] = useState<TimesheetEntry[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<TimesheetEntry | null>(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<Omit<TimesheetEntry, 'id'>>({
    staffId: '',
    projectId: '',
    date: new Date().toISOString().split('T')[0],
    startTime: '',
    endTime: '',
    hoursWorked: 0,
    overtimeHours: 0,
    description: '',
    status: 'submitted',
    notes: ''
  });

  const loadTimesheets = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/timesheets.php`);
      const txt = await res.text().catch(() => '');
      if (!res.ok) throw new Error(txt || `HTTP ${res.status}`);
      const data = txt ? JSON.parse(txt) : [];
      const mapped: TimesheetEntry[] = (Array.isArray(data) ? data : []).map((t: any) => ({
        id: String(t.id ?? ''),
        staffId: String(t.staffId ?? t.staff_id ?? ''),
        projectId: String(t.projectId ?? t.project_id ?? ''),
        date: String(t.date ?? t.work_date ?? ''),
        startTime: String(t.startTime ?? t.start_time ?? ''),
        endTime: String(t.endTime ?? t.end_time ?? ''),
        hoursWorked: Number(t.hoursWorked ?? t.hours_worked ?? 0),
        overtimeHours: Number(t.overtimeHours ?? t.overtime_hours ?? 0),
        description: String(t.description ?? ''),
        status: (String(t.status ?? 'submitted') as TimesheetEntry['status']),
        notes: String(t.notes ?? '')
      }));
      setEntries([...mapped].sort((a, b) => toTs(b.date) - toTs(a.date)));
    } catch (e) {
      console.error('loadTimesheets', e);
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimesheets();
  }, []);

  const totalHours = useMemo(() => entries.reduce((sum, e) => sum + (e.hoursWorked || 0), 0), [entries]);

  const resetForm = () => {
    setForm({
      staffId: '',
      projectId: '',
      date: new Date().toISOString().split('T')[0],
      startTime: '',
      endTime: '',
      hoursWorked: 0,
      overtimeHours: 0,
      description: '',
      status: 'submitted',
      notes: ''
    });
    setEditing(null);
    setShowForm(false);
  };

  const recalcHours = (next: Omit<TimesheetEntry, 'id'>) => {
    if (!next.startTime || !next.endTime) return { ...next, hoursWorked: 0 };
    const [sh, sm] = next.startTime.split(':').map(Number);
    const [eh, em] = next.endTime.split(':').map(Number);
    if ([sh, sm, eh, em].some((x) => Number.isNaN(x))) return { ...next, hoursWorked: 0 };
    const start = sh * 60 + sm;
    const end = eh * 60 + em;
    const diff = Math.max(0, end - start);
    return { ...next, hoursWorked: Number((diff / 60).toFixed(2)) };
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = { ...recalcHours(form) };
      if (editing?.id) payload.id = editing.id;
      const method = editing ? 'PUT' : 'POST';
      const res = await fetch(`${API}/timesheets.php`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const txt = await res.text().catch(() => '');
      if (!res.ok) throw new Error(txt || `HTTP ${res.status}`);
      await loadTimesheets();
      resetForm();
    } catch (err) {
      console.error('saveTimesheet', err);
      window.alert(`Failed to save timesheet: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleEdit = (entry: TimesheetEntry) => {
    setEditing(entry);
    setForm({
      staffId: entry.staffId,
      projectId: entry.projectId || '',
      date: entry.date,
      startTime: entry.startTime || '',
      endTime: entry.endTime || '',
      hoursWorked: entry.hoursWorked,
      overtimeHours: entry.overtimeHours,
      description: entry.description,
      status: entry.status,
      notes: entry.notes || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this timesheet entry?')) return;
    try {
      const res = await fetch(`${API}/timesheets.php?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const txt = await res.text().catch(() => '');
      if (!res.ok) throw new Error(txt || `HTTP ${res.status}`);
      await loadTimesheets();
    } catch (err) {
      console.error('deleteTimesheet', err);
      window.alert(`Failed to delete timesheet: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const staffName = (id: string) => staffList.find((s) => s.id === id)?.name || 'Unknown';
  const projectName = (id?: string) => projects.find((p) => p.id === id)?.name || 'General';

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Timesheets</h1>
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
        >
          Add Timesheet
        </button>
      </div>

      <div className={`mb-4 text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
        Total Logged Hours: <span className="font-semibold">{totalHours.toFixed(2)}</span>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className={`rounded-lg w-full max-w-lg max-h-[90vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="p-6">
              <h2 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                {editing ? 'Edit Timesheet' : 'Add Timesheet'}
              </h2>
              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Staff</label>
                  <select
                    value={form.staffId}
                    onChange={(e) => setForm({ ...form, staffId: e.target.value })}
                    className={`w-full border rounded-lg px-3 py-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                    required
                  >
                    <option value="">Select staff</option>
                    {staffList.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Project</label>
                  <select
                    value={form.projectId || ''}
                    onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                    className={`w-full border rounded-lg px-3 py-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                  >
                    <option value="">General</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Date</label>
                    <input
                      type="date"
                      value={form.date}
                      onChange={(e) => setForm({ ...form, date: e.target.value })}
                      className={`w-full border rounded-lg px-3 py-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                      required
                    />
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Start</label>
                    <input
                      type="time"
                      value={form.startTime || ''}
                      onChange={(e) => setForm((prev) => recalcHours({ ...prev, startTime: e.target.value }))}
                      className={`w-full border rounded-lg px-3 py-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                      required
                    />
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>End</label>
                    <input
                      type="time"
                      value={form.endTime || ''}
                      onChange={(e) => setForm((prev) => recalcHours({ ...prev, endTime: e.target.value }))}
                      className={`w-full border rounded-lg px-3 py-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Hours Worked</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      value={form.hoursWorked}
                      readOnly
                      className={`w-full border rounded-lg px-3 py-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                      required
                    />
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Overtime</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      value={form.overtimeHours}
                      onChange={(e) => setForm({ ...form, overtimeHours: Number(e.target.value) || 0 })}
                      className={`w-full border rounded-lg px-3 py-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                    />
                  </div>
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Description</label>
                  <input
                    type="text"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className={`w-full border rounded-lg px-3 py-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                    required
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as TimesheetEntry['status'] })}
                    className={`w-full border rounded-lg px-3 py-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                  >
                    <option value="draft">Draft</option>
                    <option value="submitted">Submitted</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Notes</label>
                  <textarea
                    rows={3}
                    value={form.notes || ''}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className={`w-full border rounded-lg px-3 py-2 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                  />
                </div>
                <div className="flex justify-end space-x-2">
                  <button type="button" onClick={resetForm} className="px-4 py-2 border border-gray-300 rounded-lg">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">
                    {editing ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <div className={`rounded-lg shadow overflow-hidden ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
        {loading ? (
          <div className="p-6 text-sm">Loading...</div>
        ) : entries.length === 0 ? (
          <div className="p-6 text-sm">No timesheet entries found.</div>
        ) : (
          <table className="w-full">
            <thead className={`${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase">Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase">Staff</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase">Project</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase">Hours</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id} className={`${isDarkMode ? 'border-gray-700' : 'border-gray-200'} border-t`}>
                  <td className="px-4 py-3 text-sm">{e.date}</td>
                  <td className="px-4 py-3 text-sm">{staffName(e.staffId)}</td>
                  <td className="px-4 py-3 text-sm">{projectName(e.projectId)}</td>
                  <td className="px-4 py-3 text-sm">{Number(e.hoursWorked || 0).toFixed(2)} (+{Number(e.overtimeHours || 0).toFixed(2)} OT)</td>
                  <td className="px-4 py-3 text-sm">{e.status}</td>
                  <td className="px-4 py-3 text-sm space-x-3">
                    <button onClick={() => handleEdit(e)} className="text-blue-600 hover:text-blue-800">Edit</button>
                    <button onClick={() => handleDelete(e.id)} className="text-red-600 hover:text-red-800">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Timesheets;

