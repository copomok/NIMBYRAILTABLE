// Read-only incident planning primitives. A map route is evidence of a railway
// corridor, not proof of the precise in-game track or a usable turnback.
export const INCIDENT_LIMITS = Object.freeze({
  annualRate: 1, minimumDaysBetweenIncidents: 180,
  minimumRecoveryMinutes: 240, maximumRecoveryMinutes: 1440,
  minimumTurnMinutes: 5, maximumConcurrentIncidents: 1,
});

export const stationId = stop => String(typeof stop === 'string' ? stop : stop?.geoKey || stop?.n || stop?.s || '').trim();
export const edgeId = (a, b) => [String(a), String(b)].sort().join('\u0000');
const minutes = value => {
  if (!/^\d{1,2}:\d{2}$/.test(String(value || ''))) return null;
  const [h, m] = value.split(':').map(Number);
  return h < 24 && m < 60 ? h * 60 + m : null;
};

export function buildCorridorIndex(mapLines) {
  const byLine = new Map();
  for (const line of Object.values(mapLines)) {
    if (line.mapOnly || line.combinedOnly || line.northOnly) continue;
    const routes = byLine.get(line.name) || [];
    for (const route of line.routes || []) {
      const ids = (route.stations || []).map(stationId);
      if (ids.length > 1) routes.push(ids);
    }
    byLine.set(line.name, routes);
  }
  return byLine;
}

export function blockedLineNames(blockedEdges, byLine) {
  const names = new Set();
  for (const [name, routes] of byLine) for (const route of routes)
    if (route.slice(1).some((id, i) => blockedEdges.has(edgeId(route[i], id)))) names.add(name);
  return names;
}

// Return every possible contiguous route segment. Ambiguity is surfaced rather
// than silently selecting a geometric shortcut across a junction.
export function resolveLeg(a, b, lineNames, byLine) {
  const from = stationId(a), to = stationId(b);
  if (!from || !to || from === to) return { state: 'unknown', reason: 'invalid_stations' };
  const choices = new Map();
  for (const name of lineNames) for (const route of byLine.get(name) || []) {
    const starts = route.flatMap((id, i) => id === from ? [i] : []);
    const ends = route.flatMap((id, i) => id === to ? [i] : []);
    for (const i of starts) for (const j of ends) {
      if (i === j) continue;
      const path = i < j ? route.slice(i, j + 1) : route.slice(j, i + 1).reverse();
      const edges = path.slice(1).map((id, k) => edgeId(path[k], id));
      choices.set(edges.join('|'), { path, edges, line: name });
    }
  }
  if (!choices.size) return { state: 'unknown', reason: 'no_matching_corridor' };
  if (choices.size > 1) return { state: 'ambiguous', alternatives: [...choices.values()] };
  return { state: 'resolved', ...choices.values().next().value };
}

export function classifyTrain(train, blockedEdges, byLine, relevantLines = blockedLineNames(blockedEdges, byLine)) {
  const lineNames = String(train.line || '').split(/[·,]/).map(s => s.trim()).filter(Boolean);
  const legs = [];
  let firstBlocked = -1, uncertain = false;
  for (let i = 0; i + 1 < (train.stops || []).length; i++) {
    const leg = resolveLeg(train.stops[i], train.stops[i + 1], lineNames, byLine);
    legs.push(leg);
    if (leg.state !== 'resolved') {
      uncertain = true;
      if (leg.state === 'ambiguous' && leg.alternatives.some(option => option.edges.some(edge => blockedEdges.has(edge)))) firstBlocked = firstBlocked < 0 ? i : firstBlocked;
    } else if (leg.edges.some(edge => blockedEdges.has(edge))) firstBlocked = firstBlocked < 0 ? i : firstBlocked;
  }
  // Unresolved timetable legs on a wholly different mapped line cannot reach
  // this closure. Shared-track labels are included in relevantLines above.
  if (!lineNames.some(name => relevantLines.has(name))) uncertain = false;
  return {
    no: String(train.no), grade: train.grade, from: train.stops?.[0]?.s,
    to: train.stops?.at(-1)?.s, firstBlockedLeg: firstBlocked,
    status: firstBlocked >= 0 ? 'affected' : uncertain ? 'review_required' : 'unaffected',
    unresolvedLegs: legs.flatMap((leg, i) => leg.state === 'resolved' ? [] : [{ index: i, reason: leg.reason || leg.state }]),
  };
}

export function validateConsists(trains, sets, overrides = new Map()) {
  const byNo = new Map(trains.map(train => [String(train.no), train]));
  const seen = new Set(), defects = [];
  for (const set of sets) {
    const seq = set.seq.map(String);
    if (seq.length % 2) defects.push({ consist: set.id, code: 'odd_passenger_trips' });
    const effective = seq.map(no => {
      if (seen.has(no)) defects.push({ consist: set.id, no, code: 'duplicate_train' });
      seen.add(no);
      return overrides.get(no) || byNo.get(no);
    });
    if (effective.some(train => !train)) { defects.push({ consist: set.id, code: 'missing_train' }); continue; }
    if (stationId(effective[0].stops[0]) !== stationId(effective.at(-1).stops.at(-1)))
      defects.push({ consist: set.id, code: 'not_returned_to_origin' });
    for (let i = 1; i < effective.length; i++) {
      const prev = effective[i - 1], next = effective[i];
      if (stationId(prev.stops.at(-1)) !== stationId(next.stops[0]))
        defects.push({ consist: set.id, no: String(next.no), code: 'vehicle_teleport' });
      const end = minutes(prev.stops.at(-1).arr), start = minutes(next.stops[0].dep);
      if (end === null || start === null) defects.push({ consist: set.id, no: String(next.no), code: 'missing_turn_time' });
      else if ((start - end + 1440) % 1440 < INCIDENT_LIMITS.minimumTurnMinutes)
        defects.push({ consist: set.id, no: String(next.no), code: 'short_turn' });
    }
  }
  return { valid: defects.length === 0, defects, coveredTrains: seen.size };
}

// Determine whether the planned traversal of the first closed edge intersects
// the closure window. This is a timetable check, not a live-position estimate.
export function classifyIncidentWindow(train, decision, incident) {
  if (decision.status !== 'affected') return decision.status;
  const index = decision.firstBlockedLeg;
  const start = minutes(train.stops[index]?.dep || train.stops[index]?.arr);
  const end = minutes(train.stops[index + 1]?.arr || train.stops[index + 1]?.dep);
  const closedAt = minutes(incident.occurredAt?.match(/T(\d{1,2}:\d{2})/)?.[1]);
  const reopenAt = minutes(incident.reopenAt?.match(/T(\d{1,2}:\d{2})/)?.[1]);
  if ([start, end, closedAt, reopenAt].some(value => value === null)) return 'review_required';
  const legEnd = end < start ? end + 1440 : end;
  const open = reopenAt < closedAt ? reopenAt + 1440 : reopenAt;
  if (legEnd <= closedAt) return 'already_clear';
  if (start >= open) return 'after_reopen';
  return 'restricted';
}

export function validateIncident(incident) {
  const issues = [];
  const from = Date.parse(incident.occurredAt), to = Date.parse(incident.reopenAt);
  if (!Number.isFinite(from) || !Number.isFinite(to)) issues.push('invalid_time');
  else if (to - from < INCIDENT_LIMITS.minimumRecoveryMinutes * 60000 || to - from > INCIDENT_LIMITS.maximumRecoveryMinutes * 60000) issues.push('recovery_out_of_range');
  if (!Array.isArray(incident.blockedEdges) || !incident.blockedEdges.length) issues.push('missing_blocked_edges');
  if (!incident.id || !incident.type) issues.push('missing_identity');
  return issues;
}


// Every train receives exactly one disposition. This is deliberately a strict
// publication gate: an incomplete plan remains a draft, never a live overlay.
export function validateEmergencyPlan({ trains, incident, byLine, rotationSets, entries }) {
  const defects = validateIncident(incident).map(code => ({ code }));
  const byNo = new Map(trains.map(train => [String(train.no), train]));
  const entriesByNo = new Map();
  const allowed = new Set(['normal', 'completed', 'shortened', 'cancelled', 'held', 'retimed']);
  for (const entry of entries || []) {
    const no = String(entry.no);
    if (entriesByNo.has(no)) defects.push({ no, code: 'duplicate_disposition' });
    if (!byNo.has(no)) defects.push({ no, code: 'unknown_train' });
    if (!allowed.has(entry.disposition)) defects.push({ no, code: 'invalid_disposition' });
    entriesByNo.set(no, entry);
  }
  const blocked = new Set(incident.blockedEdges || []);
  const relevantLines = blockedLineNames(blocked, byLine);
  const effective = new Map();
  for (const train of trains) {
    const no = String(train.no), entry = entriesByNo.get(no);
    if (!entry) { defects.push({ no, code: 'missing_disposition' }); continue; }
    const original = classifyTrain(train, blocked, byLine, relevantLines);
    const window = classifyIncidentWindow(train, original, incident);
    const departure = minutes(train.stops?.[0]?.dep);
    const closure = minutes(incident.occurredAt?.match(/T(\d{1,2}:\d{2})/)?.[1]);
    if (window === 'review_required') defects.push({ no, code: 'unresolved_original_route' });
    if (window === 'already_clear' && entry.disposition !== 'completed') defects.push({ no, code: 'completed_history_changed' });
    if (window === 'restricted' && entry.disposition === 'normal') defects.push({ no, code: 'blocked_normal_service' });
    if (entry.disposition === 'cancelled' && departure !== null && closure !== null && departure < closure && window === 'restricted')
      defects.push({ no, code: 'already_running_cannot_cancel' });
    // A held train occupies its consist at an unknown mid-route position. It
    // cannot be dropped from the active chain until a verified release move is
    // supplied; this planner does not yet support such moves.
    if (entry.disposition === 'held') defects.push({ no, code: 'held_vehicle_location_unresolved' });
    if (['shortened', 'retimed'].includes(entry.disposition)) {
      if (!Array.isArray(entry.stops) || entry.stops.length < 2) { defects.push({ no, code: 'invalid_adjusted_stops' }); continue; }
      const adjusted = { ...train, stops: entry.stops };
      const result = classifyTrain(adjusted, blocked, byLine, relevantLines);
      if (result.status === 'review_required') defects.push({ no, code: 'unresolved_adjusted_route' });
      if (classifyIncidentWindow(adjusted, result, incident) === 'restricted') defects.push({ no, code: 'blocked_edge_in_adjusted_trip' });
      effective.set(no, adjusted);
    } else if (entry.disposition !== 'cancelled' && entry.disposition !== 'held') effective.set(no, train);
  }
  const covered = new Set(rotationSets.flatMap(set => set.seq.map(String)));
  for (const train of trains) {
    const no = String(train.no), original = classifyTrain(train, blocked, byLine, relevantLines);
    if (original.status === 'affected' && !covered.has(no)) defects.push({ no, code: 'missing_confirmed_consist' });
  }
  const activeSets = rotationSets.map(set => ({ ...set, seq: set.seq.map(String).filter(no => effective.has(no)) }));
  const rotation = validateConsists([...effective.values()], activeSets);
  defects.push(...rotation.defects);
  return { valid: defects.length === 0, defects, processed: entriesByNo.size, active: effective.size, rotation };
}
