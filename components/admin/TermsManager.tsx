'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/lib/supabase';
import { Edit2, Trash2, Plus, Save } from 'lucide-react';
import { toast } from 'sonner';

interface TermsSection {
  id: string;
  section_number: number;
  title_en: string;
  title_ar: string;
  content_en: string;
  content_ar: string;
  is_active: boolean;
}

export function TermsManager() {
  const [sections, setSections] = useState<TermsSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingSection, setEditingSection] = useState<TermsSection | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSections();
  }, []);

  const fetchSections = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('terms_and_conditions')
        .select('*')
        .order('section_number', { ascending: true });

      if (error) throw error;
      setSections(data || []);
    } catch (error: any) {
      toast.error('Failed to load sections: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!editingSection) return;

    setSaving(true);
    try {
      if (editingSection.id.startsWith('new-')) {
        const { error } = await supabase
          .from('terms_and_conditions')
          .insert({
            section_number: editingSection.section_number,
            title_en: editingSection.title_en,
            title_ar: editingSection.title_ar,
            content_en: editingSection.content_en,
            content_ar: editingSection.content_ar,
            is_active: editingSection.is_active,
          });

        if (error) throw error;
        toast.success('Section created successfully');
      } else {
        const { error } = await supabase
          .from('terms_and_conditions')
          .update({
            section_number: editingSection.section_number,
            title_en: editingSection.title_en,
            title_ar: editingSection.title_ar,
            content_en: editingSection.content_en,
            content_ar: editingSection.content_ar,
            is_active: editingSection.is_active,
          })
          .eq('id', editingSection.id);

        if (error) throw error;
        toast.success('Section updated successfully');
      }

      fetchSections();
      setDialogOpen(false);
      setEditingSection(null);
    } catch (error: any) {
      toast.error('Failed to save: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this section?')) return;

    try {
      const { error } = await supabase
        .from('terms_and_conditions')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Section deleted successfully');
      fetchSections();
    } catch (error: any) {
      toast.error('Failed to delete: ' + error.message);
    }
  };

  const handleAddNew = () => {
    const newSection: TermsSection = {
      id: `new-${Date.now()}`,
      section_number: sections.length + 1,
      title_en: '',
      title_ar: '',
      content_en: '',
      content_ar: '',
      is_active: true,
    };
    setEditingSection(newSection);
    setDialogOpen(true);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Terms & Conditions Sections</CardTitle>
            <CardDescription>Manage the sections shown on the Terms page</CardDescription>
          </div>
          <Button onClick={handleAddNew} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Section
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
                <TableHead className="w-20">Section</TableHead>
                <TableHead>Title (EN)</TableHead>
                <TableHead>Title (AR)</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sections.map((section) => (
                <TableRow key={section.id}>
                  <TableCell className="font-medium">{section.section_number}</TableCell>
                  <TableCell>{section.title_en}</TableCell>
                  <TableCell dir="rtl">{section.title_ar}</TableCell>
                  <TableCell>
                    {section.is_active ? (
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
                        setEditingSection(section);
                        setDialogOpen(true);
                      }}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(section.id)}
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
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingSection?.id.startsWith('new-') ? 'Add New Section' : 'Edit Section'}
            </DialogTitle>
            <DialogDescription>
              Edit the section details in both English and Arabic
            </DialogDescription>
          </DialogHeader>

          {editingSection && (
            <div className="space-y-4">
              <div>
                <Label>Section Number</Label>
                <Input
                  type="number"
                  value={editingSection.section_number}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, section_number: parseInt(e.target.value) })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>Title (English)</Label>
                <Input
                  value={editingSection.title_en}
                  onChange={(e) => setEditingSection({ ...editingSection, title_en: e.target.value })}
                  placeholder="Section title in English"
                />
              </div>

              <div className="space-y-2">
                <Label>Title (Arabic)</Label>
                <Input
                  value={editingSection.title_ar}
                  onChange={(e) => setEditingSection({ ...editingSection, title_ar: e.target.value })}
                  placeholder="العنوان بالعربية"
                  dir="rtl"
                />
              </div>

              <div className="space-y-2">
                <Label>Content (English)</Label>
                <Textarea
                  value={editingSection.content_en}
                  onChange={(e) => setEditingSection({ ...editingSection, content_en: e.target.value })}
                  placeholder="Full description in English"
                  rows={5}
                />
              </div>

              <div className="space-y-2">
                <Label>Content (Arabic)</Label>
                <Textarea
                  value={editingSection.content_ar}
                  onChange={(e) => setEditingSection({ ...editingSection, content_ar: e.target.value })}
                  placeholder="الوصف الكامل بالعربية"
                  dir="rtl"
                  rows={5}
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is-active"
                  checked={editingSection.is_active}
                  onCheckedChange={(checked) =>
                    setEditingSection({ ...editingSection, is_active: checked })
                  }
                />
                <Label htmlFor="is-active">Active (visible on Terms page)</Label>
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
