import type { Metadata } from 'next';
import { connection } from 'next/server';
import SelfRegistration from '@/components/registration/SelfRegistration';
import { SELF_REGISTRATION, isOpen } from '@/lib/selfRegistration';

export const metadata: Metadata = {
  title: 'Staff registration',
  description:
    "Protocol and technical team registration for the 23rd East African Magistrates' and Judges' Association conference in Kigali.",
  robots: { index: false },
};

export default async function StaffPage() {
  // Render per request so the page closes on time instead of being cached as
  // open from build time.
  await connection();
  const config = SELF_REGISTRATION.staff;
  return (
    <SelfRegistration
      categories={config.categories}
      initiallyOpen={isOpen(config)}
      deadline={config.deadline.toISOString()}
      eyebrow="Conference Staff"
      title="Staff registration"
      intro="Protocol and technical team members can register here. Please include a clear profile photo."
      closedTitle="Staff registration has closed"
      closedMessage="Staff registration has closed. Please contact the organising committee if you still need to register."
      successTitle="Registration received"
      successMessage="Thank you. Your registration has been received and a confirmation email is on its way."
    />
  );
}
