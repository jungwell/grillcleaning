import { dbRun, Booking, Service } from "./db";
import { BUSINESS_EMAIL, BUSINESS_PHONE } from "./contact";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_FROM = "Seven Hills and Grill <bookings@sevenhillsandgrill.com>";

type EmailStatus = "sent" | "failed" | "not_configured";

interface OutgoingEmail {
  to: string;
  subject: string;
  body: string;
  emailType: string;
  bookingId?: string | null;
  replyTo?: string;
}

function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function contactLines(): string {
  const lines = [`- Email: ${BUSINESS_EMAIL}`];
  if (BUSINESS_PHONE) lines.push(`- Phone: ${BUSINESS_PHONE}`);
  return lines.join("\n");
}

async function deliver(email: OutgoingEmail): Promise<EmailStatus> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error(`[Email] RESEND_API_KEY is not set; "${email.emailType}" email was NOT sent.`);
    return "not_configured";
  }

  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || DEFAULT_FROM,
        to: [email.to],
        subject: email.subject,
        text: email.body,
        reply_to: email.replyTo || BUSINESS_EMAIL,
      }),
    });

    if (!res.ok) {
      console.error(`[Email] Send failed (${res.status}) for "${email.emailType}":`, await res.text());
      return "failed";
    }
    return "sent";
  } catch (err) {
    console.error(`[Email] Send threw for "${email.emailType}":`, err);
    return "failed";
  }
}

/** Sends an email and records what actually happened to it in email_log. */
async function sendEmail(email: OutgoingEmail): Promise<EmailStatus> {
  const status = await deliver(email);
  await dbRun(
    `INSERT INTO email_log (recipient, subject, body, email_type, booking_id, status)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [email.to, email.subject, email.body, email.emailType, email.bookingId || null, status]
  );
  return status;
}

function bookingAddress(booking: Booking): string {
  return `${booking.customer_address}, ${booking.customer_city}, ${booking.customer_state} ${booking.customer_zip}`;
}

export async function sendBookingConfirmation(booking: Booking, service: Service) {
  const subject = `We received your booking request - ${service.name} on ${booking.booking_date}`;
  const body = `Hi ${booking.customer_name},

Thank you for booking with Seven Hills and Grill! We've received your request and will contact you shortly to confirm your appointment.

Booking Details:
- Booking ID: ${booking.id}
- Service: ${service.name}
- Date: ${booking.booking_date}
- Time: ${booking.booking_time}
- Address: ${bookingAddress(booking)}
- Total: ${formatPrice(booking.total_cents)}

Payment is collected at the time of service.

If you need to reschedule or cancel, please contact us:
${contactLines()}

Thank you for choosing Seven Hills and Grill!`;

  return sendEmail({
    to: booking.customer_email,
    subject,
    body,
    emailType: "booking_confirmation",
    bookingId: booking.id,
  });
}

/** Tells the business owner a new booking came in. No-op until OWNER_EMAIL is set. */
export async function sendOwnerBookingAlert(booking: Booking, service: Service) {
  const ownerEmail = process.env.OWNER_EMAIL;
  if (!ownerEmail) {
    console.error("[Email] OWNER_EMAIL is not set; the new-booking alert was NOT sent.");
    return "not_configured" as EmailStatus;
  }

  const subject = `New booking: ${service.name} on ${booking.booking_date} at ${booking.booking_time}`;
  const body = `A new booking request came in on sevenhillsandgrill.com.

Customer: ${booking.customer_name}
Phone: ${booking.customer_phone}
Email: ${booking.customer_email}
Address: ${bookingAddress(booking)}

Service: ${service.name}
Date: ${booking.booking_date}
Time: ${booking.booking_time}
Total: ${formatPrice(booking.total_cents)}
Notes: ${booking.notes || "(none)"}

Booking ID: ${booking.id}

The customer was told you would contact them to confirm. Reply to this email to reach them directly.`;

  return sendEmail({
    to: ownerEmail,
    subject,
    body,
    emailType: "owner_booking_alert",
    bookingId: booking.id,
    replyTo: booking.customer_email,
  });
}

export async function sendBookingReminder(booking: Booking, service: Service) {
  const subject = `Reminder: ${service.name} Tomorrow at ${booking.booking_time}`;
  const body = `Hi ${booking.customer_name},

This is a friendly reminder that your grill cleaning appointment is tomorrow!

Appointment Details:
- Service: ${service.name}
- Date: ${booking.booking_date}
- Time: ${booking.booking_time}
- Address: ${bookingAddress(booking)}

Please ensure your grill is accessible and the area around it is clear.

If you need to reschedule, please contact us as soon as possible:
${contactLines()}

See you tomorrow!
Seven Hills and Grill`;

  const status = await sendEmail({
    to: booking.customer_email,
    subject,
    body,
    emailType: "booking_reminder",
    bookingId: booking.id,
  });

  if (status === "sent") {
    await dbRun("UPDATE bookings SET reminder_sent = 1 WHERE id = ?", [booking.id]);
  }
  return status;
}
