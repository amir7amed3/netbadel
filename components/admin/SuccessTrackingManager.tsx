'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { RefreshCw, Download, TrendingUp, Users, MessageSquare, Star, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface ListingRemoval {
  id: string;
  user_id: string;
  listing_id: string | null;
  listing_title: string;
  listing_category: string | null;
  removal_reason: string;
  no_match_details: string | null;
  created_at: string;
  users: {
    full_name: string;
  };
}

interface Testimonial {
  id: string;
  user_id: string;
  listing_removal_id: string | null;
  testimonial_text: string;
  rating: number | null;
  can_publish: boolean;
  is_published: boolean;
  category: string | null;
  created_at: string;
  users: {
    full_name: string;
  };
  listing_removals: {
    listing_title: string;
  } | null;
}

export function SuccessTrackingManager() {
  const { t } = useLanguage();
  const [removals, setRemovals] = useState<ListingRemoval[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');

  const categories = Object.entries(t.categories).map(([key, value]) => ({ key, value }));
  const [stats, setStats] = useState({
    totalSwaps: 0,
    totalRemovals: 0,
    conversionRate: 0,
    avgRating: 0,
  });

  useEffect(() => {
    fetchData();
  }, [categoryFilter, dateFilter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      let removalsQuery = supabase
        .from('listing_removals')
        .select('*, users(*)')
        .order('created_at', { ascending: false });

      let testimonialsQuery = supabase
        .from('testimonials')
        .select('*, users(*), listing_removals(*)')
        .order('created_at', { ascending: false });

      if (categoryFilter !== 'all') {
        removalsQuery = removalsQuery.eq('listing_category', categoryFilter);
        testimonialsQuery = testimonialsQuery.eq('category', categoryFilter);
      }

      if (dateFilter !== 'all') {
        const date = new Date();
        if (dateFilter === '7days') {
          date.setDate(date.getDate() - 7);
        } else if (dateFilter === '30days') {
          date.setDate(date.getDate() - 30);
        } else if (dateFilter === '90days') {
          date.setDate(date.getDate() - 90);
        }
        const isoDate = date.toISOString();
        removalsQuery = removalsQuery.gte('created_at', isoDate);
        testimonialsQuery = testimonialsQuery.gte('created_at', isoDate);
      }

      const { data: removalsData } = await removalsQuery;
      const { data: testimonialsData } = await testimonialsQuery;

      setRemovals((removalsData as any) || []);
      setTestimonials((testimonialsData as any) || []);

      calculateStats(removalsData || [], testimonialsData || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (removalsData: any[], testimonialsData: any[]) => {
    const totalSwaps = removalsData.filter(r => r.removal_reason === 'successful_swap').length;
    const totalRemovals = removalsData.length;
    const conversionRate = totalRemovals > 0 ? (totalSwaps / totalRemovals) * 100 : 0;

    const ratingsSum = testimonialsData.reduce((sum, t) => sum + (t.rating || 0), 0);
    const avgRating = testimonialsData.length > 0 ? ratingsSum / testimonialsData.length : 0;

    setStats({
      totalSwaps,
      totalRemovals,
      conversionRate,
      avgRating,
    });
  };

  const exportTestimonials = () => {
    const csv = [
      ['Date', 'User', 'Rating', 'Category', 'Testimonial', 'Can Publish', 'Is Published'],
      ...testimonials.map(t => [
        new Date(t.created_at).toLocaleDateString(),
        t.users.full_name,
        t.rating?.toString() || '',
        t.category || '',
        t.testimonial_text.replace(/"/g, '""'),
        t.can_publish ? 'Yes' : 'No',
        t.is_published ? 'Yes' : 'No',
      ])
    ];

    const csvContent = csv.map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `testimonials-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const toggleTestimonialPublish = async (id: string, currentStatus: boolean) => {
    await supabase
      .from('testimonials')
      .update({ is_published: !currentStatus })
      .eq('id', id);
    fetchData();
  };

  const getReasonIcon = (reason: string) => {
    switch (reason) {
      case 'successful_swap':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'item_unavailable':
        return <XCircle className="h-5 w-5 text-blue-600" />;
      case 'no_match':
        return <AlertCircle className="h-5 w-5 text-amber-600" />;
      default:
        return null;
    }
  };

  const getReasonLabel = (reason: string) => {
    switch (reason) {
      case 'successful_swap':
        return 'Successful Swap';
      case 'item_unavailable':
        return 'Item Unavailable';
      case 'no_match':
        return 'No Match';
      default:
        return reason;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Successful Swaps</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.totalSwaps}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Removals</CardTitle>
            <Users className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalRemovals}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
            <MessageSquare className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.conversionRate.toFixed(1)}%</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
            <Star className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgRating.toFixed(1)}/5</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <CardTitle>Success Tracking</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder={t.explore.all_categories} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t.explore.all_categories}</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.key} value={category.value}>
                      {category.value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={dateFilter} onValueChange={setDateFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="7days">Last 7 Days</SelectItem>
                  <SelectItem value="30days">Last 30 Days</SelectItem>
                  <SelectItem value="90days">Last 90 Days</SelectItem>
                </SelectContent>
              </Select>

              <Button variant="outline" size="sm" onClick={fetchData}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="removals">
            <TabsList>
              <TabsTrigger value="removals">Removals ({removals.length})</TabsTrigger>
              <TabsTrigger value="testimonials">Testimonials ({testimonials.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="removals" className="space-y-4 mt-4">
              {removals.map((removal) => (
                <Card key={removal.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {getReasonIcon(removal.removal_reason)}
                          <span className="font-semibold">{removal.listing_title}</span>
                          <Badge variant="secondary">{removal.listing_category}</Badge>
                        </div>
                        <p className="text-sm text-gray-600 mb-1">
                          User: {removal.users.full_name}
                        </p>
                        <p className="text-sm text-gray-600 mb-1">
                          Reason: {getReasonLabel(removal.removal_reason)}
                        </p>
                        {removal.no_match_details && (
                          <p className="text-sm text-gray-500">
                            Details: {removal.no_match_details}
                          </p>
                        )}
                        <p className="text-xs text-gray-400 mt-2">
                          {new Date(removal.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            <TabsContent value="testimonials" className="space-y-4 mt-4">
              <div className="flex justify-end mb-4">
                <Button onClick={exportTestimonials} variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Export CSV
                </Button>
              </div>

              {testimonials.map((testimonial) => (
                <Card key={testimonial.id}>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="font-semibold">{testimonial.users.full_name}</span>
                            <Badge variant="secondary">{testimonial.category}</Badge>
                            {testimonial.is_published && (
                              <Badge className="bg-green-500">Published</Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-1 mb-2">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`h-4 w-4 ${
                                  i < (testimonial.rating || 0)
                                    ? 'fill-yellow-400 text-yellow-400'
                                    : 'text-gray-300'
                                }`}
                              />
                            ))}
                          </div>
                          <p className="text-sm text-gray-700 mb-2">
                            "{testimonial.testimonial_text}"
                          </p>
                          <p className="text-xs text-gray-500">
                            Can publish: {testimonial.can_publish ? 'Yes' : 'No'}
                          </p>
                          <p className="text-xs text-gray-400 mt-2">
                            {new Date(testimonial.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      {testimonial.can_publish && (
                        <Button
                          size="sm"
                          variant={testimonial.is_published ? 'outline' : 'default'}
                          onClick={() => toggleTestimonialPublish(testimonial.id, testimonial.is_published)}
                        >
                          {testimonial.is_published ? 'Unpublish' : 'Publish'}
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
