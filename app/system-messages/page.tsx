'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Mail, MailOpen, MessageCircle, RefreshCw } from 'lucide-react';
import {
  getUserSystemMessages,
  markSystemMessageAsRead,
  createSupportTicket,
  SystemMessage,
} from '@/lib/systemMessaging';

export default function SystemMessagesPage() {
  const { user, profile } = useAuth();
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [messages, setMessages] = useState<SystemMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMessage, setSelectedMessage] = useState<SystemMessage | null>(null);
  const [replyDialogOpen, setReplyDialogOpen] = useState(false);
  const [replyMessage, setReplyMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (profile) {
      fetchMessages();
    }
  }, [profile]);

  const fetchMessages = async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const data = await getUserSystemMessages(profile.id);
      setMessages(data);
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

  const handleMessageClick = async (message: SystemMessage) => {
    setSelectedMessage(message);
    if (!message.is_read) {
      try {
        await markSystemMessageAsRead(message.id);
        setMessages(messages.map(m =>
          m.id === message.id ? { ...m, is_read: true, read_at: new Date().toISOString() } : m
        ));
      } catch (error: any) {
        console.error('Failed to mark as read:', error);
      }
    }
  };

  const handleReply = () => {
    setReplyDialogOpen(true);
  };

  const handleSubmitReply = async () => {
    if (!profile || !replyMessage.trim()) return;

    setSubmitting(true);
    try {
      await createSupportTicket(
        profile.id,
        replyMessage,
        selectedMessage?.id
      );

      toast({
        title: t.common.success,
        description: t.system_messages.message_received,
      });

      setReplyDialogOpen(false);
      setReplyMessage('');
      setSelectedMessage(null);
    } catch (error: any) {
      toast({
        title: t.common.error,
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getMessageSubject = (message: SystemMessage) => {
    return language === 'ar' ? message.subject_ar : message.subject_en;
  };

  const getMessageBody = (message: SystemMessage) => {
    return language === 'ar' ? message.body_ar : message.body_en;
  };

  if (!user || !profile) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">{t.system_messages.inbox}</h1>
          <Button onClick={fetchMessages} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <RefreshCw className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : messages.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Mail className="h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-500">{t.system_messages.no_messages}</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => (
              <Card
                key={message.id}
                className={`cursor-pointer hover:shadow-md transition-shadow ${
                  !message.is_read ? 'border-[#00B2BF] border-2' : ''
                }`}
                onClick={() => handleMessageClick(message)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {message.is_read ? (
                        <MailOpen className="h-5 w-5 text-gray-400" />
                      ) : (
                        <Mail className="h-5 w-5 text-[#00B2BF]" />
                      )}
                      <div>
                        <CardTitle className="text-lg">
                          {getMessageSubject(message)}
                        </CardTitle>
                        <p className="text-sm text-gray-500 mt-1">
                          {t.system_messages.from_netbadel_team}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge variant="secondary">
                        {t.system_messages.message_types[message.message_type]}
                      </Badge>
                      <span className="text-xs text-gray-500">
                        {new Date(message.created_at).toLocaleDateString(
                          language === 'ar' ? 'ar-EG' : 'en-US'
                        )}
                      </span>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        )}

        {selectedMessage && (
          <Dialog open={!!selectedMessage} onOpenChange={() => setSelectedMessage(null)}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{getMessageSubject(selectedMessage)}</DialogTitle>
                <DialogDescription>
                  {t.system_messages.from_netbadel_team} •{' '}
                  {new Date(selectedMessage.created_at).toLocaleDateString(
                    language === 'ar' ? 'ar-EG' : 'en-US'
                  )}
                </DialogDescription>
              </DialogHeader>

              <div className="py-4">
                <pre className="whitespace-pre-wrap font-sans text-sm">
                  {getMessageBody(selectedMessage)}
                </pre>
              </div>

              <DialogFooter>
                <Button onClick={handleReply} className="bg-[#00B2BF] hover:bg-[#00B2BF]/90">
                  <MessageCircle className="h-4 w-4 mr-2" />
                  {t.system_messages.reply_to_support}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}

        <Dialog open={replyDialogOpen} onOpenChange={setReplyDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t.system_messages.create_ticket}</DialogTitle>
              <DialogDescription>
                {t.system_messages.message_received}
              </DialogDescription>
            </DialogHeader>

            <div className="py-4">
              <Textarea
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder={t.system_messages.your_message}
                rows={6}
              />
            </div>

            <DialogFooter>
              <Button onClick={() => setReplyDialogOpen(false)} variant="outline">
                {t.common.cancel}
              </Button>
              <Button
                onClick={handleSubmitReply}
                disabled={submitting || !replyMessage.trim()}
                className="bg-[#00B2BF] hover:bg-[#00B2BF]/90"
              >
                {submitting ? t.common.loading : t.common.confirm}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
