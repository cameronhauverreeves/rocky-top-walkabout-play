// Combine the individual tubes, panels and hardware of one moving vehicle part into one mesh.
export function vehicleParts(T) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true, roughness: .57, metalness: .19
  });
  const unitBox = new T.BoxGeometry();
  const unitBall = new T.SphereGeometry(1, 12, 8);
  const tube = new T.CylinderGeometry(1, 1, 1, 10);
  const spindle = new T.CylinderGeometry(1, 1, 1, 6);
  const joint = new T.Object3D(), up = new T.Vector3(0, 1, 0);
  const point = new T.Vector3(), normal = new T.Vector3(), axis = new T.Vector3();
  const surface = new T.Matrix3(), color = new T.Color();

  // Every independently animated assembly is one indexed mesh, including its small hardware.
  function assembly(parent, name, origin = [0, 0, 0]) {
    const positions = [], normals = [], colors = [], indices = [];
    const pivot = new T.Group();
    pivot.name = name; pivot.position.fromArray(origin); parent.add(pivot);
    function append(geometry, at, size, tint, orientation) {
      joint.position.fromArray(at); joint.scale.fromArray(size);
      if (orientation) joint.quaternion.copy(orientation);
      else joint.quaternion.identity();
      joint.updateMatrix(); surface.getNormalMatrix(joint.matrix); color.set(tint);
      const p = geometry.attributes.position, n = geometry.attributes.normal;
      const offset = positions.length / 3;
      for (let i = 0; i < p.count; i++) {
        point.fromBufferAttribute(p, i).applyMatrix4(joint.matrix);
        normal.fromBufferAttribute(n, i).applyNormalMatrix(surface);
        positions.push(point.x, point.y, point.z); normals.push(normal.x, normal.y, normal.z);
        colors.push(color.r, color.g, color.b);
      }
      const ix = geometry.index;
      for (let i = 0; i < (ix?.count ?? p.count); i++) indices.push(offset + (ix ? ix.getX(i) : i));
    }
    function rod(a, b, r, tint, geometry = tube) {
      axis.set(b[0]-a[0], b[1]-a[1], b[2]-a[2]);
      const length = axis.length();
      const q = new T.Quaternion().setFromUnitVectors(up, axis.divideScalar(length));
      append(geometry, a.map((v,i) => (v+b[i])/2), [r, length, r], tint, q);
    }
    function curve(points, r, tint, segments = 12) {
      const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
      const skin = new T.TubeGeometry(path, segments, r, 6, false);
      append(skin,[0,0,0],[1,1,1],tint); skin.dispose();
    }
    function finish() {
      const g = new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.setIndex(indices); g.computeBoundingSphere();
      const mesh = new T.Mesh(g,material); mesh.castShadow = true; mesh.receiveShadow = true;
      pivot.add(mesh); return pivot;
    }
    const box = (p,size,c) => append(unitBox,p,size,c);
    const ball = (p,size,c) => append(unitBall,p,size,c);
    return {pivot,append,rod,box,ball,curve,finish};
  }

  const crossAxis = new T.Quaternion().setFromAxisAngle(up, Math.PI / 2);
  function wheelRing(part, r, thickness, x, tint, sides = 7) {
    const torus = new T.TorusGeometry(r, thickness, sides, 48);
    part.append(torus,[x,0,0],[1,1,1],tint,crossAxis);
    torus.dispose();
  }
  function dispose(){unitBox.dispose();unitBall.dispose();tube.dispose();spindle.dispose();}
  return {assembly,wheelRing,spindle,dispose};
}
