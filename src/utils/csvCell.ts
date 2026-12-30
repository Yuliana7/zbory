// Donors write their own comments, and friends name their own jars: in a CSV opened in Excel, Numbers or
// Google Sheets, text that starts like a formula would run as one (a link that sends the sheet away, or
// worse). Such text is written with an apostrophe in front, which spreadsheets read as "this is text",
// and the app's own reader takes it off again.

const FORMULA_START = /^[=+\-@\t\r]/;

export const asTextCell = (value: string): string => (FORMULA_START.test(value) ? `'${value}` : value);

export const fromTextCell = (value: string): string => (value.startsWith("'") && FORMULA_START.test(value.slice(1)) ? value.slice(1) : value);
