/** Arabic and Persian digits as 0 to 9. */
export const western = (text: string) => text.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 15));
