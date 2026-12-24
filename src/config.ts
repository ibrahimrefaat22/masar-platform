/** The academy's WhatsApp number in international form, digits only. Set when building: VITE_WHATSAPP=... */
export const WHATSAPP = (import.meta.env.VITE_WHATSAPP ?? '').replace(/\D/g, '');

/** The scene beside the age picker: 'balloons', 'cake' or 'grow'. Waiting for the owner's choice. Open the page with ?ideas to compare. */
export const AGE_SCENE = 'grow' as const;
