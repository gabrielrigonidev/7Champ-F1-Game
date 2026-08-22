// Hand-authored low-res pixel art (rendered via PixelArt.svelte) — no image
// files/generators involved, just row-strings where each character is a
// palette key ('.' = transparent). Kept deliberately simple/blocky so it
// reads clearly at small sizes.

// Side-profile silhouette (dome + a slightly offset front/chin bulge, visor
// slit set into the front) — a front-on circle-with-a-centered-bar read as a
// "no entry" traffic sign instead of a helmet, so this uses the same
// two-overlapping-circles construction as CAR_ROWS below for a shape that's
// unambiguous at a glance.
export const HELMET_ROWS = [
	'....HHH.......',
	'..HHHHHHH.....',
	'.HHHHHHHHH....',
	'.HHHHHHHHH....',
	'HHHHHHHHHHH...',
	'HHHHHHHHHHHHH.',
	'HHHHHHHHVVVVVV',
	'.HHHHHHHVVVVVV',
	'.HHHHHHHVVVVVV',
	'..HHHHHHHHHHHH',
	'....HHHHHHHHH.',
	'......HHHHHHH.',
	'........HHH...'
];

export const HELMET_PALETTE: Record<string, string> = {
	H: '#e10600',
	V: '#111116'
};

// Two overlapping helmets — a back one (muted, receding) and a front one
// (full color, offset down-right on top of it) — for the "Skill Duel"
// mode-select icon. An earlier version placed two full-width helmets side
// by side, but that made a 31x13 banner shape that read as an odd stretched
// stripe next to the squarer icons (trophy, flag) it sits alongside; this
// diagonal-stack composition stays close to square (21x18) while still
// reading clearly as "two drivers, head to head".
const DUEL_OFFSET_X = 7;
const DUEL_OFFSET_Y = 5;

function buildDuelRows(): string[] {
	const width = HELMET_ROWS[0].length + DUEL_OFFSET_X;
	const height = HELMET_ROWS.length + DUEL_OFFSET_Y;
	const grid: string[][] = Array.from({ length: height }, () =>
		Array.from({ length: width }, () => '.')
	);

	HELMET_ROWS.forEach((row, y) => {
		row.split('').forEach((ch, x) => {
			if (ch !== '.') grid[y][x] = 'B';
		});
	});

	HELMET_ROWS.forEach((row, y) => {
		row.split('').forEach((ch, x) => {
			if (ch !== '.') grid[y + DUEL_OFFSET_Y][x + DUEL_OFFSET_X] = ch;
		});
	});

	return grid.map((row) => row.join(''));
}

export const DUEL_ROWS = buildDuelRows();
export const DUEL_PALETTE: Record<string, string> = {
	H: '#e10600',
	V: '#111116',
	B: '#5a5a66'
};

// A hex nut/bolt — two of them, side by side, standing in for "two mismatched
// parts bolted together" (the mode-select icon for "Garage Build"; a
// trophy read as a generic "prize" and said nothing about the mode itself).
const BOLT_ROWS = [
	'..HHHHHH..',
	'.HHHHHHHH.',
	'HHHHHHHHHH',
	'HH.VVVV.HH',
	'H.VVVVVV.H',
	'H.VVVVVV.H',
	'H.VVVVVV.H',
	'HH.VVVV.HH',
	'HHHHHHHHHH',
	'.HHHHHHHH.',
	'..HHHHHH..'
];

export const GARAGE_BUILD_ROWS = BOLT_ROWS.map((row) => `${row}..${row}`);
export const GARAGE_BUILD_PALETTE: Record<string, string> = {
	H: '#e10600',
	V: '#111116'
};

export const TROPHY_ROWS = [
	'..DGGGGGGD..',
	'.DGGGGGGGGD.',
	'DGGGGGGGGGGD',
	'DGGGGGGGGGGD',
	'DGGGGGGGGGGD',
	'GDGGGGGGGGDG',
	'.DGGGGGGGGD.',
	'..DGGGGGGD..',
	'...DGGGGD...',
	'....DGGD....',
	'....DGGD....',
	'...DDGGDD...',
	'..DDDGGDDD..',
	'.DDDDGGDDDD.'
];

export const TROPHY_PALETTE: Record<string, string> = {
	G: '#f5c518',
	D: '#b8860b'
};

// Same trophy silhouette, recolored — used for 2nd/3rd place instead of
// drawing separate medal shapes.
export const TROPHY_SILVER_PALETTE: Record<string, string> = {
	G: '#d4d8dd',
	D: '#8a9099'
};

export const TROPHY_BRONZE_PALETTE: Record<string, string> = {
	G: '#cd7f32',
	D: '#8a5323'
};

export const STAR_ROWS = [
	'.....S.....',
	'.....S.....',
	'....SSS....',
	'....SSS....',
	'SSSSSSSSSSS',
	'.SSSSSSSSS.',
	'..SSSSSSS..',
	'..SSS.SSS..',
	'.SSS...SSS.',
	'.SS.....SS.'
];

export const STAR_PALETTE: Record<string, string> = {
	S: '#f5c518'
};

// An open-wheel F1 car (side profile, facing right) built from simple shapes
// rather than hand-typed rows — much easier to get the proportions right
// (long low body, rear wing on a strut, cockpit hump, tapered nose, front
// wing, exposed circular wheels) than eyeballing ASCII art.
const CAR_COLS = 32;
const CAR_GRID_ROWS = 14;

function blankGrid(cols: number, rows: number): string[][] {
	return Array.from({ length: rows }, () => Array.from({ length: cols }, () => '.'));
}

function fillRect(grid: string[][], x0: number, y0: number, x1: number, y1: number, ch: string) {
	for (let y = y0; y <= y1; y++) {
		for (let x = x0; x <= x1; x++) {
			if (grid[y]?.[x] !== undefined) grid[y][x] = ch;
		}
	}
}

function fillCircle(grid: string[][], cx: number, cy: number, r: number, ch: string) {
	for (let y = cy - r; y <= cy + r; y++) {
		for (let x = cx - r; x <= cx + r; x++) {
			if (grid[y]?.[x] === undefined) continue;
			if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + r * 0.6) grid[y][x] = ch;
		}
	}
}

function buildF1CarRows(): string[] {
	const grid = blankGrid(CAR_COLS, CAR_GRID_ROWS);

	fillRect(grid, 5, 6, 26, 8, 'R'); // long, low main body/floor
	fillRect(grid, 27, 7, 29, 7, 'R'); // nose tapering to a point
	fillRect(grid, 13, 4, 19, 6, 'R'); // cockpit hump
	fillRect(grid, 15, 3, 17, 4, 'R');
	fillRect(grid, 2, 1, 8, 2, 'N'); // rear wing (elevated)
	fillRect(grid, 4, 2, 5, 6, 'R'); // strut, body-colored so it reads as one connected piece
	fillRect(grid, 25, 8, 31, 9, 'N'); // front wing, low and ahead of the nose
	fillCircle(grid, 8, 10, 3, 'W'); // rear wheel, exposed (open-wheel look)
	fillCircle(grid, 24, 10, 3, 'W'); // front wheel

	return grid.map((row) => row.join(''));
}

export const CAR_ROWS = buildF1CarRows();

// Same silhouette as CAR_ROWS, but split into the 3 parts a Garage Build
// draft actually assembles (cockpit → driver, rear floor + rear wing →
// engine, forward tub/nose + front wing → chassis) instead of one uniform
// body color. The draft screen recolors each region from grey ("not
// installed yet") to its part's color the moment that pick is revealed, so
// the car visibly gets built piece by piece.
function buildGarageCarRows(): string[] {
	const grid = blankGrid(CAR_COLS, CAR_GRID_ROWS);

	fillRect(grid, 5, 6, 12, 8, 'E'); // rear floor — engine bay, ahead of the rear wheel
	fillRect(grid, 13, 6, 26, 8, 'H'); // forward floor/tub through to the nose taper
	fillRect(grid, 27, 7, 29, 7, 'H'); // nose tapering to a point
	fillRect(grid, 13, 4, 19, 6, 'C'); // cockpit hump — driver's seat
	fillRect(grid, 15, 3, 17, 4, 'C');
	fillRect(grid, 2, 1, 8, 2, 'E'); // rear wing — mounted off the engine/gearbox
	fillRect(grid, 4, 2, 5, 6, 'E'); // strut
	fillRect(grid, 25, 8, 31, 9, 'H'); // front wing — chassis aero
	fillCircle(grid, 8, 10, 3, 'W'); // rear wheel, exposed (open-wheel look)
	fillCircle(grid, 24, 10, 3, 'W'); // front wheel

	return grid.map((row) => row.join(''));
}

export const GARAGE_CAR_ROWS = buildGarageCarRows();

// A steering wheel (ring + cross spokes + center hub) — the Sticker Album's
// driver-sticker icon. Deliberately not the helmet (HELMET_ROWS is already
// spoken for elsewhere: the "every era" pitch point and the Skill Duel
// mode-select badge), so a collected driver sticker reads as its own thing.
function buildWheelRows(): string[] {
	const size = 15;
	const center = 7;
	const grid = blankGrid(size, size);
	fillCircle(grid, center, center, 7, 'W'); // rim
	fillCircle(grid, center, center, 5, '.'); // hollow the rim into a ring
	fillRect(grid, 6, 1, 8, 13, 'W'); // vertical spoke, rim to rim
	fillRect(grid, 1, 6, 13, 8, 'W'); // horizontal spoke, rim to rim
	fillCircle(grid, center, center, 2, 'H'); // center hub badge, on top
	return grid.map((row) => row.join(''));
}

export const WHEEL_ROWS = buildWheelRows();
export const WHEEL_PALETTE: Record<string, string> = {
	W: '#1c1c24',
	H: '#e10600'
};

// A blocky "?" glyph — the Sticker Album's not-yet-discovered teaser cards.
// Muted on purpose (unlike every other icon here, which is brand-colored):
// this represents the unknown, not something collected.
const QUESTION_ROWS = [
	'.QQQQQ.',
	'Q.....Q',
	'......Q',
	'.....Q.',
	'....Q..',
	'...Q...',
	'...Q...',
	'.......',
	'...Q...'
];

export const QUESTION_MARK_ROWS = QUESTION_ROWS;
export const QUESTION_MARK_PALETTE: Record<string, string> = {
	Q: '#5a5a66'
};

// Locked (not-yet-drafted) regions share one dim "unpainted panel" grey;
// each part switches to this color the instant its pick is revealed.
export const GARAGE_LOCKED_COLOR = '#2a2a35';
export const GARAGE_PART_COLORS = {
	driver: '#f5c518',
	engine: '#e10600',
	chassis: '#d4d8dd'
} as const;
export const GARAGE_WHEEL_COLOR = '#0a0a0d';

// Generic "i" info-tooltip glyph — a filled disc with the dot+stem punched
// out in the page background color. Deliberately neutral/muted (text-dim
// disc, bg-colored glyph) so it never competes with real content; used
// wherever Tooltip.svelte needs a trigger icon, not just Match History.
function buildInfoIconRows(): string[] {
	const grid = blankGrid(11, 11);
	fillCircle(grid, 5, 5, 5, 'O');
	fillRect(grid, 4, 2, 6, 3, 'I'); // dot
	fillRect(grid, 4, 5, 6, 8, 'I'); // stem
	return grid.map((row) => row.join(''));
}

export const INFO_ICON_ROWS = buildInfoIconRows();
export const INFO_ICON_PALETTE: Record<string, string> = {
	O: '#9a9aa8',
	I: '#0b0b10'
};

export const CAR_PALETTE: Record<string, string> = {
	R: '#e10600',
	N: '#111116',
	W: '#0a0a0d'
};

function checkerRows(cols: number, rowCount: number, block = 2): string[] {
	const rows: string[] = [];
	for (let y = 0; y < rowCount; y++) {
		let row = '';
		for (let x = 0; x < cols; x++) {
			const on = (Math.floor(x / block) + Math.floor(y / block)) % 2 === 0;
			row += on ? 'B' : 'W';
		}
		rows.push(row);
	}
	return rows;
}

export const FLAG_ROWS = checkerRows(12, 12);

export const FLAG_PALETTE: Record<string, string> = {
	B: '#111116',
	W: '#f2f2f5'
};

// Face-down card back for the draft mystery-reveal squares — a diamond
// lattice rather than the flag's checkerboard so the two aren't confusable.
function cardBackRows(cols: number, rowCount: number): string[] {
	const rows: string[] = [];
	for (let y = 0; y < rowCount; y++) {
		let row = '';
		for (let x = 0; x < cols; x++) {
			const border = x === 0 || y === 0 || x === cols - 1 || y === rowCount - 1;
			const diamond = (x + y) % 4 === 0 || (x - y + cols) % 4 === 0;
			row += border ? 'F' : diamond ? 'D' : 'B';
		}
		rows.push(row);
	}
	return rows;
}

export const CARD_BACK_ROWS = cardBackRows(12, 16);

export const CARD_BACK_PALETTE: Record<string, string> = {
	F: '#f2f2f5',
	B: '#7a0a08',
	D: '#e10600'
};

// A single starting-light bulb — rendered 5x in a row by LightsOut.svelte,
// swapping between the lit/unlit palette per bulb rather than baking state
// into the art itself.
export const LIGHT_ROWS = [
	'..HHHH..',
	'.HHHHHH.',
	'HHHHHHHH',
	'HHHHHHHH',
	'HHHHHHHH',
	'HHHHHHHH',
	'.HHHHHH.',
	'..HHHH..'
];

export const LIGHT_LIT_PALETTE: Record<string, string> = { H: '#ff1e1e' };
export const LIGHT_UNLIT_PALETTE: Record<string, string> = { H: '#2a1418' };
