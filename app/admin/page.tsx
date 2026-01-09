'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase, supabaseUrl } from '@/lib/supabase';
import {
  RefreshCw, Users, FileText, Heart, Download, Database, Trash2, Loader2,
  Play, Square, Edit2, Check, X, UserX, UserCheck, Palette, Save, ListOrdered, ArrowLeft
} from 'lucide-react';
import { toast } from 'sonner';
import { useSimulation } from '@/contexts/SimulationContext';
import { HowItWorksManager } from '@/components/admin/HowItWorksManager';
import { TermsManager } from '@/components/admin/TermsManager';
import { ReportedItemsManager } from '@/components/admin/ReportedItemsManager';
import { ReportedAccountsManager } from '@/components/admin/ReportedAccountsManager';
import { TrustRatingsManager } from '@/components/admin/TrustRatingsManager';
import { AdsManager } from '@/components/admin/AdsManager';
import { SuccessTrackingManager } from '@/components/admin/SuccessTrackingManager';
import { SystemMessagingManager } from '@/components/admin/SystemMessagingManager';
import { WelcomeMessageManager } from '@/components/admin/WelcomeMessageManager';
import { AdminRolesManager } from '@/components/admin/AdminRolesManager';
import { AppSettingsManager } from '@/components/admin/AppSettingsManager';
import { DemoModeToggle } from '@/components/DemoModeToggle';

export default function AdminPage() {
  const { user, profile } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const { isActive: simulationActive, startSimulation, stopSimulation } = useSimulation();

  const [stats, setStats] = useState({ users: 0, listings: 0, matches: 0, activeListings: 0, pendingListings: 0, approvedListings: 0, rejectedListings: 0 });
  const [users, setUsers] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [editingListing, setEditingListing] = useState<any>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  const [branding, setBranding] = useState({
    app_name: 'Netbadel',
    primary_color: '#FF7A00',
    secondary_color: '#FFB000',
    logo_url: '',
    slogan_en: 'Exchange what you have with what you need',
    slogan_ar: 'لنتبادل مانملك بما نحتاج',
  });
  const [savingBranding, setSavingBranding] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    if (!user || !profile) {
      router.push('/');
      return;
    }

    if (!(profile as any).is_admin) {
      toast.error('Access Denied: Admin privileges required');
      router.push('/');
      return;
    }

    fetchData();
    fetchBranding();
  }, [user, profile, router]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: usersData } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });

      const { data: listingsData, error: listingsError } = await supabase
        .from('listings')
        .select('*, users!user_id(full_name, email)')
        .order('created_at', { ascending: false });

      if (listingsError) {
        console.error('Error fetching listings:', listingsError);
        toast.error(`Failed to fetch listings: ${listingsError.message}`);
      }

      const { data: matchesData } = await supabase
        .from('matches')
        .select('*')
        .order('matched_at', { ascending: false });

      setUsers(usersData || []);
      setListings(listingsData || []);
      setMatches(matchesData || []);

      const activeListingsCount = listingsData?.filter(l => l.is_active).length || 0;
      const pendingListingsCount = listingsData?.filter(l => l.approval_status === 'pending' || !l.approval_status).length || 0;
      const approvedListingsCount = listingsData?.filter(l => l.approval_status === 'approved').length || 0;
      const rejectedListingsCount = listingsData?.filter(l => l.approval_status === 'rejected').length || 0;

      setStats({
        users: usersData?.length || 0,
        listings: listingsData?.length || 0,
        matches: matchesData?.length || 0,
        activeListings: activeListingsCount,
        pendingListings: pendingListingsCount,
        approvedListings: approvedListingsCount,
        rejectedListings: rejectedListingsCount,
      });
    } catch (error) {
      console.error(error);
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const fetchBranding = async () => {
    try {
      const { data } = await supabase
        .from('app_settings')
        .select('*')
        .in('setting_key', ['app_name', 'primary_color', 'secondary_color', 'logo_url', 'slogan_en', 'slogan_ar']);

      if (data) {
        const settings: any = {};
        data.forEach((item: any) => {
          settings[item.setting_key] = item.setting_value;
        });
        setBranding(prev => ({ ...prev, ...settings }));
      }
    } catch (error) {
      console.error('Failed to fetch branding:', error);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB');
      return;
    }

    setUploadingLogo(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `logo-${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError, data } = await supabase.storage
        .from('logos')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('logos')
        .getPublicUrl(filePath);

      setBranding({ ...branding, logo_url: publicUrl });
      toast.success('Logo uploaded successfully!');
    } catch (error: any) {
      console.error('Error uploading logo:', error);
      toast.error(error.message || 'Failed to upload logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  const saveBranding = async () => {
    setSavingBranding(true);
    try {
      for (const [key, value] of Object.entries(branding)) {
        await supabase
          .from('app_settings')
          .upsert({ setting_key: key, setting_value: value }, { onConflict: 'setting_key' });
      }
      toast.success('Branding updated successfully!');
    } catch (error) {
      console.error('Failed to save branding:', error);
      toast.error('Failed to update branding');
    } finally {
      setSavingBranding(false);
    }
  };

  const toggleUserStatus = async (userId: string, currentEmail: string) => {
    try {
      toast.info(`User ${currentEmail} status toggled (demo)`);
    } catch (error) {
      toast.error('Failed to update user status');
    }
  };

  const deleteUser = async (userId: string, userEmail: string) => {
    if (!confirm(`Are you sure you want to delete user "${userEmail}"? This will permanently delete their account, listings, and all associated data. This action cannot be undone.`)) {
      return;
    }

    if (!confirm(`Type DELETE to confirm deletion of user "${userEmail}"`)) {
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      console.log('Deleting user:', userId, 'Email:', userEmail);
      console.log('Edge function URL:', `${supabaseUrl}/functions/v1/delete-user`);

      const response = await fetch(
        `${supabaseUrl}/functions/v1/delete-user`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ userId }),
        }
      );

      console.log('Response status:', response.status);
      const result = await response.json();
      console.log('Response result:', result);

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to delete user');
      }

      toast.success(`User ${userEmail} has been permanently deleted from both database and authentication`);
      fetchData();
    } catch (error: any) {
      console.error('Error deleting user:', error);
      toast.error(error.message || 'Failed to delete user');
    }
  };

  const deleteListing = async (id: string) => {
    if (!confirm('Are you sure you want to delete this listing? This action cannot be undone.')) {
      return;
    }

    try {
      await supabase.from('listings').delete().eq('id', id);
      toast.success('Listing deleted successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete listing');
    }
  };

  const toggleListingStatus = async (id: string, currentStatus: boolean) => {
    try {
      await supabase
        .from('listings')
        .update({ is_active: !currentStatus })
        .eq('id', id);
      toast.success(`Listing ${!currentStatus ? 'activated' : 'deactivated'}`);
      fetchData();
    } catch (error) {
      toast.error('Failed to update listing status');
    }
  };

  const approveListing = async (id: string) => {
    try {
      await supabase
        .from('listings')
        .update({
          approval_status: 'approved',
          approved_at: new Date().toISOString(),
          approved_by: user?.id
        })
        .eq('id', id);
      toast.success('Listing approved successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to approve listing');
    }
  };

  const rejectListing = async (id: string) => {
    const reason = prompt('Enter rejection reason (optional):');
    try {
      await supabase
        .from('listings')
        .update({
          approval_status: 'rejected',
          rejection_reason: reason || 'No reason provided'
        })
        .eq('id', id);
      toast.success('Listing rejected');
      fetchData();
    } catch (error) {
      toast.error('Failed to reject listing');
    }
  };

  const openEditDialog = (listing: any) => {
    setEditingListing({ ...listing });
    setEditDialogOpen(true);
  };

  const saveListingEdit = async () => {
    if (!editingListing) return;

    try {
      await supabase
        .from('listings')
        .update({
          offered_title: editingListing.offered_title,
          offered_description: editingListing.offered_description,
          offered_category: editingListing.offered_category,
          desired_category: editingListing.desired_category,
          offered_location: editingListing.offered_location,
        })
        .eq('id', editingListing.id);

      toast.success('Listing updated successfully');
      setEditDialogOpen(false);
      fetchData();
    } catch (error) {
      toast.error('Failed to update listing');
    }
  };

  const exportToCSV = (data: any[], filename: string) => {
    if (!data || data.length === 0) {
      toast.error('No data to export');
      return;
    }
    const csv = [
      Object.keys(data[0]).join(','),
      ...data.map(row => Object.values(row).map(val => JSON.stringify(val)).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.csv`;
    a.click();
    toast.success('Data exported successfully');
  };

  const seedDatabase = async () => {
    if (!confirm('This will create 10 test users, 15 sample listings, and 5 matched pairs with conversations. Continue?')) {
      return;
    }

    setSeeding(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/seed-data?action=seed`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to seed database');

      toast.success(`Created ${result.users} users, ${result.listings} listings, and ${result.matches} matches!`);
      toast.info('Test accounts use password: Test123456!');
      await fetchData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to seed database');
    } finally {
      setSeeding(false);
    }
  };

  const resetDatabase = async () => {
    if (!confirm('WARNING: This will DELETE all test users, listings, matches, and messages. Continue?')) return;
    if (!confirm('Are you absolutely sure? All data will be permanently deleted.')) return;

    setResetting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/seed-data?action=reset`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to reset database');

      toast.success(`Database reset! Deleted ${result.deleted} test users.`);
      await fetchData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to reset database');
    } finally {
      setResetting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4 sm:p-8">
      <div className="container mx-auto max-w-7xl">
        <div className="mb-6">
          <div className="flex items-center gap-4 mb-6">
            <Button
              variant="outline"
              onClick={() => router.push('/profile')}
              size="sm"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Profile
            </Button>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold mb-2">Admin Dashboard</h1>
              <p className="text-sm text-gray-600">Platform overview and management</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <DemoModeToggle />
              <Button
                onClick={simulationActive ? stopSimulation : startSimulation}
                size="sm"
                className={simulationActive ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"}
              >
                {simulationActive ? <Square className="h-4 w-4 mr-2" /> : <Play className="h-4 w-4 mr-2" />}
                {simulationActive ? 'Stop' : 'Simulate'} Live Traffic
              </Button>
              <Button
                onClick={seedDatabase}
                disabled={seeding || resetting}
                size="sm"
                className="bg-green-600 hover:bg-green-700"
              >
                {seeding ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Database className="h-4 w-4 mr-2" />}
                Generate Sample Data
              </Button>
              <Button
                onClick={resetDatabase}
                disabled={seeding || resetting}
                size="sm"
                variant="destructive"
              >
                {resetting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
                Reset
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600">Total Users</CardTitle>
                <Users className="h-5 w-5 text-blue-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.users}</div>
              <p className="text-xs text-gray-500 mt-1">Registered accounts</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600">Total Listings</CardTitle>
                <FileText className="h-5 w-5 text-[#00B2BF]" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.listings}</div>
              <p className="text-xs text-gray-500 mt-1">
                <span className="text-green-600 font-medium">{stats.approvedListings} approved</span>
                {stats.pendingListings > 0 && (
                  <span className="text-orange-600 font-medium"> • {stats.pendingListings} pending</span>
                )}
                {stats.rejectedListings > 0 && (
                  <span className="text-red-600 font-medium"> • {stats.rejectedListings} rejected</span>
                )}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600">Active Exchanges</CardTitle>
                <Heart className="h-5 w-5 text-red-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.matches}</div>
              <p className="text-xs text-gray-500 mt-1">Matched pairs</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600">Simulation</CardTitle>
                <div className={`h-3 w-3 rounded-full ${simulationActive ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold">{simulationActive ? 'Active' : 'Inactive'}</div>
              <p className="text-xs text-gray-500 mt-1">Live preview mode</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="settings" className="space-y-4">
          <div className="overflow-x-auto pb-2">
            <TabsList className="inline-flex w-auto min-w-full">
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="listings">Listings</TabsTrigger>
            <TabsTrigger value="matches">Exchanges</TabsTrigger>
            <TabsTrigger value="success-tracking">Success Tracking</TabsTrigger>
            <TabsTrigger value="system-messaging">System Messages</TabsTrigger>
            <TabsTrigger value="welcome-message">Welcome Message</TabsTrigger>
            <TabsTrigger value="reported-items">Reports</TabsTrigger>
            <TabsTrigger value="reported-accounts">Accounts</TabsTrigger>
            <TabsTrigger value="trust-ratings">Trust</TabsTrigger>
            <TabsTrigger value="advertising">Advertising</TabsTrigger>
            <TabsTrigger value="how-it-works">How It Works</TabsTrigger>
            <TabsTrigger value="terms">Terms</TabsTrigger>
            <TabsTrigger value="admin-roles">Admin Roles</TabsTrigger>
            <TabsTrigger value="branding">Branding</TabsTrigger>
          </TabsList>
          </div>

          <TabsContent value="settings">
            <AppSettingsManager />
          </TabsContent>

          <TabsContent value="users">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>User Management</CardTitle>
                    <CardDescription>View and manage all registered users</CardDescription>
                  </div>
                  <Button onClick={() => exportToCSV(users, 'users')} variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0 sm:p-6">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>City</TableHead>
                        <TableHead>Joined</TableHead>
                        <TableHead>Admin</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((user) => (
                        <TableRow key={user.id}>
                          <TableCell className="font-medium whitespace-nowrap">{user.full_name}</TableCell>
                          <TableCell className="whitespace-nowrap">{user.email}</TableCell>
                          <TableCell className="whitespace-nowrap">{user.city}</TableCell>
                          <TableCell className="whitespace-nowrap">{new Date(user.created_at).toLocaleDateString()}</TableCell>
                          <TableCell>
                            {user.is_admin && <Badge variant="secondary">Admin</Badge>}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              {!user.is_admin && (
                                <Button
                                  onClick={() => toggleUserStatus(user.id, user.email)}
                                  variant="ghost"
                                  size="sm"
                                >
                                  <UserCheck className="h-4 w-4" />
                                </Button>
                              )}
                              <Button
                                onClick={() => deleteUser(user.id, user.email)}
                                variant="ghost"
                                size="sm"
                                className="text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="listings">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Listing Management</CardTitle>
                    <CardDescription>View, edit, approve/reject, and manage all listings</CardDescription>
                  </div>
                  <Button onClick={() => exportToCSV(listings, 'listings')} variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0 sm:p-6">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="min-w-[150px]">Title</TableHead>
                        <TableHead className="min-w-[120px]">Category</TableHead>
                        <TableHead className="min-w-[120px]">Owner</TableHead>
                        <TableHead className="min-w-[100px]">Location</TableHead>
                        <TableHead className="min-w-[100px]">Approval</TableHead>
                        <TableHead className="min-w-[80px]">Status</TableHead>
                        <TableHead className="text-right min-w-[160px]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {listings.map((listing: any) => (
                        <TableRow key={listing.id}>
                          <TableCell className="font-medium max-w-[200px] truncate">
                            {listing.offered_title}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">{listing.offered_category}</TableCell>
                          <TableCell className="whitespace-nowrap">{listing.users?.full_name || 'N/A'}</TableCell>
                          <TableCell className="whitespace-nowrap">{listing.offered_location}</TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                listing.approval_status === 'approved' ? 'default' :
                                listing.approval_status === 'rejected' ? 'destructive' :
                                'secondary'
                              }
                            >
                              {listing.approval_status || 'pending'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={listing.is_active ? 'default' : 'secondary'}>
                              {listing.is_active ? 'Active' : 'Inactive'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              {listing.approval_status !== 'approved' && (
                                <Button
                                  onClick={() => approveListing(listing.id)}
                                  variant="ghost"
                                  size="sm"
                                  className="text-green-600 hover:text-green-700"
                                  title="Approve"
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                              )}
                              {listing.approval_status !== 'rejected' && (
                                <Button
                                  onClick={() => rejectListing(listing.id)}
                                  variant="ghost"
                                  size="sm"
                                  className="text-orange-600 hover:text-orange-700"
                                  title="Reject"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              )}
                              <Button
                                onClick={() => openEditDialog(listing)}
                                variant="ghost"
                                size="sm"
                                title="Edit"
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button
                                onClick={() => deleteListing(listing.id)}
                                variant="ghost"
                                size="sm"
                                className="text-red-600 hover:text-red-700"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="success-tracking">
            <SuccessTrackingManager />
          </TabsContent>

          <TabsContent value="system-messaging">
            <SystemMessagingManager />
          </TabsContent>

          <TabsContent value="welcome-message">
            <WelcomeMessageManager />
          </TabsContent>

          <TabsContent value="matches">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Exchange Management</CardTitle>
                    <CardDescription>View all matched exchanges</CardDescription>
                  </div>
                  <Button onClick={() => exportToCSV(matches, 'matches')} variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {matches.map((match) => (
                    <div key={match.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium">Exchange #{match.id.slice(0, 8)}</p>
                        <p className="text-sm text-gray-600">
                          {new Date(match.matched_at).toLocaleString()}
                        </p>
                      </div>
                      <Badge>Active</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="how-it-works">
            <HowItWorksManager />
          </TabsContent>

          <TabsContent value="terms">
            <TermsManager />
          </TabsContent>

          <TabsContent value="advertising">
            <AdsManager />
          </TabsContent>

          <TabsContent value="admin-roles">
            <AdminRolesManager />
          </TabsContent>

          <TabsContent value="branding">
            <Card className="!bg-[#0C032B] border-[#00B2BF]/30">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Palette className="h-5 w-5 text-[#00B2BF]" />
                  <div>
                    <CardTitle className="text-white">Customize Branding</CardTitle>
                    <CardDescription className="text-gray-300">Personalize your app's appearance</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="app_name" className="text-gray-200">App Name</Label>
                    <Input
                      id="app_name"
                      value={branding.app_name}
                      onChange={(e) => setBranding({ ...branding, app_name: e.target.value })}
                      placeholder="Netbadel"
                      className="bg-white/10 border-[#00B2BF]/30 text-white placeholder:text-gray-400"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="slogan_en" className="text-gray-200">Slogan (English)</Label>
                      <Input
                        id="slogan_en"
                        value={branding.slogan_en}
                        onChange={(e) => setBranding({ ...branding, slogan_en: e.target.value })}
                        placeholder="Exchange what you have with what you need"
                        className="bg-white/10 border-[#00B2BF]/30 text-white placeholder:text-gray-400"
                      />
                    </div>

                    <div>
                      <Label htmlFor="slogan_ar" className="text-gray-200">Slogan (Arabic)</Label>
                      <Input
                        id="slogan_ar"
                        value={branding.slogan_ar}
                        onChange={(e) => setBranding({ ...branding, slogan_ar: e.target.value })}
                        placeholder="لنتبادل مانملك بما نحتاج"
                        className="bg-white/10 border-[#00B2BF]/30 text-white placeholder:text-gray-400"
                        dir="rtl"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label htmlFor="logo_url" className="text-gray-200">Logo</Label>
                    <div className="flex gap-2">
                      <Input
                        id="logo_url"
                        value={branding.logo_url}
                        onChange={(e) => setBranding({ ...branding, logo_url: e.target.value })}
                        placeholder="https://example.com/logo.png"
                        className="flex-1 bg-white/10 border-[#00B2BF]/30 text-white placeholder:text-gray-400"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => document.getElementById('logo-file-input')?.click()}
                        disabled={uploadingLogo}
                        className="bg-[#00B2BF] hover:bg-[#00B2BF]/90 text-white border-[#00B2BF]"
                      >
                        {uploadingLogo ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Upload'}
                      </Button>
                    </div>
                    <input
                      id="logo-file-input"
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <p className="text-xs text-gray-400">Enter a URL or upload an image (max 5MB)</p>
                    {branding.logo_url && (
                      <div className="mt-2 p-4 border border-[#00B2BF]/30 rounded-md bg-white/5">
                        <img
                          src={branding.logo_url}
                          alt="Logo preview"
                          className="h-16 object-contain"
                        />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="primary_color" className="text-gray-200">Primary Color</Label>
                      <div className="flex gap-2">
                        <Input
                          id="primary_color"
                          type="color"
                          value={branding.primary_color}
                          onChange={(e) => setBranding({ ...branding, primary_color: e.target.value })}
                          className="w-20 h-10 bg-white/10 border-[#00B2BF]/30 cursor-pointer"
                        />
                        <Input
                          value={branding.primary_color}
                          onChange={(e) => setBranding({ ...branding, primary_color: e.target.value })}
                          placeholder="#00B2BF"
                          className="bg-white/10 border-[#00B2BF]/30 text-white placeholder:text-gray-400"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="secondary_color" className="text-gray-200">Secondary Color</Label>
                      <div className="flex gap-2">
                        <Input
                          id="secondary_color"
                          type="color"
                          value={branding.secondary_color}
                          onChange={(e) => setBranding({ ...branding, secondary_color: e.target.value })}
                          className="w-20 h-10 bg-white/10 border-[#00B2BF]/30 cursor-pointer"
                        />
                        <Input
                          value={branding.secondary_color}
                          onChange={(e) => setBranding({ ...branding, secondary_color: e.target.value })}
                          placeholder="#E6F9FA"
                          className="bg-white/10 border-[#00B2BF]/30 text-white placeholder:text-gray-400"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#00B2BF]/30">
                  <Button
                    onClick={saveBranding}
                    disabled={savingBranding}
                    className="w-full sm:w-auto bg-[#00B2BF] hover:bg-[#00B2BF]/90 text-white"
                  >
                    {savingBranding ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Save Changes
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reported-items">
            <ReportedItemsManager />
          </TabsContent>

          <TabsContent value="reported-accounts">
            <ReportedAccountsManager />
          </TabsContent>

          <TabsContent value="trust-ratings">
            <TrustRatingsManager />
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Listing</DialogTitle>
            <DialogDescription>Update listing information</DialogDescription>
          </DialogHeader>
          {editingListing && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit_title">Title</Label>
                <Input
                  id="edit_title"
                  value={editingListing.offered_title}
                  onChange={(e) => setEditingListing({ ...editingListing, offered_title: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit_description">Description</Label>
                <textarea
                  id="edit_description"
                  className="w-full min-h-[100px] p-2 border rounded-md"
                  value={editingListing.offered_description}
                  onChange={(e) => setEditingListing({ ...editingListing, offered_description: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit_category">Offered Category</Label>
                  <Input
                    id="edit_category"
                    value={editingListing.offered_category}
                    onChange={(e) => setEditingListing({ ...editingListing, offered_category: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="edit_desired">Desired Category</Label>
                  <Input
                    id="edit_desired"
                    value={editingListing.desired_category}
                    onChange={(e) => setEditingListing({ ...editingListing, desired_category: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="edit_location">Location</Label>
                <Input
                  id="edit_location"
                  value={editingListing.offered_location}
                  onChange={(e) => setEditingListing({ ...editingListing, offered_location: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditDialogOpen(false)}>Cancel</Button>
                <Button onClick={saveListingEdit}>Save Changes</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}