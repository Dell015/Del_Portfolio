/**
 * What the chat says when it can't answer. Shared by the API (sent with each error)
 * and the chat window, so the words live in one place.
 */
export const CHAT_ERRORS = {
  /** Turned off (CHAT_ENABLED, the chat:paused key in Redis, or no database on the live site). */
  off: "The chat is off right now. The contact form reaches me directly.",
  /** Daily cap hit, or every AI service is out of its free quota or failing. */
  resting: "I'm resting for today. Use the contact form and I'll get back to you.",
  /** Per-visitor hourly limit. */
  "slow-down": "That's a lot of questions for one hour. Try again in a bit, or use the contact form.",
  /** The visitor needs to pass the "are you human" check first. */
  captcha: "Quick check that you're human, then I'll answer.",
  /** Empty, too long, or malformed message. */
  invalid: "Keep it to one question of up to 500 characters.",
  /** Not from this site, or a bot. */
  forbidden: "This chat only works on Randel's website.",
} as const;

export type ChatErrorCode = keyof typeof CHAT_ERRORS;

/** Longest message a visitor can send, in characters. */
export const CHAT_MAX_INPUT = 500;
