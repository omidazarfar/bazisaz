// Version2 pointer envelope. Version1 key/tap records remain accepted unchanged.
export const POINTER_TYPES = [
  "pointerDown",
  "pointerMove",
  "pointerUp",
  "pointerCancel",
];
export const INPUT_TYPES = [
  "keyDown",
  "keyUp",
  "hold",
  "tap",
  ...POINTER_TYPES,
  "drag",
  "swipe",
];
export function pointerInputs(e, size, maxFrame) {
  const allowed = [
    "frame",
    "type",
    "version",
    "pointerId",
    "x",
    "y",
    "space",
    "frames",
    "toX",
    "toY",
    "points",
    "release",
  ];
  const extra = Object.keys(e).filter((k) => !allowed.includes(k));
  if (extra.length)
    throw new Error(`input: unknown fields ${extra.join(", ")}.`);
  if (e.version !== undefined && e.version !== 2)
    throw new Error(
      "Pointer input.version must be2. Legacy key/tap envelopes omit version.",
    );
  const pointerId = e.pointerId ?? 1;
  if (!Number.isInteger(pointerId) || pointerId < 0 || pointerId > 2147483647)
    throw new Error(
      "input.pointerId must be an integer0–2147483647; at most10 concurrent pointers.",
    );
  const space = e.space ?? "view";
  if (!["view", "world", "css"].includes(space))
    throw new Error("input.space must be view, world or css.");
  const position = (x, y) => {
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      Math.abs(x) > 1e6 ||
      Math.abs(y) > 1e6
    )
      throw new Error("Pointer coordinates must be finite within ±1000000.");
    return { x, y };
  };
  const at = position(e.x, e.y),
    event = (frame, type, p) => ({
      version: 2,
      frame,
      type,
      pointerId,
      space,
      ...p,
    });
  if (POINTER_TYPES.includes(e.type)) {
    if (["frames", "toX", "toY", "points", "release"].some((k) => k in e))
      throw new Error(
        "Pointer lifecycle events take pointerId,x,y,space; use hold/drag/swipe for duration/path.",
      );
    return [event(e.frame, e.type, at)];
  }
  if (
    !Number.isInteger(e.frames) ||
    e.frames < 1 ||
    e.frame + e.frames > maxFrame
  )
    throw new Error(
      "Gesture frames must be a positive integer within the remaining session frame budget.",
    );
  if (e.release !== undefined && !["up", "cancel", "held"].includes(e.release))
    throw new Error("Gesture release must be up, cancel or held.");
  const out = [event(e.frame, "pointerDown", at)];
  if (e.type === "drag" || e.type === "swipe") {
    if (
      e.points !== undefined &&
      (!Array.isArray(e.points) || e.points.length < 1 || e.points.length > 128)
    )
      throw new Error(
        "Gesture points must contain1–128 points {at,x,y}, at measured in frames.",
      );
    if (e.points !== undefined && ("toX" in e || "toY" in e))
      throw new Error("Use points or toX/toY, not both.");
    const path = [
      { at: 0, ...at },
      ...(e.points ?? [{ at: e.frames, ...position(e.toX, e.toY) }]),
    ];
    for (let i = 1; i < path.length; i++) {
      const p = path[i];
      if (
        Object.keys(p).some((k) => !["at", "x", "y"].includes(k)) ||
        !Number.isInteger(p.at) ||
        p.at <= path[i - 1].at ||
        p.at > e.frames
      )
        throw new Error(
          "Path at must be strictly increasing integer frames1–duration.",
        );
      position(p.x, p.y);
    }
    if (path.at(-1).at !== e.frames)
      throw new Error("Last path point.at must equal gesture frames.");
    if (e.frames > 4094)
      throw new Error(
        "Gesture interpolation exceeds4096 input events. Shorten it.",
      );
    let segment = 1;
    for (let f = 1; f <= e.frames; f++) {
      while (f > path[segment].at) segment++;
      const a = path[segment - 1],
        b = path[segment],
        t = (f - a.at) / (b.at - a.at);
      out.push(
        event(e.frame + f, "pointerMove", {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
        }),
      );
    }
  } else if (
    e.type !== "hold" ||
    e.points !== undefined ||
    "toX" in e ||
    "toY" in e
  )
    throw new Error(
      "Pointer hold takes x,y,frames; drag/swipe take an endpoint or path.",
    );
  if (e.release !== "held")
    out.push(
      event(
        e.frame + e.frames,
        e.release === "cancel" ? "pointerCancel" : "pointerUp",
        { x: out.at(-1).x, y: out.at(-1).y },
      ),
    );
  // Do not let a copied endpoint overwrite the scheduled event type/frame.
  const last = out.at(-1);
  if (e.release !== "held") {
    last.frame = e.frame + e.frames;
    last.type = e.release === "cancel" ? "pointerCancel" : "pointerUp";
  }
  return out;
}
export function validatePointerSchedule(events, active) {
  const held = new Set(active);
  for (const e of events) {
    if (e.type === "tap") {
      if (held.has(1))
        throw new Error(
          "Legacy tap uses pointer1; release it or use another pointerId.",
        );
      continue;
    }
    if (!POINTER_TYPES.includes(e.type)) continue;
    if (e.type === "pointerDown") {
      if (held.has(e.pointerId))
        throw new Error(
          `Pointer${e.pointerId} is already down at frame${e.frame}.`,
        );
      if (held.size >= 10) throw new Error("At most10 concurrent pointers.");
      held.add(e.pointerId);
    } else {
      if (!held.has(e.pointerId))
        throw new Error(
          `Pointer${e.pointerId} needs pointerDown before ${e.type} at frame${e.frame}.`,
        );
      if (e.type === "pointerUp" || e.type === "pointerCancel")
        held.delete(e.pointerId);
    }
  }
}
