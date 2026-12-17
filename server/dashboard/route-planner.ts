export type Cell = [number, number];

export type GridMap = {
    rows: number;
    cols: number;
    wear: number[][];
    noFly: boolean[][];
};

const MOVES: Cell[] = [[-1, 0], [0, 1], [1, 0], [0, -1]];
const GAMMA = 0.99;
const SLIP = 0.1;
const GOAL_REWARD = 100;
export const HOURS_PER_CELL = 0.4;
export const WEAR_PER_CELL = 0.25;

const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

export function planRoute(map: GridMap, start: Cell, goal: Cell, aircraftWear: number) {
    const valid = (r: number, c: number) => r >= 0 && c >= 0 && r < map.rows && c < map.cols && !map.noFly[r][c];
    const step = (r: number, c: number, a: number): Cell => {
        const nr = r + MOVES[a][0];
        const nc = c + MOVES[a][1];
        return valid(nr, nc) ? [nr, nc] : [r, c];
    };
    const cost = (r: number, c: number) => 1 + (map.wear[r][c] - 1) * (1 + aircraftWear / 50);

    let V = Array.from({ length: map.rows }, () => new Array<number>(map.cols).fill(0));
    const policy = Array.from({ length: map.rows }, () => new Array<number>(map.cols).fill(0));
    let iterations = 0;

    for (; iterations < 2000; iterations++) {
        const next = V.map((row) => [...row]);
        let delta = 0;
        for (let r = 0; r < map.rows; r++) {
            for (let c = 0; c < map.cols; c++) {
                if (!valid(r, c) || (r === goal[0] && c === goal[1])) continue;

                let best = -Infinity;
                for (let a = 0; a < 4; a++) {
                    let q = 0;
                    for (const [d, p] of [[a, 1 - 2 * SLIP], [(a + 1) % 4, SLIP], [(a + 3) % 4, SLIP]]) {
                        const [nr, nc] = step(r, c, d);
                        q += p * (nr === goal[0] && nc === goal[1] ? GOAL_REWARD : -cost(nr, nc) + GAMMA * V[nr][nc]);
                    }
                    if (q > best) {
                        best = q;
                        policy[r][c] = a;
                    }
                }
                next[r][c] = best;
                delta = Math.max(delta, Math.abs(best - V[r][c]));
            }
        }
        V = next;
        if (delta < 1e-4) break;
    }

    const path: Cell[] = [start];
    let cur = start;
    for (let i = 0; i < map.rows * map.cols && !same(cur, goal); i++) {
        const nxt = step(cur[0], cur[1], policy[cur[0]][cur[1]]);
        if (same(nxt, cur)) break;

        path.push(nxt);
        cur = nxt;
    }

    const flown = path.slice(1);
    return {
        path,
        reached: same(cur, goal),
        iterations,
        expectedWear: flown.reduce((s, [r, c]) => s + WEAR_PER_CELL * map.wear[r][c], 0),
        flightHours: flown.length * HOURS_PER_CELL,
    };
}
