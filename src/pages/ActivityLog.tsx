import React from 'react';
import { useAppContext } from '../contexts/AppContext';

type ActivityRow = {
  id: string | number;
  tenant_id?: string;
  actor_id?: string;
  actor_name?: string;
  actor_role?: string;
  action?: string;
  endpoint?: string;
  table_name?: string;
  record_id?: string;
  created_at?: string;
  old_data?: string | null;
  new_data?: string | null;
};

interface ActivityLogProps {
  isDarkMode?: boolean;
}

const ActivityLog: React.FC<ActivityLogProps> = ({ isDarkMode = false }) => {
  const { tenantId, currentUser } = useAppContext();
  const [rows, setRows] = React.useState<ActivityRow[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [actionFilter, setActionFilter] = React.useState('');
  const [tableFilter, setTableFilter] = React.useState('');

  const canView = currentUser?.role === 'super_admin';
  const apiBase = React.useMemo(() => {
    const raw = (import.meta as any)?.env?.VITE_API_URL || '/qse/accounts/api';
    return String(raw).replace(/\/+$/, '');
  }, []);

  const loadLogs = React.useCallback(async () => {
    if (!canView) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (tenantId) params.set('tenantId', tenantId);
      if (actionFilter) params.set('action', actionFilter);
      if (tableFilter) params.set('table', tableFilter);
      params.set('limit', '300');

      const url = `${apiBase}/activity_logs.php?${params.toString()}`;
      const response = await fetch(url, {
        credentials: 'same-origin',
        headers: {
          'X-User-Id': String(currentUser?.id || ''),
          'X-User-Name': String(currentUser?.name || ''),
          'X-User-Role': String(currentUser?.role || '')
        }
      });

      if (!response.ok) {
        const txt = await response.text().catch(() => '');
        throw new Error(txt || `HTTP ${response.status}`);
      }

      const data = await response.json();
      const rows = Array.isArray(data) ? data : [];
      rows.sort((a: ActivityRow, b: ActivityRow) => {
        const ta = a?.created_at ? Date.parse(a.created_at) : 0;
        const tb = b?.created_at ? Date.parse(b.created_at) : 0;
        return (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0);
      });
      setRows(rows);
    } catch (e: any) {
      setError(e?.message || 'Failed to load activity logs');
    } finally {
      setLoading(false);
    }
  }, [tenantId, actionFilter, tableFilter, currentUser, canView]);

  React.useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  if (!canView) {
    return (
      <div className={`rounded-lg border p-6 ${isDarkMode ? 'bg-gray-800 border-gray-700 text-gray-200' : 'bg-white border-gray-200 text-gray-700'}`}>
        Super admin access required.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Activity Log</h1>
        <button
          onClick={loadLogs}
          className="px-3 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
        >
          Refresh
        </button>
      </div>

      <div className={`rounded-lg border p-3 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className={`px-3 py-2 rounded border ${isDarkMode ? 'bg-gray-900 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
          >
            <option value="">All actions</option>
            <option value="create">create</option>
            <option value="update">update</option>
            <option value="delete">delete</option>
          </select>
          <input
            value={tableFilter}
            onChange={(e) => setTableFilter(e.target.value)}
            placeholder="Filter table (e.g. staff_leaves)"
            className={`px-3 py-2 rounded border ${isDarkMode ? 'bg-gray-900 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
          />
          <button
            onClick={loadLogs}
            className="px-3 py-2 rounded-lg bg-gray-600 text-white hover:bg-gray-700"
          >
            Apply Filters
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-400 bg-red-50 text-red-700 p-3">
          {error}
        </div>
      )}

      <div className={`rounded-lg border overflow-x-auto ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <table className="w-full text-sm">
          <thead className={`${isDarkMode ? 'bg-gray-900 text-gray-300' : 'bg-gray-50 text-gray-700'}`}>
            <tr>
              <th className="text-left p-3">Time</th>
              <th className="text-left p-3">User</th>
              <th className="text-left p-3">Role</th>
              <th className="text-left p-3">Action</th>
              <th className="text-left p-3">Table</th>
              <th className="text-left p-3">Record</th>
              <th className="text-left p-3">Endpoint</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td className="p-3" colSpan={7}>Loading...</td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td className="p-3" colSpan={7}>No activity found.</td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={String(row.id)} className={`${isDarkMode ? 'border-t border-gray-700' : 'border-t border-gray-200'}`}>
                  <td className="p-3">{row.created_at ? new Date(row.created_at).toLocaleString() : '-'}</td>
                  <td className="p-3">{row.actor_name || row.actor_id || '-'}</td>
                  <td className="p-3">{row.actor_role || '-'}</td>
                  <td className="p-3">{row.action || '-'}</td>
                  <td className="p-3">{row.table_name || '-'}</td>
                  <td className="p-3">{row.record_id || '-'}</td>
                  <td className="p-3">{row.endpoint || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ActivityLog;

