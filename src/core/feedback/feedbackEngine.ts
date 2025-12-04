// Feedback event union type
export type FeedbackEvent =
  | { type: 'correct_high'; playerName: string; stat: number } // stat >= 100
  | { type: 'correct_low'; playerName: string; stat: number }  // stat < 20
  | { type: 'helpPenalty'; playerName: string; stat: number }
  | { type: 'used'; playerName: string }
  | { type: 'unknownPlayer'; input: string };

/**
 * getFeedbackMessage returns a feedback string for the given event, or null/empty string if no feedback should be shown.
 *
 * Easy Mode:
 *   - Only show feedback for stat >= 100 ("big win" praise) or stat < 20 ("dud" roast)
 *   - No feedback for help penalty, duplicate/used, unknown, or mid-tier picks (20–99)
 *
 * Expert Mode:
 *   - Show feedback for stat >= 100 ("big win"), stat < 20 ("dud"), used, help penalty, or unknown
 *   - No feedback for mid-tier picks (20–99), unless help was used
 */
function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getFeedbackMessage(event: FeedbackEvent): string | null {
  switch (event.type) {
    case 'correct_high': {
      const templates = [
        `Big win for ${event.playerName}! (+${event.stat})`,
        `${event.playerName} delivers a huge score! (+${event.stat})`,
        `Touchdown! ${event.playerName} racks up ${event.stat} points!`,
        `Massive pick: ${event.playerName} (+${event.stat})`,
        `Legendary! ${event.playerName} adds ${event.stat} to your tally!`
      ];
      return randomFrom(templates);
    }
    case 'correct_low': {
      const templates = [
        `Dud pick! ${event.playerName} only had ${event.stat}.`,
        `Ouch, just ${event.stat} for ${event.playerName}.`,
        `Not much there—${event.playerName} with ${event.stat}.`,
        `Low stats: ${event.playerName} (${event.stat})`,
        `Benchwarmer vibes: ${event.playerName} (${event.stat})`
      ];
      return randomFrom(templates);
    }
    case 'helpPenalty': {
      const templates = [
        `Help cost you half the points for ${event.playerName}! (+${event.stat})`,
        `Assist used! ${event.playerName} only nets ${event.stat} this time.`,
        `Penalty! ${event.playerName} scores just ${event.stat} with help.`,
        `Coaching assist: ${event.playerName} gets a reduced ${event.stat}.`,
        `Half points for ${event.playerName} after using help.`
      ];
      return randomFrom(templates);
    }
    case 'used': {
      const templates = [
        `Already used ${event.playerName}!`,
        `No repeats! ${event.playerName} is off the board.`,
        `${event.playerName} has already played. Try another!`,
        `Flag on the play: ${event.playerName} was already picked.`,
        `Oops! ${event.playerName} can't go twice.`
      ];
      return randomFrom(templates);
    }
    case 'unknownPlayer': {
      const templates = [
        `Who? Couldn't find "${event.input}".`,
        `No record for "${event.input}". Try again!`,
        `"${event.input}" isn't on the roster.`,
        `Unknown player: "${event.input}".`,
        `No stats for "${event.input}". Check your spelling!`
      ];
      return randomFrom(templates);
    }
    default:
      return null;
  }
} 