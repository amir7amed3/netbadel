import { supabase } from './supabase';

export type SystemMessageType =
  | 'welcome'
  | 'safety_tip'
  | 'violation_warning'
  | 'report_notification'
  | 'item_removal'
  | 'support_reply';

export interface SystemMessage {
  id: string;
  recipient_user_id: string;
  message_type: SystemMessageType;
  subject_en: string;
  subject_ar: string;
  body_en: string;
  body_ar: string;
  is_read: boolean;
  metadata: any;
  created_at: string;
  read_at: string | null;
}

export interface SupportTicket {
  id: string;
  user_id: string;
  original_system_message_id: string | null;
  user_message: string;
  admin_reply: string | null;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export async function getUserSystemMessages(userId: string): Promise<SystemMessage[]> {
  const { data, error } = await supabase
    .from('system_messages')
    .select('*')
    .eq('recipient_user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function markSystemMessageAsRead(messageId: string): Promise<void> {
  const { error } = await supabase
    .from('system_messages')
    .update({
      is_read: true,
      read_at: new Date().toISOString()
    })
    .eq('id', messageId);

  if (error) throw error;
}

export async function getUnreadSystemMessagesCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('system_messages')
    .select('*', { count: 'exact', head: true })
    .eq('recipient_user_id', userId)
    .eq('is_read', false);

  if (error) throw error;
  return count || 0;
}

export async function createSupportTicket(
  userId: string,
  message: string,
  originalSystemMessageId?: string
): Promise<SupportTicket> {
  const { data, error } = await supabase
    .from('support_tickets')
    .insert({
      user_id: userId,
      user_message: message,
      original_system_message_id: originalSystemMessageId || null,
      status: 'open',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getUserSupportTickets(userId: string): Promise<SupportTicket[]> {
  const { data, error } = await supabase
    .from('support_tickets')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getWelcomeMessage() {
  const { data, error } = await supabase
    .from('welcome_message')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error) throw error;

  if (!data || !data.is_active) {
    return SYSTEM_MESSAGE_TEMPLATES.welcome;
  }

  return {
    subject_en: data.subject_en,
    subject_ar: data.subject_ar,
    body_en: data.body_en,
    body_ar: data.body_ar,
  };
}

export async function sendSystemMessage(
  recipientUserId: string,
  messageType: SystemMessageType,
  subjectEn: string,
  subjectAr: string,
  bodyEn: string,
  bodyAr: string,
  metadata: any = {}
): Promise<string> {
  const { data, error } = await supabase.rpc('send_system_message', {
    p_recipient_user_id: recipientUserId,
    p_message_type: messageType,
    p_subject_en: subjectEn,
    p_subject_ar: subjectAr,
    p_body_en: bodyEn,
    p_body_ar: bodyAr,
    p_metadata: metadata,
  });

  if (error) throw error;
  return data;
}

export async function sendWelcomeMessage(userId: string): Promise<void> {
  const welcomeMessage = await getWelcomeMessage();

  await sendSystemMessage(
    userId,
    'welcome',
    welcomeMessage.subject_en,
    welcomeMessage.subject_ar,
    welcomeMessage.body_en,
    welcomeMessage.body_ar
  );
}

export const SYSTEM_MESSAGE_TEMPLATES = {
  welcome: {
    subject_en: 'Welcome to Netbadel!',
    subject_ar: 'أهلاً بك في نتبادل!',
    body_en: `Welcome to Netbadel!

We're happy to have you with us.

For your safety, please meet people only in public places and never share sensitive personal information.

For exchanges involving high-value items or complex arrangements, we strongly recommend consulting a qualified lawyer to draft appropriate contracts and protect your interests.

We hope you enjoy safe and successful exchanges!`,
    body_ar: `مرحبًا بك في نتبادل!

يسعدنا انضمامك إلينا.

لأجل سلامتك، نرجو أن تكون مقابلاتك في أماكن عامة وألا تشارك أي معلومات شخصية حساسة.

بالنسبة للمقايضات التي تتضمن أشياء ذات قيمة عالية أو ترتيبات معقدة، نوصي بشدة باستشارة محامٍ مؤهل لصياغة العقود المناسبة وحماية مصالحك.

نتمنى لك تجربة تبادل ناجحة وآمنة!`,
  },
  safety_tip: {
    subject_en: 'Safety Reminder',
    subject_ar: 'تذكير بالسلامة',
    body_en: `Safety Tips for Exchanges:

• Always meet in public places
• Bring a friend if possible
• Inspect items carefully before exchanging
• Trust your instincts
• Never share sensitive personal information

Stay safe!`,
    body_ar: `نصائح السلامة للتبادل:

• قابل دائمًا في أماكن عامة
• أحضر صديقًا إن أمكن
• افحص العناصر بعناية قبل التبادل
• ثق بحدسك
• لا تشارك معلومات شخصية حساسة أبدًا

ابقَ آمنًا!`,
  },
  violation_warning: {
    subject_en: 'Terms & Conditions Violation Warning',
    subject_ar: 'تحذير من مخالفة الشروط والأحكام',
    body_en: `Your account has received a warning for violating our Terms & Conditions.

Please review our community guidelines and ensure your listings and interactions comply with our policies.

Continued violations may result in account suspension.`,
    body_ar: `تلقى حسابك تحذيرًا بسبب مخالفة شروط وأحكامنا.

يرجى مراجعة إرشادات مجتمعنا والتأكد من أن إعلاناتك وتفاعلاتك تتوافق مع سياساتنا.

قد تؤدي المخالفات المستمرة إلى تعليق الحساب.`,
  },
  report_notification: {
    subject_en: 'Your Account Has Been Reported',
    subject_ar: 'تم الإبلاغ عن حسابك',
    body_en: `Your account has been reported by another user.

Our team is reviewing the case. If you believe this was a mistake, please contact support.

Thank you for your cooperation.`,
    body_ar: `تم الإبلاغ عن حسابك من قبل مستخدم آخر.

يقوم فريقنا بمراجعة الحالة. إذا كنت تعتقد أن هذا كان خطأ، يرجى الاتصال بالدعم.

شكرًا لتعاونك.`,
  },
  item_removal: {
    subject_en: 'Your Listing Has Been Removed',
    subject_ar: 'تم إزالة إعلانك',
    body_en: `Your listing has been removed because it violates our Terms & Conditions.

Common reasons include:
• Prohibited items
• Misleading information
• Inappropriate content

Please ensure future listings comply with our policies.`,
    body_ar: `تم إزالة إعلانك لأنه ينتهك شروطنا وأحكامنا.

الأسباب الشائعة تشمل:
• عناصر محظورة
• معلومات مضللة
• محتوى غير لائق

يرجى التأكد من أن الإعلانات المستقبلية تتوافق مع سياساتنا.`,
  },
  support_reply: {
    subject_en: 'Support Reply',
    subject_ar: 'رد الدعم',
    body_en: `Thank you for contacting support.

Our team has reviewed your inquiry and will respond shortly.

Thank you for your patience.`,
    body_ar: `شكرًا لتواصلك مع الدعم.

راجع فريقنا استفسارك وسيرد قريبًا.

شكرًا لصبرك.`,
  },
};
