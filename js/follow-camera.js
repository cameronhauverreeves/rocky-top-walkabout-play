// Camera collision uses the visible faces of static architecture, including the
// undersides of decks and both walls of passages. Keep a small window of faces
// around the walker. Tree trunks and crowns can occlude the camera; fine
// detail such as window frames and seat occupants does not move the boom.
function cameraSurfaces(T, scene) {
  const meshes = [], plantTiles = [], blockFaces = 64;
  const walkableFinishes = new Set(['USGS terrain','Campus concrete','Campus asphalt',
    'Campus aggregate','Campus pavers','Campus tactile','Campus road','Campus lawn',
    'Campus event-turf','Campus mulch','Campus structure','Neyland · structure','Shields–Watkins Field',
    'HPER walkway','HPER gym floor']);
  const area = new T.Box3(), localArea = new T.Box3(), bounds = new T.Box3();
  const transform = new T.Matrix4();
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  const center = new T.Vector3(Infinity, Infinity, Infinity);
  let faces = [], floors = [];
  function registerSurface(mesh, matrix, walkable) {
    const geometry = mesh.geometry, positions = geometry.getAttribute('position');
    if (!positions) return;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    meshes.push({ positions, indices: geometry.index?.array, matrix: matrix.clone(), walkable,
      inverse: matrix.clone().invert(), sphere: geometry.boundingSphere.clone().applyMatrix4(matrix), blocks: null });
  }
  scene.updateMatrixWorld(true);
  scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    const name = mesh.name;
    const {cameraObstacle, cameraFloor} = mesh.userData;
    if (mesh.isInstancedMesh) {
      if (cameraObstacle || cameraFloor) {
        for(let i=0;i<mesh.count;i++) {
          mesh.getMatrixAt(i,transform);
          registerSurface(mesh,transform.premultiply(mesh.matrixWorld),cameraFloor);
        }
        return;
      }
      const trunks = !name && mesh.parent === scene && mesh.geometry.type === 'CylinderGeometry';
      if ((trunks || name === 'Campus foliage') && mesh.boundingSphere) {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        plantTiles.push({ mesh, sphere: mesh.boundingSphere.clone().applyMatrix4(mesh.matrixWorld), trunks });
      }
      return;
    }
    const onCampus = name === 'USGS terrain' || name.startsWith('Campus ') &&
      !/window-reveals|foliage|mark$|trim$|litter|blades/i.test(name);
    if (!onCampus && !cameraObstacle && !cameraFloor && !/^(Ayres Hall |Neyland · |Neyland grandstands|Shields–Watkins Field|HPER (masonry|roof|structure|walkway|gym floor)$)/.test(name)
        && mesh.parent?.name !== 'Henley Street Bridge') return;
    registerSurface(mesh,mesh.matrixWorld,cameraFloor || walkableFinishes.has(name) || mesh.parent?.name === 'Henley Street Bridge');
  });

  function indexBlocks(mesh) {
    const p = mesh.positions, ids = mesh.indices, count = ids?.length ?? p.count;
    const blocks = new Float32Array(Math.ceil(count / (blockFaces * 3)) * 6);
    for (let start = 0, off = 0; start < count; start += blockFaces * 3, off += 6) {
      bounds.makeEmpty();
      const end = Math.min(count, start + blockFaces * 3);
      for (let i = start; i < end; ++i) bounds.expandByPoint(a.fromBufferAttribute(p, ids ? ids[i] : i));
      bounds.min.toArray(blocks, off);
      bounds.max.toArray(blocks, off + 3);
    }
    mesh.blocks = blocks;
  }

  function refresh(pivot) {
    // A full-length bike boom still fits inside this window at its next refresh.
    if (center.distanceToSquared(pivot) < 4 * 4) return;
    center.copy(pivot);
    area.min.copy(pivot).addScalar(-11);
    area.max.copy(pivot).addScalar(11);
    faces = []; floors = [];
    for (const { mesh, sphere, trunks } of plantTiles) {
      if (!area.intersectsSphere(sphere)) continue;
      const { geometry } = mesh, p = geometry.attributes.position, ids = geometry.index?.array;
      const count = ids?.length ?? p.count;
      for (let j = 0; j < mesh.count; j++) {
        mesh.getMatrixAt(j, transform);
        // The pole batch also holds handrail pickets and small branches.
        // Keep substantial trunks and avoid snapping the view to thin sticks.
        if (trunks && transform.elements[0] ** 2 + transform.elements[1] ** 2 +
            transform.elements[2] ** 2 < 0.11 ** 2) continue;
        transform.premultiply(mesh.matrixWorld);
        bounds.copy(geometry.boundingBox).applyMatrix4(transform);
        if (!area.intersectsBox(bounds)) continue;
        for (let i = 0; i < count; i += 3) {
          a.fromBufferAttribute(p, ids ? ids[i] : i).applyMatrix4(transform);
          b.fromBufferAttribute(p, ids ? ids[i + 1] : i + 1).applyMatrix4(transform);
          c.fromBufferAttribute(p, ids ? ids[i + 2] : i + 2).applyMatrix4(transform);
          faces.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
        }
      }
    }
    for (const mesh of meshes) {
      if (!area.intersectsSphere(mesh.sphere)) continue;
      localArea.copy(area).applyMatrix4(mesh.inverse);
      if (!mesh.blocks) indexBlocks(mesh);
      const { blocks, indices: ids, positions: p } = mesh;
      const count = ids?.length ?? p.count;
      for (let off = 0; off < blocks.length; off += 6) {
        bounds.min.fromArray(blocks, off);
        bounds.max.fromArray(blocks, off + 3);
        if (!localArea.intersectsBox(bounds)) continue;
        const start = off / 6 * blockFaces * 3, end = Math.min(count, start + blockFaces * 3);
        for (let i = start; i < end; i += 3) {
          a.fromBufferAttribute(p, ids ? ids[i] : i);
          b.fromBufferAttribute(p, ids ? ids[i + 1] : i + 1);
          c.fromBufferAttribute(p, ids ? ids[i + 2] : i + 2);
          bounds.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c);
          if (!localArea.intersectsBox(bounds)) continue;
          a.applyMatrix4(mesh.matrix); b.applyMatrix4(mesh.matrix); c.applyMatrix4(mesh.matrix);
          faces.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
          if (mesh.walkable && Math.max(a.y,b.y,c.y) >= pivot.y-8 && Math.min(a.y,b.y,c.y) <= pivot.y+6) {
            const ux = b.x-a.x, uz = b.z-a.z, vx = c.x-a.x, vz = c.z-a.z;
            const areaXZ = ux*vz-uz*vx;
            // Ignore upright fascias and skinny raised edging or rail caps.
            if (Math.abs(areaXZ) > 0.035) floors.push({ ax:a.x, ay:a.y, az:a.z, ux, uz, vx, vz,
              uy:b.y-a.y, vy:c.y-a.y, inv:1/areaXZ, minX:Math.min(a.x,b.x,c.x), maxX:Math.max(a.x,b.x,c.x),
              minZ:Math.min(a.z,b.z,c.z), maxZ:Math.max(a.z,b.z,c.z) });
          }
        }
      }
    }
  }

  const rays = Array.from({ length: 5 }, () => new T.Ray());
  const hit = new T.Vector3(), end = new T.Vector3(), low = new T.Vector3(), high = new T.Vector3();
  const side = new T.Vector3(), up = new T.Vector3();
  function reach(pivot, direction, length, radius) {
    refresh(pivot);
    side.set(direction.z, 0, -direction.x).normalize();
    up.crossVectors(direction, side).normalize();
    // Five probes cover the lens as well as its center while rounding corners.
    for (let i = 0; i < rays.length; i++) {
      const ray = rays[i];
      ray.direction.copy(direction); ray.origin.copy(pivot);
      if (i) {
        ray.origin.addScaledVector(side, i % 2 ? radius : -radius);
        ray.origin.addScaledVector(up, i <= 2 ? radius : -radius);
      }
    }
    end.copy(pivot).addScaledVector(direction, length);
    low.copy(pivot).min(end).addScalar(-2 * radius); high.copy(pivot).max(end).addScalar(2 * radius);
    let nearest = length;
    for (let i = 0; i < faces.length; i += 9) {
      a.fromArray(faces, i); b.fromArray(faces, i + 3); c.fromArray(faces, i + 6);
      if (Math.max(a.x,b.x,c.x) < low.x || Math.min(a.x,b.x,c.x) > high.x ||
          Math.max(a.y,b.y,c.y) < low.y || Math.min(a.y,b.y,c.y) > high.y ||
          Math.max(a.z,b.z,c.z) < low.z || Math.min(a.z,b.z,c.z) > high.z) continue;
      for (const ray of rays) {
        if (!ray.intersectTriangle(a, b, c, false, hit)) continue;
        const distance = hit.distanceTo(ray.origin) - 0.21;
        if (distance < nearest) nearest = distance;
      }
    }
    return Math.max(0.07, nearest);
  }
  const supportCenter = new T.Vector3();
  function groundContactY(x,z,expectedFloor) {
    refresh(supportCenter.set(x,expectedFloor+1.4,z));
    let best = -Infinity;
    for (const face of floors) {
      if (x < face.minX || x > face.maxX || z < face.minZ || z > face.maxZ) continue;
      const dx=x-face.ax, dz=z-face.az;
      const u=(dx*face.vz-dz*face.vx)*face.inv, v=(dz*face.ux-dx*face.uz)*face.inv;
      if (u < -1e-6 || v < -1e-6 || u+v > 1.000001) continue;
      const y=face.ay+u*face.uy+v*face.vy;
      // Select the visible paving at this navigation level. A separate bridge
      // above the path, and ground below an elevated deck, belong to other levels.
      if (y <= expectedFloor+0.40 && y >= expectedFloor-0.40) best = Math.max(best,y);
    }
    return Number.isFinite(best) ? best : expectedFloor;
  }
  return { reach, groundContactY };
}

export function createFollowCamera(T, scene, camera) {
  const { reach, groundContactY } = cameraSurfaces(T, scene);
  const pivot = new T.Vector3(), direction = new T.Vector3();
  const oldPivot = new T.Vector3(), oldDirection = new T.Vector3();
  let arm = NaN, available = NaN, oldLength = NaN, oldAspect = NaN, oldFov = NaN, lift = 0, pursuit = 0, downhill = 0;
  function reset() { arm = available = NaN; lift = pursuit = downhill = 0; }
  // How far the boom must swing up so the camera clears rising ground behind
  // Davy (a hill or a flight of steps he is descending) instead of being
  // shoved into his back by the terrain.
  function liftOverGround(ground, elevation, length, floorY, yaw) {
    let needed = 0;
    for (const fraction of [.5, .75, 1]) {
      const reachOut = length*fraction;
      for (let k = 0; k < 8; k++) {
        const e = elevation + needed, out = reachOut*Math.cos(e);
        const gx = pivot.x + Math.sin(yaw)*out, gz = pivot.z + Math.cos(yaw)*out;
        const g = ground(gx, gz, floorY);
        if (!Number.isFinite(g) || pivot.y + reachOut*Math.sin(e) >= g + .35 + .75*fraction) break;
        needed += .07;
        if (elevation + needed > .95) return .95 - elevation;
      }
    }
    return needed;
  }
  function update({ x, z, floorY, yaw, pitch, riding = false, flying = false, bank = 0, dt = 1 / 60, speed = 0, ground, chasing = false, takeover = 0, descent = 0 }) {
    const t = Math.max(0, Math.min(dt, 0.1)), clamp = T.MathUtils.clamp;
    // Ease up and over one shoulder to see the rider directly ahead.
    // Moving the boom, never the steering yaw, keeps the road centred.
    pursuit += (Number(chasing)-pursuit)*-Math.expm1(-t*(chasing?3.2:1.8));
    const shoulder = riding ? pursuit : 0;
    // Frame both riders during the grab without affecting steering. The
    // longer arm goes through the same wall and ground checks as usual.
    const reveal=Math.abs(takeover);
    const narrow=clamp((1-camera.aspect)*2,0,1)*reveal;
    const boomYaw = yaw-.145*shoulder+.135*takeover;
    downhill += (descent-downhill)*-Math.expm1(-t*10);
    pitch -= .255*shoulder+.22*reveal+.32*downhill;
    // The boom orbits Davy while the lens follows the player's aim. Capping
    // the boom keeps the camera above the pavement even when looking skyward.
    let elevation = flying ? clamp(.10-pitch,-.70,1.35) : clamp(.22-pitch,-.17,1.23);
    pivot.set(x, floorY + (flying ? 1.03 : riding ? 1.31 : 1.42), z);
    const length = flying ? 3.6 + Math.min(1.65,speed*.032) :
      riding ? 4.35 + Math.min(0.65, Math.abs(speed) * 0.045) + 1.7*reveal + 1.5*narrow : 3.95;
    const snapped = !Number.isFinite(arm) || oldPivot.distanceToSquared(pivot) > 9;
    if (!flying && ground) {
      // Rise quickly to clear a slope; settle back down gently once past it.
      const wanted = liftOverGround(ground, elevation, length, floorY, boomYaw);
      lift = snapped || wanted > lift ? (snapped ? wanted : lift + (wanted-lift)*-Math.expm1(-t*14))
        : lift + (wanted-lift)*-Math.expm1(-t*2.2);
      elevation += lift;
    } else lift = 0;
    const horizontal = Math.cos(elevation);
    direction.set(Math.sin(boomYaw) * horizontal, Math.sin(elevation), Math.cos(boomYaw) * horizontal);
    if (snapped || oldPivot.distanceToSquared(pivot) > 0.000001 ||
        oldDirection.distanceToSquared(direction) > 0.000001 || Math.abs(length - oldLength) > 0.02 ||
        oldAspect !== camera.aspect || oldFov !== camera.fov) {
      const nearExtent = camera.near * Math.tan(T.MathUtils.degToRad(camera.fov / 2));
      const pad = clamp(nearExtent * Math.max(1,camera.aspect), 0.15, 0.32);
      available = reach(pivot, direction, length, pad);
      oldPivot.copy(pivot); oldDirection.copy(direction);
      oldLength = length; oldAspect = camera.aspect; oldFov = camera.fov;
    }
    // Retract immediately before walls. Ease out as a wall falls behind.
    if (snapped || available < arm) arm = available;
    else arm += (available - arm) * -Math.expm1(-t * 7);
    camera.position.copy(pivot).addScaledVector(direction, arm);
    // Compress only the boom at a wall or ceiling. Aiming stays at the
    // requested angle even when the camera is pressed close to Davy.
    // The small downward offset on foot keeps the path in view at rest.
    const aim = flying ? pitch : pitch-.115-.18*narrow;
    camera.rotation.set(aim,yaw,flying ? bank*.09 : 0,'YXZ');
    return arm;
  }
  return { update, reset, groundContactY };
}
