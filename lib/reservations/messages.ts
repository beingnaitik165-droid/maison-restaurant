/** Turns the database's short error codes into sentences a guest can act on. */
const MESSAGES: Record<string, string> = {
  TABLE_TAKEN: "Someone has just reserved this table for that time. Please choose another table or time.",
  TABLE_UNAVAILABLE: "This table is out of service at the moment. Please choose another.",
  UNKNOWN_TABLE: "We couldn't find that table. Please choose one from the plan.",
  TOO_MANY_GUESTS: "Your party is too large for this table. Please choose a bigger one.",
  TOO_FEW_GUESTS: "We keep this table for larger parties. Please choose a smaller one.",
  INVALID_TIME: "Please choose one of the times listed.",
  IN_THE_PAST: "That time has already passed. Please choose a later one.",
  TOO_FAR_AHEAD: "We don't take reservations that far ahead yet.",
  INVALID_DETAILS: "Please check your details and try again.",
  TOO_MANY_RESERVATIONS: "This email address already has three upcoming reservations. Cancel one to make another.",
  CANNOT_CHANGE: "This reservation can no longer be changed.",
  NOT_FOUND: "We couldn't find a reservation with that reference and email address.",
  NOT_CONNECTED: "Online reservations aren't open yet, so nothing has been saved.",
  UNREACHABLE: "We couldn't reach the reservation book, so we can't be sure this was saved. Please check before trying again.",
};

export const messageFor = (code: string) => MESSAGES[code] ?? "Something went wrong and nothing was changed. Please try again.";
export const knownCode = (text: string) => Object.keys(MESSAGES).find((code) => text === code);
