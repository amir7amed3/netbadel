'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { Shield, UserPlus, CreditCard as Edit, Trash2, Plus, Save, X, Check, CircleAlert as AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useDemo } from '@/contexts/DemoContext';

interface AdminRole {
  id: string;
  name: string;
  display_name: string;
  description: string;
  permissions: Record<string, boolean>;
  is_system_role: boolean;
  created_at: string;
  updated_at: string;
}

interface UserAdminRole {
  id: string;
  user_id: string;
  role_id: string;
  custom_permissions: Record<string, boolean> | null;
  granted_by: string | null;
  granted_at: string;
  is_active: boolean;
  notes: string | null;
  users: {
    full_name: string;
    email: string;
    is_admin: boolean;
  };
  admin_roles: AdminRole;
  granted_by_user?: {
    full_name: string;
  };
}

const PERMISSION_LABELS: Record<string, { label: string; description: string }> = {
  manage_users: { label: 'Manage Users', description: 'View and manage user accounts' },
  manage_listings: { label: 'Manage Listings', description: 'Approve/reject/delete listings' },
  manage_matches: { label: 'Manage Matches', description: 'View and manage exchanges' },
  manage_reports: { label: 'Manage Reports', description: 'Handle reported items and accounts' },
  manage_trust_ratings: { label: 'Manage Trust', description: 'View and manage trust ratings' },
  manage_ads: { label: 'Manage Ads', description: 'Create and manage advertisements' },
  manage_content: { label: 'Manage Content', description: 'Edit How It Works, Terms, etc.' },
  manage_system_messages: { label: 'System Messages', description: 'Create system-wide messages' },
  manage_success_tracking: { label: 'Success Tracking', description: 'View success tracking data' },
  manage_branding: { label: 'Manage Branding', description: 'Change app branding and settings' },
  manage_admins: { label: 'Manage Admins', description: 'Add/remove admins and assign roles' },
  view_analytics: { label: 'View Analytics', description: 'View all analytics and reports' },
};

export function AdminRolesManager() {
  const { profile } = useAuth();
  const { isDemoMode } = useDemo();
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [userRoles, setUserRoles] = useState<UserAdminRole[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [createRoleDialogOpen, setCreateRoleDialogOpen] = useState(false);
  const [editRoleDialogOpen, setEditRoleDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<AdminRole | null>(null);
  const [hasManageAdminsPermission, setHasManageAdminsPermission] = useState(false);

  const [assignForm, setAssignForm] = useState({
    user_id: '',
    role_id: '',
    notes: '',
  });

  const [newRoleForm, setNewRoleForm] = useState({
    name: '',
    display_name: '',
    description: '',
    permissions: {} as Record<string, boolean>,
  });

  useEffect(() => {
    fetchData();
    checkPermissions();
  }, []);

  const checkPermissions = async () => {
    if (!profile) return;

    // Demo user always has full permissions
    if (profile.id === 'demo-user-001') {
      setHasManageAdminsPermission(true);
      return;
    }

    const { data, error } = await supabase
      .rpc('has_admin_permission', {
        user_id_param: profile.id,
        permission_key: 'manage_admins'
      });

    if (!error && data) {
      setHasManageAdminsPermission(true);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch roles (no RLS restriction)
      const rolesRes = await supabase.from('admin_roles').select('*').order('name');
      if (rolesRes.data) setRoles(rolesRes.data);

      // For demo mode, fetch data without auth restrictions using a workaround
      if (isDemoMode && profile?.id === 'demo-user-001') {
        // Fetch all users
        const usersRes = await supabase.from('users').select('id, full_name, email, is_admin').order('full_name');
        if (usersRes.data) setAllUsers(usersRes.data);

        // For user roles, we'll fetch by querying the RPC function that bypasses some restrictions
        // Or we can use a direct query approach
        const { data: userRolesData } = await supabase
          .from('user_admin_roles')
          .select(`
            id,
            user_id,
            role_id,
            custom_permissions,
            granted_by,
            granted_at,
            is_active,
            notes
          `)
          .order('granted_at', { ascending: false });

        if (userRolesData) {
          // Manually join the data
          const enrichedUserRoles = await Promise.all(
            userRolesData.map(async (ur: any) => {
              const [userRes, roleRes, grantedByRes] = await Promise.all([
                supabase.from('users').select('full_name, email, is_admin').eq('id', ur.user_id).single(),
                supabase.from('admin_roles').select('*').eq('id', ur.role_id).single(),
                ur.granted_by ? supabase.from('users').select('full_name').eq('id', ur.granted_by).maybeSingle() : Promise.resolve({ data: null })
              ]);

              return {
                ...ur,
                users: userRes.data || { full_name: 'Unknown', email: 'unknown@example.com', is_admin: false },
                admin_roles: roleRes.data || { name: 'unknown', display_name: 'Unknown', permissions: {} },
                granted_by_user: grantedByRes.data
              };
            })
          );
          setUserRoles(enrichedUserRoles);
        }
      } else {
        // Normal authenticated user flow
        const [userRolesRes, usersRes] = await Promise.all([
          supabase
            .from('user_admin_roles')
            .select(`
              *,
              users:user_id(full_name, email, is_admin),
              admin_roles:role_id(*),
              granted_by_user:granted_by(full_name)
            `)
            .order('granted_at', { ascending: false }),
          supabase.from('users').select('id, full_name, email, is_admin').order('full_name'),
        ]);

        if (userRolesRes.data) setUserRoles(userRolesRes.data as any);
        if (usersRes.data) setAllUsers(usersRes.data);
      }
    } catch (error) {
      console.error('Error fetching admin roles data:', error);
      toast.error('Failed to load admin roles data');
    } finally {
      setLoading(false);
    }
  };

  const handleAssignRole = async () => {
    if (!assignForm.user_id || !assignForm.role_id) {
      toast.error('Please select both user and role');
      return;
    }

    try {
      const { error } = await supabase.from('user_admin_roles').insert({
        user_id: assignForm.user_id,
        role_id: assignForm.role_id,
        granted_by: profile?.id,
        notes: assignForm.notes || null,
        is_active: true,
      });

      if (error) throw error;

      const { error: updateError } = await supabase
        .from('users')
        .update({ is_admin: true })
        .eq('id', assignForm.user_id);

      if (updateError) throw updateError;

      toast.success('Role assigned successfully');
      setAssignDialogOpen(false);
      setAssignForm({ user_id: '', role_id: '', notes: '' });
      fetchData();
    } catch (error: any) {
      console.error('Error assigning role:', error);
      if (error.code === '23505') {
        toast.error('This user already has this role assigned');
      } else {
        toast.error('Failed to assign role');
      }
    }
  };

  const handleToggleRoleStatus = async (roleAssignmentId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('user_admin_roles')
        .update({ is_active: !currentStatus })
        .eq('id', roleAssignmentId);

      if (error) throw error;

      toast.success(currentStatus ? 'Role deactivated' : 'Role activated');
      fetchData();
    } catch (error) {
      console.error('Error toggling role status:', error);
      toast.error('Failed to update role status');
    }
  };

  const handleRemoveRole = async (roleAssignmentId: string, userId: string) => {
    try {
      const { error } = await supabase
        .from('user_admin_roles')
        .delete()
        .eq('id', roleAssignmentId);

      if (error) throw error;

      const { data: remainingRoles } = await supabase
        .from('user_admin_roles')
        .select('id')
        .eq('user_id', userId)
        .eq('is_active', true);

      if (!remainingRoles || remainingRoles.length === 0) {
        await supabase
          .from('users')
          .update({ is_admin: false })
          .eq('id', userId);
      }

      toast.success('Role removed successfully');
      fetchData();
    } catch (error) {
      console.error('Error removing role:', error);
      toast.error('Failed to remove role');
    }
  };

  const handleCreateRole = async () => {
    if (!newRoleForm.name || !newRoleForm.display_name || !newRoleForm.description) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      const { error } = await supabase.from('admin_roles').insert({
        name: newRoleForm.name.toLowerCase().replace(/\s+/g, '_'),
        display_name: newRoleForm.display_name,
        description: newRoleForm.description,
        permissions: newRoleForm.permissions,
        is_system_role: false,
      });

      if (error) throw error;

      toast.success('Role created successfully');
      setCreateRoleDialogOpen(false);
      setNewRoleForm({ name: '', display_name: '', description: '', permissions: {} });
      fetchData();
    } catch (error: any) {
      console.error('Error creating role:', error);
      if (error.code === '23505') {
        toast.error('A role with this name already exists');
      } else {
        toast.error('Failed to create role');
      }
    }
  };

  const handleUpdateRole = async () => {
    if (!selectedRole) return;

    try {
      const { error } = await supabase
        .from('admin_roles')
        .update({
          display_name: selectedRole.display_name,
          description: selectedRole.description,
          permissions: selectedRole.permissions,
        })
        .eq('id', selectedRole.id);

      if (error) throw error;

      toast.success('Role updated successfully');
      setEditRoleDialogOpen(false);
      setSelectedRole(null);
      fetchData();
    } catch (error) {
      console.error('Error updating role:', error);
      toast.error('Failed to update role');
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    if (!confirm('Are you sure you want to delete this role? All users with this role will lose it.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('admin_roles')
        .delete()
        .eq('id', roleId);

      if (error) throw error;

      toast.success('Role deleted successfully');
      fetchData();
    } catch (error) {
      console.error('Error deleting role:', error);
      toast.error('Failed to delete role');
    }
  };

  const getUserPermissions = (userRole: UserAdminRole): Record<string, boolean> => {
    return {
      ...userRole.admin_roles.permissions,
      ...(userRole.custom_permissions || {}),
    };
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center">Loading admin roles...</div>
        </CardContent>
      </Card>
    );
  }

  if (!hasManageAdminsPermission) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-muted-foreground">
            <AlertCircle className="h-12 w-12 mx-auto mb-4" />
            <p>You do not have permission to manage admin roles.</p>
            <p className="text-sm mt-2">Only users with &quot;Manage Admins&quot; permission can access this section.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 border-blue-200 dark:border-blue-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            Super Administrators with Full Access
          </CardTitle>
          <CardDescription>Users with complete control over all platform features</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3">
            {userRoles
              .filter((ur) => ur.admin_roles?.name === 'super_admin' && ur.is_active)
              .map((superAdmin) => (
                <div
                  key={superAdmin.id}
                  className="flex items-center justify-between p-4 bg-white dark:bg-gray-900 rounded-lg border border-blue-200 dark:border-blue-800 shadow-sm"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                      <Shield className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <div className="font-semibold text-lg">{superAdmin.users?.full_name || 'Unknown'}</div>
                      <div className="text-sm font-medium text-blue-600 dark:text-blue-400">
                        {superAdmin.users?.email || 'unknown@example.com'}
                      </div>
                    </div>
                  </div>
                  <Badge className="bg-blue-600 text-white">Full Access</Badge>
                </div>
              ))}
            {userRoles.filter((ur) => ur.admin_roles?.name === 'super_admin' && ur.is_active).length === 0 && (
              <div className="text-center text-muted-foreground py-4">
                No super administrators found
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="assignments" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="assignments">Admin Assignments</TabsTrigger>
          <TabsTrigger value="roles">Roles & Permissions</TabsTrigger>
        </TabsList>

        <TabsContent value="assignments" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Admin Users</CardTitle>
                  <CardDescription>Manage admin role assignments for users</CardDescription>
                </div>
                <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <UserPlus className="h-4 w-4 mr-2" />
                      Assign Role
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Assign Admin Role</DialogTitle>
                      <DialogDescription>Assign a role to grant admin permissions to a user</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>User</Label>
                        <Select value={assignForm.user_id} onValueChange={(value) => setAssignForm({ ...assignForm, user_id: value })}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select user" />
                          </SelectTrigger>
                          <SelectContent>
                            {allUsers.map((user) => (
                              <SelectItem key={user.id} value={user.id}>
                                {user.full_name} ({user.email})
                                {user.is_admin && <Badge variant="secondary" className="ml-2">Admin</Badge>}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Role</Label>
                        <Select value={assignForm.role_id} onValueChange={(value) => setAssignForm({ ...assignForm, role_id: value })}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                          <SelectContent>
                            {roles.map((role) => (
                              <SelectItem key={role.id} value={role.id}>
                                {role.display_name}
                                {role.is_system_role && <Badge variant="outline" className="ml-2">System</Badge>}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Notes (Optional)</Label>
                        <Textarea
                          placeholder="Add any notes about this role assignment..."
                          value={assignForm.notes}
                          onChange={(e) => setAssignForm({ ...assignForm, notes: e.target.value })}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setAssignDialogOpen(false)}>Cancel</Button>
                      <Button onClick={handleAssignRole}>Assign Role</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Granted By</TableHead>
                    <TableHead>Granted At</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {userRoles.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        No admin role assignments found
                      </TableCell>
                    </TableRow>
                  ) : (
                    userRoles.map((userRole) => (
                      <TableRow key={userRole.id}>
                        <TableCell>
                          <div>
                            <div className="font-semibold text-base">{userRole.users?.full_name || 'Unknown'}</div>
                            <div className="text-sm font-medium text-blue-600 dark:text-blue-400">{userRole.users?.email || 'unknown@example.com'}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={userRole.admin_roles?.is_system_role ? 'default' : 'secondary'}>
                            {userRole.admin_roles?.display_name || 'Unknown'}
                          </Badge>
                          {userRole.admin_roles?.name === 'super_admin' && (
                            <Badge className="ml-2 bg-blue-600 text-white">Full Access</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={userRole.is_active}
                            onCheckedChange={() => handleToggleRoleStatus(userRole.id, userRole.is_active)}
                          />
                        </TableCell>
                        <TableCell className="text-sm">
                          {userRole.granted_by_user?.full_name || 'System'}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(userRole.granted_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveRole(userRole.id, userRole.user_id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="roles" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Admin Roles</CardTitle>
                  <CardDescription>Manage available admin roles and their permissions</CardDescription>
                </div>
                <Dialog open={createRoleDialogOpen} onOpenChange={setCreateRoleDialogOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Create Role
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[80vh]">
                    <DialogHeader>
                      <DialogTitle>Create New Role</DialogTitle>
                      <DialogDescription>Define a new admin role with custom permissions</DialogDescription>
                    </DialogHeader>
                    <ScrollArea className="max-h-[60vh] pr-4">
                      <div className="space-y-4">
                        <div>
                          <Label>Role Name (Internal)</Label>
                          <Input
                            placeholder="e.g., custom_moderator"
                            value={newRoleForm.name}
                            onChange={(e) => setNewRoleForm({ ...newRoleForm, name: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label>Display Name</Label>
                          <Input
                            placeholder="e.g., Custom Moderator"
                            value={newRoleForm.display_name}
                            onChange={(e) => setNewRoleForm({ ...newRoleForm, display_name: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label>Description</Label>
                          <Textarea
                            placeholder="Describe what this role can do..."
                            value={newRoleForm.description}
                            onChange={(e) => setNewRoleForm({ ...newRoleForm, description: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label className="mb-3 block">Permissions</Label>
                          <div className="space-y-3">
                            {Object.entries(PERMISSION_LABELS).map(([key, { label, description }]) => (
                              <div key={key} className="flex items-start space-x-3 p-3 border rounded-lg">
                                <Switch
                                  checked={newRoleForm.permissions[key] || false}
                                  onCheckedChange={(checked) =>
                                    setNewRoleForm({
                                      ...newRoleForm,
                                      permissions: { ...newRoleForm.permissions, [key]: checked },
                                    })
                                  }
                                />
                                <div className="flex-1">
                                  <div className="font-medium">{label}</div>
                                  <div className="text-sm text-muted-foreground">{description}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </ScrollArea>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setCreateRoleDialogOpen(false)}>Cancel</Button>
                      <Button onClick={handleCreateRole}>Create Role</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {roles.map((role) => (
                  <Card key={role.id}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-lg">{role.display_name}</CardTitle>
                            {role.is_system_role && (
                              <Badge variant="outline">System Role</Badge>
                            )}
                          </div>
                          <CardDescription className="mt-1">{role.description}</CardDescription>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedRole(role);
                              setEditRoleDialogOpen(true);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          {!role.is_system_role && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteRole(role.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(role.permissions).map(([key, value]) => {
                          if (!value) return null;
                          const permLabel = PERMISSION_LABELS[key]?.label || key;
                          return (
                            <Badge key={key} variant="secondary">
                              <Check className="h-3 w-3 mr-1" />
                              {permLabel}
                            </Badge>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {selectedRole && (
        <Dialog open={editRoleDialogOpen} onOpenChange={setEditRoleDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>Edit Role: {selectedRole.display_name}</DialogTitle>
              <DialogDescription>
                {selectedRole.is_system_role
                  ? 'System roles can only have their permissions modified'
                  : 'Modify the role details and permissions'}
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh] pr-4">
              <div className="space-y-4">
                {!selectedRole.is_system_role && (
                  <>
                    <div>
                      <Label>Display Name</Label>
                      <Input
                        value={selectedRole.display_name}
                        onChange={(e) =>
                          setSelectedRole({ ...selectedRole, display_name: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <Label>Description</Label>
                      <Textarea
                        value={selectedRole.description}
                        onChange={(e) =>
                          setSelectedRole({ ...selectedRole, description: e.target.value })
                        }
                      />
                    </div>
                  </>
                )}
                <div>
                  <Label className="mb-3 block">Permissions</Label>
                  <div className="space-y-3">
                    {Object.entries(PERMISSION_LABELS).map(([key, { label, description }]) => (
                      <div key={key} className="flex items-start space-x-3 p-3 border rounded-lg">
                        <Switch
                          checked={selectedRole.permissions[key] || false}
                          onCheckedChange={(checked) =>
                            setSelectedRole({
                              ...selectedRole,
                              permissions: { ...selectedRole.permissions, [key]: checked },
                            })
                          }
                        />
                        <div className="flex-1">
                          <div className="font-medium">{label}</div>
                          <div className="text-sm text-muted-foreground">{description}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditRoleDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleUpdateRole}>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
