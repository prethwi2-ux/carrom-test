/**
 * Vector and Physics utilities for Carrom Trajectory Simulation
 */

export class Vector {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }

    add(v) { return new Vector(this.x + v.x, this.y + v.y); }
    sub(v) { return new Vector(this.x - v.x, this.y - v.y); }
    mul(s) { return new Vector(this.x * s, this.y * s); }
    div(s) { return new Vector(this.x / s, this.y / s); }
    mag() { return Math.sqrt(this.x * this.x + this.y * this.y); }
    normalize() {
        const m = this.mag();
        return m > 0 ? this.div(m) : new Vector(0, 0);
    }
    dot(v) { return this.x * v.x + this.y * v.y; }
    dist(v) { return this.sub(v).mag(); }

    // Reflect vector off a surface normal
    reflect(normal) {
        const d = this.dot(normal);
        return this.sub(normal.mul(2 * d));
    }
}

export class PhysicsEngine {
    constructor(boardSize) {
        this.boardSize = boardSize; // { width, height }
        this.strikerRadius = 20;
        this.coinRadius = 15;
    }

    // Check intersection with board boundaries (walls)
    checkWallCollision(pos, dir) {
        let tMin = Infinity;
        let normal = null;

        // Left wall (x = 0 + radius)
        if (dir.x < 0) {
            let t = (this.strikerRadius - pos.x) / dir.x;
            if (t > 0 && t < tMin) { tMin = t; normal = new Vector(1, 0); }
        }
        // Right wall (x = width - radius)
        if (dir.x > 0) {
            let t = (this.boardSize.width - this.strikerRadius - pos.x) / dir.x;
            if (t > 0 && t < tMin) { tMin = t; normal = new Vector(-1, 0); }
        }
        // Top wall (y = 0 + radius)
        if (dir.y < 0) {
            let t = (this.strikerRadius - pos.y) / dir.y;
            if (t > 0 && t < tMin) { tMin = t; normal = new Vector(0, 1); }
        }
        // Bottom wall (y = height - radius)
        if (dir.y > 0) {
            let t = (this.boardSize.height - this.strikerRadius - pos.y) / dir.y;
            if (t > 0 && t < tMin) { tMin = t; normal = new Vector(0, -1); }
        }

        return tMin !== Infinity ? { t: tMin, normal } : null;
    }

    // Check intersection with a coin (circle)
    checkCircleCollision(pos, dir, circlePos, circleRadius) {
        const combinedRadius = this.strikerRadius + circleRadius;
        const L = circlePos.sub(pos);
        const tca = L.dot(dir);
        if (tca < 0) return null;

        const d2 = L.dot(L) - tca * tca;
        if (d2 > combinedRadius * combinedRadius) return null;

        const thc = Math.sqrt(combinedRadius * combinedRadius - d2);
        const t0 = tca - thc;
        const t1 = tca + thc;

        const t = t0 > 0 ? t0 : t1;
        if (t <= 0) return null;

        const hitPoint = pos.add(dir.mul(t));
        const normal = hitPoint.sub(circlePos).normalize();

        return { t, normal, hitPoint };
    }

    calculateTrajectory(startPos, startDir, coins, maxBounces = 3) {
        let currentPos = startPos;
        let currentDir = startDir.normalize();
        const trajectory = [{ pos: currentPos }];
        
        for (let i = 0; i < maxBounces; i++) {
            let closestHit = null;

            // Check walls
            const wallHit = this.checkWallCollision(currentPos, currentDir);
            if (wallHit) {
                closestHit = { ...wallHit, type: 'wall' };
            }

            // Check coins
            for (const coin of coins) {
                const coinHit = this.checkCircleCollision(currentPos, currentDir, coin.pos, this.coinRadius);
                if (coinHit && (closestHit === null || coinHit.t < closestHit.t)) {
                    closestHit = { ...coinHit, type: 'coin', coin };
                }
            }

            if (!closestHit) break;

            // Move to hit point
            const hitPoint = currentPos.add(currentDir.mul(closestHit.t));
            trajectory.push({ pos: hitPoint, type: closestHit.type });

            // Calculate reflection
            currentPos = hitPoint;
            currentDir = currentDir.reflect(closestHit.normal).normalize();

            // If it hits a coin, we usually show the target's path too (multiple lines)
            if (closestHit.type === 'coin') {
                // The coin's path would be along the normal of collision
                const coinTrajectory = [
                    { pos: closestHit.coin.pos },
                    { pos: closestHit.coin.pos.add(closestHit.normal.mul(200)) } // Extended path
                ];
                return { main: trajectory, coin: coinTrajectory };
            }
        }

        trajectory.push({ pos: currentPos.add(currentDir.mul(1000)) }); // Final direction line
        return { main: trajectory };
    }
}
