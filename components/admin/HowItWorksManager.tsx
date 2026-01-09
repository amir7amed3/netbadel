'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/lib/supabase';
import { Edit2, Trash2, Plus, Save } from 'lucide-react';
import { toast } from 'sonner';

interface HowItWorksStep {
  id: string;
  step_number: number;
  icon_name: string;
  title_en: string;
  title_ar: string;
  caption_en: string;
  caption_ar: string;
  is_active: boolean;
}

export function HowItWorksManager() {
  const [steps, setSteps] = useState<HowItWorksStep[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingStep, setEditingStep] = useState<HowItWorksStep | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSteps();
  }, []);

  const fetchSteps = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('how_it_works')
        .select('*')
        .order('step_number', { ascending: true });

      if (error) throw error;
      setSteps(data || []);
    } catch (error: any) {
      toast.error('Failed to load steps: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!editingStep) return;

    setSaving(true);
    try {
      if (editingStep.id.startsWith('new-')) {
        const { error } = await supabase
          .from('how_it_works')
          .insert({
            step_number: editingStep.step_number,
            icon_name: editingStep.icon_name,
            title_en: editingStep.title_en,
            title_ar: editingStep.title_ar,
            caption_en: editingStep.caption_en,
            caption_ar: editingStep.caption_ar,
            is_active: editingStep.is_active,
          });

        if (error) throw error;
        toast.success('Step created successfully');
      } else {
        const { error } = await supabase
          .from('how_it_works')
          .update({
            step_number: editingStep.step_number,
            icon_name: editingStep.icon_name,
            title_en: editingStep.title_en,
            title_ar: editingStep.title_ar,
            caption_en: editingStep.caption_en,
            caption_ar: editingStep.caption_ar,
            is_active: editingStep.is_active,
          })
          .eq('id', editingStep.id);

        if (error) throw error;
        toast.success('Step updated successfully');
      }

      fetchSteps();
      setDialogOpen(false);
      setEditingStep(null);
    } catch (error: any) {
      toast.error('Failed to save: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this step?')) return;

    try {
      const { error } = await supabase
        .from('how_it_works')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Step deleted successfully');
      fetchSteps();
    } catch (error: any) {
      toast.error('Failed to delete: ' + error.message);
    }
  };

  const handleAddNew = () => {
    const newStep: HowItWorksStep = {
      id: `new-${Date.now()}`,
      step_number: steps.length + 1,
      icon_name: 'Circle',
      title_en: '',
      title_ar: '',
      caption_en: '',
      caption_ar: '',
      is_active: true,
    };
    setEditingStep(newStep);
    setDialogOpen(true);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>How It Works Steps</CardTitle>
            <CardDescription>Manage the steps shown on the home page</CardDescription>
          </div>
          <Button onClick={handleAddNew} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Step
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="text-center py-8">Loading...</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">Step</TableHead>
                <TableHead>Icon</TableHead>
                <TableHead>Title (EN)</TableHead>
                <TableHead>Title (AR)</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {steps.map((step) => (
                <TableRow key={step.id}>
                  <TableCell className="font-medium">{step.step_number}</TableCell>
                  <TableCell>{step.icon_name}</TableCell>
                  <TableCell>{step.title_en}</TableCell>
                  <TableCell dir="rtl">{step.title_ar}</TableCell>
                  <TableCell>
                    {step.is_active ? (
                      <span className="text-green-600 font-medium">Active</span>
                    ) : (
                      <span className="text-gray-400">Inactive</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingStep(step);
                        setDialogOpen(true);
                      }}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(step.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingStep?.id.startsWith('new-') ? 'Add New Step' : 'Edit Step'}
            </DialogTitle>
            <DialogDescription>
              Edit the step details in both English and Arabic
            </DialogDescription>
          </DialogHeader>

          {editingStep && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Step Number</Label>
                  <Input
                    type="number"
                    value={editingStep.step_number}
                    onChange={(e) =>
                      setEditingStep({ ...editingStep, step_number: parseInt(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <Label>Icon Name</Label>
                  <Input
                    value={editingStep.icon_name}
                    onChange={(e) => setEditingStep({ ...editingStep, icon_name: e.target.value })}
                    placeholder="e.g., Upload, Target, Search"
                  />
                  <p className="text-xs text-gray-500 mt-1">Lucide icon name</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Title (English)</Label>
                <Input
                  value={editingStep.title_en}
                  onChange={(e) => setEditingStep({ ...editingStep, title_en: e.target.value })}
                  placeholder="Short title in English"
                />
              </div>

              <div className="space-y-2">
                <Label>Title (Arabic)</Label>
                <Input
                  value={editingStep.title_ar}
                  onChange={(e) => setEditingStep({ ...editingStep, title_ar: e.target.value })}
                  placeholder="العنوان بالعربية"
                  dir="rtl"
                />
              </div>

              <div className="space-y-2">
                <Label>Caption (English)</Label>
                <Textarea
                  value={editingStep.caption_en}
                  onChange={(e) => setEditingStep({ ...editingStep, caption_en: e.target.value })}
                  placeholder="Brief description in English"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Caption (Arabic)</Label>
                <Textarea
                  value={editingStep.caption_ar}
                  onChange={(e) => setEditingStep({ ...editingStep, caption_ar: e.target.value })}
                  placeholder="الوصف بالعربية"
                  dir="rtl"
                  rows={3}
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is-active"
                  checked={editingStep.is_active}
                  onCheckedChange={(checked) =>
                    setEditingStep({ ...editingStep, is_active: checked })
                  }
                />
                <Label htmlFor="is-active">Active (visible on home page)</Label>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                  Cancel
                </Button>
                <Button onClick={handleSave} disabled={saving}>
                  {saving ? (
                    <>Saving...</>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
