import React, { useEffect, useState } from 'react';
import { Organization, Branch, Department, Position, Permission, Role } from '../types/MasterFiles';
import { useAuth } from '../contexts/AuthContext';

const API = String((import.meta.env as any).VITE_API_URL || 'https://a90.in/qse/accounts/api').replace(/\/+$/, '');

type TabKey = 'organizations' | 'branches' | 'departments' | 'positions' | 'permissions' | 'roles';

const MasterFiles: React.FC = () => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('organizations');
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);

  const canManageMasterFiles = currentUser?.role === 'super_admin' || currentUser?.role === 'admin';

  const apiGet = async (endpoint: string) => {
    const r = await fetch(`${API}/${endpoint}`);
    if (!r.ok) throw new Error(`${endpoint} -> ${r.status}`);
    return r.json();
  };

  const apiSend = async (endpoint: string, method: string, body: any) => {
    const r = await fetch(`${API}/${endpoint}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error(`${endpoint} -> ${r.status}`);
    return r.json();
  };

  const apiDelete = async (endpoint: string, id: string) => {
    const r = await fetch(`${API}/${endpoint}?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!r.ok) throw new Error(`${endpoint} -> ${r.status}`);
    return r.json();
  };

  const loadAll = async () => {
    const [orgRows, branchRows, deptRows, posRows, permRows, roleRows] = await Promise.all([
      apiGet('organizations.php').catch(() => []),
      apiGet('branches.php').catch(() => []),
      apiGet('departments.php').catch(() => []),
      apiGet('positions.php').catch(() => []),
      apiGet('permissions.php').catch(() => []),
      apiGet('roles.php').catch(() => []),
    ]);

    setOrganizations((Array.isArray(orgRows) ? orgRows : []).map((o: any) => ({
      id: String(o.id ?? ''),
      name: String(o.name ?? ''),
      description: String(o.description ?? ''),
      isActive: Boolean(o.is_active ?? o.isActive ?? true),
      createdAt: String(o.created_at ?? o.createdAt ?? ''),
      updatedAt: String(o.updated_at ?? o.updatedAt ?? ''),
    })));

    setBranches((Array.isArray(branchRows) ? branchRows : []).map((b: any) => ({
      id: String(b.id ?? ''),
      organizationId: String(b.organization_id ?? b.organizationId ?? ''),
      name: String(b.name ?? ''),
      address: String(b.address ?? ''),
      phone: String(b.phone ?? ''),
      email: String(b.email ?? ''),
      isActive: Boolean(b.is_active ?? b.isActive ?? true),
      createdAt: String(b.created_at ?? b.createdAt ?? ''),
      updatedAt: String(b.updated_at ?? b.updatedAt ?? ''),
    })));

    setDepartments((Array.isArray(deptRows) ? deptRows : []).map((d: any) => ({
      id: String(d.id ?? ''),
      organizationId: String(d.organization_id ?? d.organizationId ?? ''),
      name: String(d.name ?? ''),
      description: String(d.description ?? ''),
      isActive: Boolean(d.is_active ?? d.isActive ?? true),
      createdAt: String(d.created_at ?? d.createdAt ?? ''),
      updatedAt: String(d.updated_at ?? d.updatedAt ?? ''),
    })));

    setPositions((Array.isArray(posRows) ? posRows : []).map((p: any) => ({
      id: String(p.id ?? ''),
      organizationId: String(p.organization_id ?? p.organizationId ?? ''),
      departmentId: String(p.department_id ?? p.departmentId ?? ''),
      reportTo: String(p.report_to ?? p.reportTo ?? ''),
      name: String(p.name ?? ''),
      description: String(p.description ?? ''),
      isActive: Boolean(p.is_active ?? p.isActive ?? true),
      createdAt: String(p.created_at ?? p.createdAt ?? ''),
      updatedAt: String(p.updated_at ?? p.updatedAt ?? ''),
    })));

    setPermissions((Array.isArray(permRows) ? permRows : []).map((p: any) => ({
      id: String(p.id ?? ''),
      name: String(p.name ?? ''),
      resource: String(p.module ?? p.resource ?? ''),
      action: String(p.action ?? ''),
      description: String(p.description ?? ''),
      createdAt: String(p.created_at ?? p.createdAt ?? ''),
      updatedAt: String(p.updated_at ?? p.updatedAt ?? ''),
    })));

    setRoles((Array.isArray(roleRows) ? roleRows : []).map((r: any) => ({
      id: String(r.id ?? ''),
      name: String(r.name ?? ''),
      description: String(r.description ?? ''),
      organizationId: String(r.organization_id ?? r.organizationId ?? ''),
      permissions: [],
      isActive: Boolean(r.is_active ?? r.isActive ?? true),
      createdAt: String(r.created_at ?? r.createdAt ?? ''),
      updatedAt: String(r.updated_at ?? r.updatedAt ?? ''),
    })));
  };

  useEffect(() => {
    loadAll().catch((err) => console.error('Failed to load master files', err));
  }, []);

  const toggleOrganization = async (org: Organization) => {
    await apiSend('organizations.php', 'PUT', { id: org.id, name: org.name, description: org.description, is_active: org.isActive ? 0 : 1 });
    await loadAll();
  };
  const toggleBranch = async (b: Branch) => {
    await apiSend('branches.php', 'PUT', { id: b.id, name: b.name, address: b.address, phone: b.phone, email: b.email, is_active: b.isActive ? 0 : 1 });
    await loadAll();
  };
  const toggleDepartment = async (d: Department) => {
    await apiSend('departments.php', 'PUT', { id: d.id, name: d.name, description: d.description, is_active: d.isActive ? 0 : 1 });
    await loadAll();
  };
  const togglePosition = async (p: Position) => {
    await apiSend('positions.php', 'PUT', { id: p.id, name: p.name, description: p.description, department_id: p.departmentId, report_to: p.reportTo, is_active: p.isActive ? 0 : 1 });
    await loadAll();
  };
  const toggleRole = async (r: Role) => {
    await apiSend('roles.php', 'PUT', { id: r.id, name: r.name, description: r.description, organization_id: r.organizationId, is_active: r.isActive ? 0 : 1 });
    await loadAll();
  };

  const onDelete = async (endpoint: string, id: string) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    await apiDelete(endpoint, id);
    await loadAll();
  };

  const badge = (active: boolean) => (
    <span className={`px-2 py-1 rounded-full text-xs ${active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
      {active ? 'Active' : 'Inactive'}
    </span>
  );

  if (!canManageMasterFiles) {
    return (
      <div className="p-6 text-center">
        <h2 className="text-xl font-bold mb-4">Access Denied</h2>
        <p>You don't have permission to access master files.</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Master Files Management</h1>
      </div>

      <div className="mb-6">
        <nav className="flex space-x-4">
          {(['organizations', 'branches', 'departments', 'positions', 'permissions', 'roles'] as TabKey[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === tab ? 'bg-blue-500 text-white' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'}`}
            >
              {tab[0].toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === 'organizations' && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full"><thead className="bg-gray-50"><tr><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th></tr></thead><tbody className="divide-y divide-gray-200">{organizations.map((org) => <tr key={org.id} className="hover:bg-gray-50"><td className="px-6 py-4 whitespace-nowrap">{org.name}</td><td className="px-6 py-4 whitespace-nowrap">{org.description}</td><td className="px-6 py-4 whitespace-nowrap">{badge(org.isActive)}</td><td className="px-6 py-4 whitespace-nowrap text-sm font-medium"><button onClick={() => toggleOrganization(org)} className="text-blue-600 hover:text-blue-900 mr-3">{org.isActive ? 'Deactivate' : 'Activate'}</button><button onClick={() => onDelete('organizations.php', org.id)} className="text-red-600 hover:text-red-900">Delete</button></td></tr>)}</tbody></table>
        </div>
      )}

      {activeTab === 'branches' && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full"><thead className="bg-gray-50"><tr><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Organization</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Address</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th></tr></thead><tbody className="divide-y divide-gray-200">{branches.map((b) => <tr key={b.id} className="hover:bg-gray-50"><td className="px-6 py-4 whitespace-nowrap">{b.name}</td><td className="px-6 py-4 whitespace-nowrap">{organizations.find((o) => o.id === b.organizationId)?.name || b.organizationId}</td><td className="px-6 py-4 whitespace-nowrap">{b.address}</td><td className="px-6 py-4 whitespace-nowrap">{badge(b.isActive)}</td><td className="px-6 py-4 whitespace-nowrap text-sm font-medium"><button onClick={() => toggleBranch(b)} className="text-blue-600 hover:text-blue-900 mr-3">{b.isActive ? 'Deactivate' : 'Activate'}</button><button onClick={() => onDelete('branches.php', b.id)} className="text-red-600 hover:text-red-900">Delete</button></td></tr>)}</tbody></table>
        </div>
      )}

      {activeTab === 'departments' && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full"><thead className="bg-gray-50"><tr><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Organization</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th></tr></thead><tbody className="divide-y divide-gray-200">{departments.map((d) => <tr key={d.id} className="hover:bg-gray-50"><td className="px-6 py-4 whitespace-nowrap">{d.name}</td><td className="px-6 py-4 whitespace-nowrap">{organizations.find((o) => o.id === d.organizationId)?.name || d.organizationId}</td><td className="px-6 py-4 whitespace-nowrap">{d.description}</td><td className="px-6 py-4 whitespace-nowrap">{badge(d.isActive)}</td><td className="px-6 py-4 whitespace-nowrap text-sm font-medium"><button onClick={() => toggleDepartment(d)} className="text-blue-600 hover:text-blue-900 mr-3">{d.isActive ? 'Deactivate' : 'Activate'}</button><button onClick={() => onDelete('departments.php', d.id)} className="text-red-600 hover:text-red-900">Delete</button></td></tr>)}</tbody></table>
        </div>
      )}

      {activeTab === 'positions' && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full"><thead className="bg-gray-50"><tr><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Organization</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th></tr></thead><tbody className="divide-y divide-gray-200">{positions.map((p) => <tr key={p.id} className="hover:bg-gray-50"><td className="px-6 py-4 whitespace-nowrap">{p.name}</td><td className="px-6 py-4 whitespace-nowrap">{organizations.find((o) => o.id === p.organizationId)?.name || p.organizationId}</td><td className="px-6 py-4 whitespace-nowrap">{departments.find((d) => d.id === p.departmentId)?.name || p.departmentId || '-'}</td><td className="px-6 py-4 whitespace-nowrap">{badge(p.isActive)}</td><td className="px-6 py-4 whitespace-nowrap text-sm font-medium"><button onClick={() => togglePosition(p)} className="text-blue-600 hover:text-blue-900 mr-3">{p.isActive ? 'Deactivate' : 'Activate'}</button><button onClick={() => onDelete('positions.php', p.id)} className="text-red-600 hover:text-red-900">Delete</button></td></tr>)}</tbody></table>
        </div>
      )}

      {activeTab === 'permissions' && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full"><thead className="bg-gray-50"><tr><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Resource</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th></tr></thead><tbody className="divide-y divide-gray-200">{permissions.map((p) => <tr key={p.id} className="hover:bg-gray-50"><td className="px-6 py-4 whitespace-nowrap">{p.name}</td><td className="px-6 py-4 whitespace-nowrap">{p.resource}</td><td className="px-6 py-4 whitespace-nowrap">{p.action}</td><td className="px-6 py-4 whitespace-nowrap text-sm font-medium"><button onClick={() => onDelete('permissions.php', p.id)} className="text-red-600 hover:text-red-900">Delete</button></td></tr>)}</tbody></table>
        </div>
      )}

      {activeTab === 'roles' && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full"><thead className="bg-gray-50"><tr><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Organization</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th><th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th></tr></thead><tbody className="divide-y divide-gray-200">{roles.map((r) => <tr key={r.id} className="hover:bg-gray-50"><td className="px-6 py-4 whitespace-nowrap">{r.name}</td><td className="px-6 py-4 whitespace-nowrap">{organizations.find((o) => o.id === r.organizationId)?.name || 'System Wide'}</td><td className="px-6 py-4 whitespace-nowrap">{badge(r.isActive)}</td><td className="px-6 py-4 whitespace-nowrap text-sm font-medium"><button onClick={() => toggleRole(r)} className="text-blue-600 hover:text-blue-900 mr-3">{r.isActive ? 'Deactivate' : 'Activate'}</button><button onClick={() => onDelete('roles.php', r.id)} className="text-red-600 hover:text-red-900">Delete</button></td></tr>)}</tbody></table>
        </div>
      )}
    </div>
  );
};

export default MasterFiles;

