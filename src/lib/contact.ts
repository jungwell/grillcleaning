/**
 * Business contact details shown across the site.
 * The phone number comes from NEXT_PUBLIC_BUSINESS_PHONE, e.g. "(513) 555-0100".
 * When it is not set, the site shows no phone number rather than a placeholder.
 */
export const BUSINESS_EMAIL = "info@sevenhillsandgrill.com";

export const BUSINESS_PHONE = (process.env.NEXT_PUBLIC_BUSINESS_PHONE || "").trim();

function toTelHref(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `tel:+1${digits}`;
  return digits ? `tel:+${digits}` : "";
}

export const BUSINESS_PHONE_HREF = toTelHref(BUSINESS_PHONE);

/** E.164 form for structured data, or undefined when no phone is configured. */
export const BUSINESS_PHONE_E164 = BUSINESS_PHONE_HREF ? BUSINESS_PHONE_HREF.replace("tel:", "") : undefined;
