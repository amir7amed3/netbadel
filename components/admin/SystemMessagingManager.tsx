'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import { Send, RefreshCw } from 'lucide-react';
import { sendSystemMessage, SYSTEM_MESSAGE_TEMPLATES, SystemMessageType } from '@/lib/systemMessaging';

interface SupportTicket {
  id: string;
  user_id: string;
  user_message: string;
  admin_reply: string | null;
  status: string;
  created_at: string;
  users: {
    full_name: string;
    email: string;
  };
}

export function SystemMessagingManager() {
  const { toast } = useToast();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [messageType, setMessageType] = useState<SystemMessageType>('safety_tip');
  const [subjectEn, setSubjectEn] = useState('');
  const [subjectAr, setSubjectAr] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [bodyAr, setBodyAr] = useState('');
  const [sending, setSending] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('support_tickets')
        .select('*, users(full_name, email)')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTickets(data || []);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLoadTemplate = (type: SystemMessageType) => {
    const template = SYSTEM_MESSAGE_TEMPLATES[type];
    if (template) {
      setSubjectEn(template.subject_en);
      setSubjectAr(template.subject_ar);
      setBodyEn(template.body_en);
      setBodyAr(template.body_ar);
    }
  };

  const handleSendMessage = async () => {
    if (!selectedUserId || !bodyEn) {
      toast({
        title: 'Error',
        description: 'Please provide user ID and message body',
        variant: 'destructive',
      });
      return;
    }

    setSending(true);
    try {
      const messageText = bodyEn;

      await supabase.rpc('send_system_chat_message', {
        p_recipient_user_id: selectedUserId,
        p_message_text: messageText,
        p_message_type: messageType,
      });

      toast({
        title: 'Success',
        description: 'System message sent successfully',
      });

      setSelectedUserId('');
      setSubjectEn('');
      setSubjectAr('');
      setBodyEn('');
      setBodyAr('');
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  const handleReplyToTicket = async (ticketId: string, userId: string) => {
    if (!replyText.trim()) return;

    try {
      await supabase.rpc('send_system_chat_message', {
        p_recipient_user_id: userId,
        p_message_text: replyText,
        p_message_type: 'support_reply',
      });

      await supabase
        .from('support_tickets')
        .update({
          admin_reply: replyText,
          status: 'resolved',
          resolved_at: new Date().toISOString(),
        })
        .eq('id', ticketId);

      toast({
        title: 'Success',
        description: 'Reply sent successfully',
      });

      setReplyingTo(null);
      setReplyText('');
      fetchTickets();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Send System Message</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium">User ID</label>
            <Input
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              placeholder="Enter user UUID"
            />
          </div>

          <div>
            <label className="text-sm font-medium">Message Type</label>
            <Select
              value={messageType}
              onValueChange={(value: SystemMessageType) => {
                setMessageType(value);
                handleLoadTemplate(value);
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="safety_tip">Safety Tip</SelectItem>
                <SelectItem value="violation_warning">Violation Warning</SelectItem>
                <SelectItem value="report_notification">Report Notification</SelectItem>
                <SelectItem value="item_removal">Item Removal</SelectItem>
                <SelectItem value="support_reply">Support Reply</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Subject (English)</label>
              <Input
                value={subjectEn}
                onChange={(e) => setSubjectEn(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Subject (Arabic)</label>
              <Input
                value={subjectAr}
                onChange={(e) => setSubjectAr(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Body (English)</label>
              <Textarea
                value={bodyEn}
                onChange={(e) => setBodyEn(e.target.value)}
                rows={6}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Body (Arabic)</label>
              <Textarea
                value={bodyAr}
                onChange={(e) => setBodyAr(e.target.value)}
                rows={6}
              />
            </div>
          </div>

          <Button
            onClick={handleSendMessage}
            disabled={sending}
            className="w-full"
          >
            <Send className="mr-2 h-4 w-4" />
            {sending ? 'Sending...' : 'Send Message'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Support Tickets</CardTitle>
          <Button onClick={fetchTickets} size="sm" variant="outline">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p>Loading...</p>
          ) : tickets.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No support tickets</p>
          ) : (
            <div className="space-y-4">
              {tickets.map((ticket) => (
                <Card key={ticket.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <p className="font-medium">{ticket.users.full_name}</p>
                        <p className="text-sm text-gray-500">{ticket.users.email}</p>
                      </div>
                      <Badge>{ticket.status}</Badge>
                    </div>

                    <div className="bg-gray-50 p-3 rounded mb-3">
                      <p className="text-sm">{ticket.user_message}</p>
                    </div>

                    {ticket.admin_reply && (
                      <div className="bg-blue-50 p-3 rounded mb-3">
                        <p className="text-sm font-medium mb-1">Admin Reply:</p>
                        <p className="text-sm">{ticket.admin_reply}</p>
                      </div>
                    )}

                    {!ticket.admin_reply && replyingTo === ticket.id ? (
                      <div className="space-y-2">
                        <Textarea
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Type your reply..."
                          rows={3}
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleReplyToTicket(ticket.id, ticket.user_id)}
                          >
                            Send Reply
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setReplyingTo(null);
                              setReplyText('');
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : !ticket.admin_reply ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setReplyingTo(ticket.id)}
                      >
                        Reply
                      </Button>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
