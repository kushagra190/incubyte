export const TERMS_VERSION = "1.0";

const lastUpdated = "December 13, 2026";

const termsSections = [
  {
    title: "Eligibility",
    paragraphs: [
      "You must be legally able to use this service where you live. If local law requires a parent or guardian, use the service with their permission.",
    ],
  },
  {
    title: "Accounts and security",
    paragraphs: [
      "Provide an email address you control and keep your sign-in details private. You are responsible for activity carried out through your account. Contact the site operator if you believe your account has been accessed without permission.",
    ],
  },
  {
    title: "Bookings and cancellations",
    paragraphs: [
      "A booking is recorded when the service confirms it and assigns a booking reference. In this demo, a booking is not proof of payment.",
      "You may cancel a confirmed booking only before the event start time. A successful cancellation restores the booked seats to the event inventory. Cancellations are not available after the event starts.",
    ],
  },
  {
    title: "Manager and admin responsibilities",
    paragraphs: [
      "Managers must request access and wait for admin approval before managing listings. Managers are responsible for accurate event details, venue information, dates, prices, and seat availability for events they manage.",
      "Admins review manager requests and oversee event listings and booking records. Access may be limited when an account or listing does not follow these terms.",
    ],
  },
  {
    title: "Prohibited use",
    paragraphs: [
      "Do not abuse the service, scrape its pages or APIs, hoard tickets, automate bookings, interfere with other users, or attempt to bypass access controls or booking limits.",
    ],
  },
  {
    title: "Payments in this demo",
    paragraphs: [
      "Riwayaat is a demonstration application. It does not process payments. Payment method fields shown in the interface are simulated and must not be used to submit real payment details.",
    ],
  },
  {
    title: "Changes and contact",
    paragraphs: [
      "These sample terms may change as the demo evolves. The current version and last-updated date appear above. For questions, contact the person or organization operating your Riwayaat instance; this demo has no dedicated support inbox.",
    ],
  },
];

const privacySections = [
  {
    title: "Information stored",
    paragraphs: [
      "The application stores your email address, a password hash (not your plain-text password), account type and manager-approval status, terms acceptance time and version, bookings, and wishlist entries.",
    ],
  },
  {
    title: "How information is used",
    paragraphs: [
      "Account information is used to sign you in and apply account permissions. Booking and wishlist information is used to show your events and tickets. Admins can review account and manager-application information; event managers can see booking details for events they manage.",
    ],
  },
  {
    title: "Payments",
    paragraphs: [
      "This demo does not process payments and is not intended to collect real card, bank, or payment-account details. Do not enter real payment information into simulated checkout fields.",
    ],
  },
  {
    title: "Retention and security",
    paragraphs: [
      "This demonstration has no automated data-retention schedule or self-service account deletion. Records remain in the database managed by the operator until they are removed. Passwords are stored as hashes, and the application uses account permissions to restrict access to booking data.",
    ],
  },
  {
    title: "Changes and contact",
    paragraphs: [
      "This sample notice may change as the demo evolves. The current terms version and last-updated date appear above. For privacy questions or a data-removal request, contact the person or organization operating your Riwayaat instance; this demo has no dedicated support inbox.",
    ],
  },
];

function LegalPage({ title, sections }) {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-content-secondary">
        Riwayaat · Legal information
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-content-primary sm:text-4xl">
        {title}
      </h1>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-content-secondary">
        <p>Last updated: {lastUpdated}</p>
        <p>Terms version: {TERMS_VERSION}</p>
      </div>
      <p className="mt-5 border-l-2 border-accent pl-3 text-sm font-semibold text-content-primary">
        Sample text only. This is not legal advice.
      </p>
      <div className="mt-8 divide-y divide-border border-y border-border">
        {sections.map((section) => (
          <section key={section.title} className="py-5">
            <h2 className="text-xl font-semibold text-content-primary">
              {section.title}
            </h2>
            {section.paragraphs.map((paragraph) => (
              <p
                key={paragraph}
                className="mt-3 max-w-3xl text-sm leading-7 text-content-secondary"
              >
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </div>
    </main>
  );
}

export function TermsPage() {
  return <LegalPage title="Terms & Conditions" sections={termsSections} />;
}

export function PrivacyPage() {
  return <LegalPage title="Privacy Policy" sections={privacySections} />;
}
