import { rngChance, rngPick, type Rng } from './rng';
import type { RaceEventType } from './types';

// v1 placeholder tuning, same spirit as EVENT_TUNING in events.ts — a
// documented guess, not final. Revisit after playtesting.
export const RARE_MESSAGE_CHANCE = 0.12;

interface MessagePool {
	common: string[];
	rare: string[];
}

const POOLS: Record<RaceEventType, MessagePool> = {
	good_start: {
		common: [
			'{0} gets a great start!',
			'{0} nails the launch off the line!',
			'{0} makes a lightning getaway!',
			'{0} jumps forward at the lights!',
			'{0} gets the perfect start!',
			'{0} surges off the line!'
		],
		rare: ['{0} rockets away — one of the starts of the season!', '{0} gets a start for the ages!']
	},
	bad_start: {
		common: [
			'{0} bogs down off the line.',
			'{0} gets swamped at the start.',
			'{0} stumbles off the line.',
			'{0} loses ground in the opening scramble.',
			'{0} fluffs the start.',
			'{0} gets bogged down in the pack.'
		],
		rare: [
			'{0} nearly stalls on the grid — a disastrous start!',
			'{0} gets buried at the start, a real horror show.'
		]
	},
	turn1_incident: {
		common: [
			'Turn 1 incident! {0} loses ground.',
			'Contact into Turn 1! {0} is squeezed wide.',
			'Chaos at the first corner — {0} takes the brunt of it.',
			'{0} is caught up in a Turn 1 scuffle.',
			'Elbows out at Turn 1 — {0} comes off worse.'
		],
		rare: ['Pileup at Turn 1! {0} is lucky to still be running.']
	},
	rain: {
		common: [
			'Surprise rain hits the circuit!',
			'Dark clouds roll in — the track is greasy now!',
			'Rain starts to fall, and grip disappears!',
			'A sudden downpour catches the field off guard!',
			'The heavens open over the circuit!'
		],
		rare: ['A monsoon hits without warning — this changes everything!']
	},
	safety_car: {
		common: [
			'Safety Car deployed! The gaps are reset.',
			'Yellow flags everywhere — the Safety Car comes out!',
			'The field bunches up behind the Safety Car!',
			'Safety Car! Every gap on the timing screen just vanished.'
		],
		rare: ['Safety Car! And it stays out for lap after lap — the race is scrambled.']
	},
	red_flag: {
		common: [
			'Red flag! The race is stopped and restarted.',
			'Session stopped — red flag shown to all drivers!',
			'Red flag! The cars are called back to the pits.'
		],
		rare: ['Red flag! A dramatic stoppage nobody saw coming.']
	},
	dnf: {
		common: [
			'{0} retires with a mechanical failure.',
			'{0} pulls off with smoke pouring from the engine.',
			'{0} is out! Trouble spotted, and the car slows to a stop.',
			'{0} grinds to a halt on track.',
			'{0} is parked at the side of the circuit — race over.'
		],
		rare: ['{0} suffers a spectacular mechanical failure — a heartbreaking end.']
	},
	overtake: {
		common: [
			'{0} overtakes {1}!',
			'{0} muscles past {1}!',
			'{0} finds a way through on {1}!',
			'A bold move — {0} gets past {1}!',
			'{0} sends it down the inside of {1}!'
		],
		rare: ['{0} pulls off a stunning move around the outside of {1}!']
	},
	final_lap_overtake: {
		common: [
			'Dramatic last-lap move! {0} snatches it from {1} right at the line!',
			'On the final lap, {0} dives past {1} for the position!',
			'Right at the death, {0} gets the better of {1}!'
		],
		rare: ['Unbelievable scenes! {0} steals it from {1} in the closing meters!']
	},
	stewards_decision: {
		common: [
			"Contested stewards' decision! {0} is promoted over {1}.",
			'The stewards step in — {0} is handed the place ahead of {1}.',
			'After a lengthy review, {0} is elevated above {1}.'
		],
		rare: ["A stunning stewards' reversal! {0} leapfrogs {1} after the review."]
	},
	photo_finish: {
		common: [
			'Photo finish! {0} just holds off {1}.',
			"It's that close — {0} edges out {1} at the line!",
			'{0} crosses the line a whisker ahead of {1}!'
		],
		rare: ['The closest finish in years! {0} beats {1} by a whisker!']
	}
};

function fill(template: string, args: string[]): string {
	return template.replace(/\{(\d)\}/g, (_, i: string) => args[Number(i)] ?? '');
}

/** Generates race-event flavor text: picks a pool (rare occasionally, common otherwise), then a line from it. */
export function pickMessage(rng: Rng, type: RaceEventType, ...args: string[]): string {
	const pool = POOLS[type];
	const useRare = pool.rare.length > 0 && rngChance(rng, RARE_MESSAGE_CHANCE);
	const template = rngPick(rng, useRare ? pool.rare : pool.common);
	return fill(template, args);
}
