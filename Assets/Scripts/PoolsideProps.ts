/**
 * PoolsideProps — static poolside set dressing built at runtime with MeshBuilder.
 * Creates four child SceneObjects (each with its own RenderMeshVisual + vertex-coloured mesh):
 *   PoolDeck     — tiled deck (deckSize x deckSize cm) of light, slightly varied tiles over a grout slab
 *   PoolCoping   — stone coping strip along the deck's -Z edge
 *   PoolWater    — blue water strip beyond the coping (+ a deep-blue tank so the edges read solid)
 *   Lifebuoy     — red/white striped torus lying flat on the deck
 * Local frame: deck top surface is y = 0, deck centred on the origin. Position the host object.
 * Expects @input material = vertexBaseColorMaterial (SimpleVertexBaseColor package).
 */

type RGBA = [number, number, number, number];

const LAYOUT = [
    { name: "position", components: 3 },
    { name: "normal", components: 3, normalized: true },
    { name: "color", components: 4 },
];

@component
export class PoolsideProps extends BaseScriptComponent {
    @input
    material: Material;

    @ui.group_start("Deck")
    @input deckSize: number = 300;
    @input tileSize: number = 30;
    @input groutGap: number = 1;
    @ui.group_end

    @ui.group_start("Pool")
    @input copingWidth: number = 30;
    @input waterWidth: number = 120;
    @input waterDrop: number = 8;
    @ui.group_end

    @ui.group_start("Lifebuoy")
    @input lifebuoyPosition: vec3 = new vec3(-100, 0, 70);
    @input lifebuoyMajorRadius: number = 30;
    @input lifebuoyTubeRadius: number = 8;
    @ui.group_end

    onAwake() {
        this.buildDeck();
        this.buildCoping();
        this.buildWater();
        this.buildLifebuoy();
    }

    // ---------- helpers ----------

    private newBuilder(): MeshBuilder {
        const b = new MeshBuilder(LAYOUT);
        b.topology = MeshTopology.Triangles;
        b.indexType = MeshIndexType.UInt16;
        return b;
    }

    private attach(name: string, builder: MeshBuilder, localPos: vec3): SceneObject {
        const so = global.scene.createSceneObject(name);
        so.setParent(this.sceneObject);
        so.getTransform().setLocalPosition(localPos);
        const rmv = so.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
        builder.updateMesh();
        rmv.mesh = builder.getMesh();
        if (this.material) rmv.mainMaterial = this.material;
        return so;
    }

    /** Axis-aligned box, 24 verts, CCW from outside (verified addBox helper). Returns next vertex index. */
    private addBox(verts: number[], indices: number[], vi: number,
                   cx: number, cy: number, cz: number,
                   hw: number, hh: number, hd: number, color: RGBA): number {
        const x0 = cx - hw, x1 = cx + hw, y0 = cy - hh, y1 = cy + hh, z0 = cz - hd, z1 = cz + hd;
        const face = (p0: number[], p1: number[], p2: number[], p3: number[], n: number[]) => {
            verts.push(...p0, ...n, ...color, ...p1, ...n, ...color, ...p2, ...n, ...color, ...p3, ...n, ...color);
            indices.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3);
            vi += 4;
        };
        face([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]);
        face([x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [-1, 0, 0]);
        face([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0]);
        face([x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [0, -1, 0]);
        face([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
        face([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
        return vi;
    }

    /** Deterministic 0..1 hash so tile colours are stable between runs. */
    private hash(i: number, j: number): number {
        const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
        return s - Math.floor(s);
    }

    // ---------- props ----------

    private buildDeck() {
        const b = this.newBuilder();
        const verts: number[] = [];
        const indices: number[] = [];
        let vi = 0;
        const half = this.deckSize / 2;

        // Grout slab: top sits 0.5 cm under the tile tops so gaps read as grout lines.
        vi = this.addBox(verts, indices, vi, 0, -2.5, 0, half, 2, half, [0.72, 0.72, 0.70, 1]);

        const n = Math.max(1, Math.round(this.deckSize / this.tileSize));
        const pitch = this.deckSize / n;
        const th = (pitch - this.groutGap) / 2;
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                const cx = -half + pitch * (i + 0.5);
                const cz = -half + pitch * (j + 0.5);
                const v = this.hash(i, j);
                const checker = (i + j) % 2 === 0 ? 0.0 : -0.03;
                const k = 0.90 + checker + (v - 0.5) * 0.06; // light sandstone with subtle variation
                const c: RGBA = [k, k * 0.96, k * 0.88, 1];
                vi = this.addBox(verts, indices, vi, cx, -0.75, cz, th, 0.75, th, c);
            }
        }
        b.appendVerticesInterleaved(verts);
        b.appendIndices(indices);
        this.attach("PoolDeck", b, vec3.zero());
    }

    private buildCoping() {
        const b = this.newBuilder();
        const verts: number[] = [];
        const indices: number[] = [];
        const half = this.deckSize / 2;
        const cz = -half - this.copingWidth / 2;
        // Stone coping: 2.5 cm proud of the deck, deep enough to hide the drop to the water.
        const top = 2.5, bottom = -(this.waterDrop + 6);
        this.addBox(verts, indices, 0, 0, (top + bottom) / 2, cz,
                    half, (top - bottom) / 2, this.copingWidth / 2, [0.93, 0.92, 0.88, 1]);
        b.appendVerticesInterleaved(verts);
        b.appendIndices(indices);
        this.attach("PoolCoping", b, vec3.zero());
    }

    private buildWater() {
        const b = this.newBuilder();
        const verts: number[] = [];
        const indices: number[] = [];
        const half = this.deckSize / 2;
        const zNear = -half - this.copingWidth + 2; // tuck 2 cm under the coping
        const zFar = -half - this.copingWidth - this.waterWidth;
        const y = -this.waterDrop;

        // Tank below the surface so the strip's sides read as deep pool walls.
        // Kept shallow (12 cm) so nothing reads as a deep hole below floor level.
        let vi = this.addBox(verts, indices, 0, 0, y - 0.5 - 6, (zNear + zFar) / 2,
                             half, 6, (zNear - zFar) / 2, [0.04, 0.22, 0.42, 1]);

        // Subdivided surface with a gentle colour ripple. Grid indexed (i along x, j along z).
        const nx = 24, nz = 10;
        const base = vi;
        for (let i = 0; i <= nx; i++) {
            for (let j = 0; j <= nz; j++) {
                const x = -half + (this.deckSize * i) / nx;
                const z = zNear + ((zFar - zNear) * j) / nz;
                const t = j / nz; // 0 at coping, 1 far edge
                const ripple = 0.06 * Math.sin(i * 1.3 + j * 0.7) * Math.cos(j * 1.1 - i * 0.4);
                const r = 0.20 - 0.08 * t + ripple * 0.5;
                const g = 0.68 - 0.12 * t + ripple;
                const bl = 0.92 - 0.06 * t + ripple * 0.6;
                verts.push(x, y, z, 0, 1, 0, r, g, bl, 1);
            }
        }
        const idx = (i: number, j: number) => base + i * (nz + 1) + j;
        // z decreases with j, so a=(i,j) b=(i+1,j) c=(i+1,j+1) traces CCW seen from +Y:
        // (b-a)=(dx,0,0), (c-a)=(dx,0,-dz) -> cross = (0, dx*dz, 0), i.e. +Y (same for a,c,d).
        for (let i = 0; i < nx; i++) {
            for (let j = 0; j < nz; j++) {
                const a = idx(i, j), bb = idx(i + 1, j), c = idx(i + 1, j + 1), d = idx(i, j + 1);
                indices.push(a, bb, c, a, c, d);
            }
        }
        b.appendVerticesInterleaved(verts);
        b.appendIndices(indices);
        this.attach("PoolWater", b, vec3.zero());
    }

    private buildLifebuoy() {
        const b = this.newBuilder();
        const verts: number[] = [];
        const indices: number[] = [];
        const R = this.lifebuoyMajorRadius, r = this.lifebuoyTubeRadius;
        const stripes = 8, subPerStripe = 6, tubeSeg = 16;
        const red: RGBA = [0.86, 0.10, 0.10, 1];
        const white: RGBA = [0.97, 0.97, 0.95, 1];
        let vi = 0;

        // Torus around +Y axis, lying flat. p(u,v) = ((R + r cos v) cos u, r sin v, (R + r cos v) sin u).
        // dp/du x dp/dv points INWARD, so triangles are ordered v-step then u-step: [(i,j),(i,j+1),(i+1,j)].
        // Each stripe owns its vertices so the red/white boundaries stay hard.
        for (let s = 0; s < stripes; s++) {
            const col = s % 2 === 0 ? red : white;
            const ringBase = vi;
            for (let k = 0; k <= subPerStripe; k++) {
                const u = ((s + k / subPerStripe) / stripes) * Math.PI * 2;
                const cu = Math.cos(u), su = Math.sin(u);
                for (let j = 0; j <= tubeSeg; j++) {
                    const v = (j / tubeSeg) * Math.PI * 2;
                    const cv = Math.cos(v), sv = Math.sin(v);
                    const A = R + r * cv;
                    verts.push(A * cu, r * sv, A * su, cv * cu, sv, cv * su, ...col);
                    vi++;
                }
            }
            const id = (k: number, j: number) => ringBase + k * (tubeSeg + 1) + j;
            for (let k = 0; k < subPerStripe; k++) {
                for (let j = 0; j < tubeSeg; j++) {
                    indices.push(id(k, j), id(k, j + 1), id(k + 1, j));
                    indices.push(id(k, j + 1), id(k + 1, j + 1), id(k + 1, j));
                }
            }
        }
        b.appendVerticesInterleaved(verts);
        b.appendIndices(indices);
        const p = this.lifebuoyPosition;
        this.attach("Lifebuoy", b, new vec3(p.x, p.y + r, p.z));
    }
}
