import type { Metadata } from 'next';
import { connection } from 'next/server';
import SelfRegistration from '@/components/registration/SelfRegistration';
import { SELF_REGISTRATION, isOpen } from '@/lib/selfRegistration';

export const metadata: Metadata = {
  title: 'Media registration',
  description:
    "Media accreditation for the 23rd East African Magistrates' and Judges' Association conference in Kigali.",
};

export default async function MediaPage() {
  // Render per request so the page closes on time instead of being cached as
  // open from build time.
  await connection();
  const config = SELF_REGISTRATION.media;
  return (
    <SelfRegistration
      categories={config.categories}
      initiallyOpen={isOpen(config)}
      deadline={config.deadline.toISOString()}
      eyebrow="Media Accreditation"
      title="Media registration"
      intro="Journalists and media crews covering the conference can register here. Please include a clear profile photo."
      closedTitle="Media registration has closed"
      closedMessage="Media registration has closed. For accreditation enquiries, please contact the organising committee."
      successTitle="Media registration received"
      successMessage="Thank you. Your accreditation request has been received and a confirmation email is on its way."
    />
  );
}
