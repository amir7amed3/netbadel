'use client';

import { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';
import { RefreshCw, CheckCircle, XCircle, Eye } from 'lucide-react';

export function ReportedItemsManager() {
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
        .from('item_reports')
        .select(`
          *,
          reporter:users!item_reports_reporter_id_fkey(id, full_name, email),
          listing:listings(id, offered_title, is_hidden, user_id)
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
        .from('item_reports')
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

  const handleRestoreItem = async (listingId: string) => {
    try {
      const { error } = await supabase
        .from('listings')
        .update({ is_hidden: false, report_count: 0 })
        .eq('id', listingId);

      if (error) throw error;

      toast({
        title: t.common.success,
        description: t.admin.restore_item,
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

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{t.admin.reported_items}</CardTitle>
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
                <TableHead>Listing</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Reporter</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.map((report) => (
                <TableRow key={report.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{report.listing?.offered_title}</div>
                      {report.listing?.is_hidden && (
                        <Badge variant="destructive" className="mt-1">Hidden</Badge>
                      )}
                    </div>
                  </TableCell>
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
                      {report.listing?.is_hidden && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRestoreItem(report.listing.id)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Restore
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
