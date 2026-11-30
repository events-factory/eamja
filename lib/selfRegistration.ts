// Self-registration routes for groups registering outside the (closed) public
// form. Each closes itself at its deadline: the page checks the time on every
// request, and the SmartEvent proxy refuses their categories after it.
//
// Deadlines are Kigali time (UTC+2). Change them here to reopen or extend.

export interface SelfRegistrationCategory {
  id: number;
  label: string;
}

export interface SelfRegistrationConfig {
  categories: SelfRegistrationCategory[];
  deadline: Date;
}

export const SELF_REGISTRATION = {
  // /media: journalists and media crews.
  media: {
    categories: [{ id: 213, label: 'Media' }],
    deadline: new Date('2026-11-29T11:00:00+02:00'),
  },
  // /staff: protocol and technical teams.
  staff: {
    categories: [
      { id: 214, label: 'Protocol' },
      { id: 215, label: 'Technical' },
    ],
    deadline: new Date('2026-11-30T15:00:00+02:00'),
  },
} satisfies Record<string, SelfRegistrationConfig>;

export function isOpen(
  config: SelfRegistrationConfig,
  now: number = Date.now(),
): boolean {
  return now < config.deadline.getTime();
}

// True when `ticketId` belongs to a self-registration route whose deadline has
// passed. Categories not listed here are left to SmartEvent.
export function categoryClosed(
  ticketId: string | null,
  now: number = Date.now(),
): boolean {
  return Object.values(SELF_REGISTRATION).some(
    (config) =>
      config.categories.some((c) => String(c.id) === ticketId) &&
      !isOpen(config, now),
  );
}
