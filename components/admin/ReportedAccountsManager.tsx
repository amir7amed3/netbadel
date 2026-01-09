'use client';

import { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';
import { RefreshCw, CheckCircle, XCircle, UserX, UserCheck } from 'lucide-react';

export function ReportedAccountsManager() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('account_reports')
        .select(`
          *,
          reporter:users!account_reports_reporter_id_fkey(id, full_name, email),
          reported_user:users!account_reports_reported_user_id_fkey(id, full_name, email, account_status)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReports(data || []);
    } catch (error: any) {
      toast({
        title: t.common.error,
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReviewReport = async (reportId: string, newStatus: 'reviewed' | 'dismissed') => {
    try {
      const { error } = await supabase
        .from('account_reports')
        .update({ status: newStatus })
        .eq('id', reportId);

      if (error) throw error;

      toast({
        title: t.common.success,
        description: `Report ${newStatus}`,
      });

      fetchReports();
    } catch (error: any) {
      toast({
        title: t.common.error,
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleBanAccount = async (userId: string, ban: boolean) => {
    try {
      const { error } = await supabase
        .from('users')
        .update({ account_status: ban ? 'banned' : 'active' })
        .eq('id', userId);

      if (error) throw error;

      toast({
        title: t.common.success,
        description: ban ? t.admin.ban_account : t.admin.unban_account,
      });

      fetchReports();
    } catch (error: any) {
      toast({
        title: t.common.error,
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === 'pending') return <Badge variant="outline">Pending</Badge>;
    if (status === 'reviewed') return <Badge className="bg-green-500">Reviewed</Badge>;
    return <Badge variant="secondary">Dismissed</Badge>;
  };

  const getAccountStatusBadge = (status: string) => {
    if (status === 'active') return <Badge className="bg-green-500">Active</Badge>;
    if (status === 'under_review') return <Badge variant="outline" className="border-yellow-500 text-yellow-700">Under Review</Badge>;
    return <Badge variant="destructive">Banned</Badge>;
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{t.admin.reported_accounts}</CardTitle>
        <Button onClick={fetchReports} variant="outline" size="sm" disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8 text-gray-500">{t.common.loading}</div>
        ) : reports.length === 0 ? (
          <div className="text-center py-8 text-gray-500">No reports found</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reported User</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Reporter</TableHead>
                <TableHead>Report Status</TableHead>
                <TableHead>Account Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.map((report) => (
                <TableRow key={report.id}>
                  <TableCell>{report.reported_user?.full_name || report.reported_user?.email}</TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{report.reason}</div>
                      {report.comment && (
                        <div className="text-xs text-gray-500 mt-1">{report.comment}</div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{report.reporter?.full_name || report.reporter?.email}</TableCell>
                  <TableCell>{getStatusBadge(report.status)}</TableCell>
                  <TableCell>{getAccountStatusBadge(report.reported_user?.account_status || 'active')}</TableCell>
                  <TableCell>{new Date(report.created_at).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      {report.status === 'pending' && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleReviewReport(report.id, 'reviewed')}
                          >
                            <CheckCircle className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleReviewReport(report.id, 'dismissed')}
                          >
                            <XCircle className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                      {report.reported_user?.account_status !== 'banned' ? (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleBanAccount(report.reported_user.id, true)}
                        >
                          <UserX className="h-4 w-4 mr-1" />
                          Ban
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleBanAccount(report.reported_user.id, false)}
                        >
                          <UserCheck className="h-4 w-4 mr-1" />
                          Unban
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
