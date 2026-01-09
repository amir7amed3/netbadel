'use client';

import { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';
import { RefreshCw, ThumbsUp, ThumbsDown } from 'lucide-react';
import { TrustLevelBadge } from '@/components/TrustLevelBadge';

export function TrustRatingsManager() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id, full_name, email, trust_score, trust_level, account_status')
        .order('trust_score', { ascending: false });

      if (error) throw error;

      const usersWithRatings = await Promise.all(
        (data || []).map(async (user) => {
          const { data: ratings } = await supabase
            .from('trust_ratings')
            .select('rating')
            .eq('rated_user_id', user.id);

          const positive = ratings?.filter(r => r.rating === 'positive').length || 0;
          const negative = ratings?.filter(r => r.rating === 'negative').length || 0;

          return { ...user, positive, negative };
        })
      );

      setUsers(usersWithRatings);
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

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{t.admin.trust_ratings}</CardTitle>
        <Button onClick={fetchUsers} variant="outline" size="sm" disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8 text-gray-500">{t.common.loading}</div>
        ) : users.length === 0 ? (
          <div className="text-center py-8 text-gray-500">No users found</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Trust Score</TableHead>
                <TableHead>Trust Level</TableHead>
                <TableHead>Positive</TableHead>
                <TableHead>Negative</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>{user.full_name || user.email}</TableCell>
                  <TableCell>
                    <Badge variant={user.trust_score >= 0 ? 'default' : 'destructive'}>
                      {user.trust_score}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <TrustLevelBadge trustLevel={user.trust_level} showLabel={false} />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <ThumbsUp className="h-4 w-4 text-green-500" />
                      {user.positive}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <ThumbsDown className="h-4 w-4 text-red-500" />
                      {user.negative}
                    </div>
                  </TableCell>
                  <TableCell>
                    {user.account_status === 'active' && <Badge className="bg-green-500">Active</Badge>}
                    {user.account_status === 'under_review' && (
                      <Badge variant="outline" className="border-yellow-500 text-yellow-700">
                        Under Review
                      </Badge>
                    )}
                    {user.account_status === 'banned' && <Badge variant="destructive">Banned</Badge>}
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
