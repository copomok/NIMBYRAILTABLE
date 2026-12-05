// Read-only incident planning primitives. A map route is evidence of a railway
// corridor, not proof of the precise in-game track or a usable turnback.
export const INCIDENT_LIMITS = Object.freeze({
  annualRate: 1, minimumDaysBetweenIncidents: 180,
  minimumRecoveryMinutes: 240, maximumRecoveryMinutes: 1440,
  minimumTurnMinutes: 5, maximumConcurrentIncidents: 1,
});
export const DESIGNATED_TURNBACK_STATIONS = Object.freeze([
  '회덕', '원주', '삼척', '천안', '북청주', '오수', '단성', '계룡',
  '조치원', '충주', '제천', '태백황지', '황지', '평창',
]);

export const stationId = stop => String(typeof stop === 'string' ? stop : stop?.geoKey || stop?.n || stop?.s || stop?.name || '').trim();
export const edgeId = (a, b) => [String(a), String(b)].sort().join('\u0000');
const minutes = value => {
  if (!/^\d{1,2}:\d{2}$/.test(String(value || ''))) return null;
  const [h, m] = value.split(':').map(Number);
  return h < 48 && m < 60 ? h * 60 + m : null;
};
const serviceMinutes = value => {
  const parsed = minutes(value);
  return parsed === null ? null : parsed < 240 ? parsed + 1440 : parsed;
};
const serviceDate = instant => {
  const shifted = new Date(instant - 4 * 3600000 + 9 * 3600000);
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}`;
};
const serviceBase = incident => Date.parse(`${serviceDate(Date.parse(incident.occurredAt))}T00:00:00+09:00`);
const stopInstant = (value, incident) => {
  const offset = serviceMinutes(value);
  return offset === null ? null : serviceBase(incident) + offset * 60000;
};
const stopMoment = (stop, primary, incident) => {
  const secondary = primary === 'dep' ? 'arr' : 'dep';
  return stopInstant(minutes(stop?.[primary]) !== null ? stop[primary] : stop?.[secondary], incident);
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

// Candidate evidence is not physical turnback authorization. A timetable
// terminal proves only that a train is scheduled to start/end at the station.
export function findTurnbackCandidates({ trains, incident, byLine, designated = DESIGNATED_TURNBACK_STATIONS }) {
  const terminal = new Set(trains.flatMap(train => [stationId(train.stops?.[0]), stationId(train.stops?.at(-1))]));
  const named = new Set(designated.map(stationId));
  const blocked = new Set(incident.blockedEdges || []);
  const sides = { before: new Map(), after: new Map() };
  for (const route of byLine.get(incident.line) || []) for (let edge = 0; edge < route.length - 1; edge++) {
    if (!blocked.has(edgeId(route[edge], route[edge + 1]))) continue;
    for (const [side, indexes] of [
      ['before', Array.from({ length: edge + 1 }, (_, offset) => edge - offset)],
      ['after', Array.from({ length: route.length - edge - 1 }, (_, offset) => edge + 1 + offset)],
    ]) for (let offset = 0; offset < indexes.length; offset++) {
      const id = route[indexes[offset]];
      if (!terminal.has(id) && !named.has(id)) continue;
      const candidate = { stationId: id, side, distanceInEdges: offset,
        evidence: terminal.has(id) ? 'scheduled_terminal' : 'designated_only', physicalTurnConfirmed: false };
      const existing = sides[side].get(id);
      if (!existing || candidate.distanceInEdges < existing.distanceInEdges) sides[side].set(id, candidate);
    }
  }
  return Object.fromEntries(Object.entries(sides).map(([side, rows]) => [side,
    [...rows.values()].sort((a, b) => a.distanceInEdges - b.distanceInEdges || a.stationId.localeCompare(b.stationId, 'ko'))]));
}

// The schematic MAP_LINES graph is not physical track proof. The separately
// extracted save-file geometry supplies evidence only for explicitly exact
// station-to-station segments with source track references.
export function physicalEdgeEvidence(incident, mainlineMap) {
  return (incident.blockedEdges || []).map(blockedEdge => {
    const matches = [];
    for (const route of mainlineMap?.routes || []) {
      if (route.line !== incident.line) continue;
      for (let index = 0; index + 1 < (route.stations || []).length; index++) {
        const a = stationId(route.stations[index]), b = stationId(route.stations[index + 1]);
        if (edgeId(a, b) !== blockedEdge) continue;
        const geometry = route.segments?.[index], sourceTrackIds = route.segmentSources?.[index] || [];
        const exact = route.representativeKinds?.[index] === 'exact' && geometry?.length >= 2
          && sourceTrackIds.length > 0 && !route.unverifiedSegments?.includes(index);
        const serviceShape = route.representativeKinds?.[index] === 'route-confirmed'
          && route.routeSegments?.[index]?.length >= 2;
        const userConfirmed = (incident.confirmedDisplayEdges || []).includes(blockedEdge)
          && incident.displayConfirmation?.by === 'user'
          && incident.displayConfirmation?.at
          && route.representativeKinds?.[index] === 'representative'
          && route.displaySegments?.[index]?.length >= 2;
        matches.push({ routeId: route.id, from: a, to: b, kind: route.representativeKinds?.[index] || 'unknown',
          sourceTrackIds, geometryPoints: geometry?.length || 0,
          evidenceLevel: exact ? 'physical_topology' : userConfirmed ? 'user_confirmed_display' : serviceShape ? 'confirmed_service_shape' : 'display_only',
          verified: exact || !!userConfirmed });
      }
    }
    return { blockedEdge, sourceVersion: mainlineMap?.source?.sourceVersion || null,
      verified: matches.some(item => item.verified), matches };
  });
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

const canonicalIngameStation = name => String(name)
  .replace(/^회덕역 \/ 대전차량기지$/, '회덕')
  .replace(/^장수\(전북\)$/, '장수')
  .replace(/^송정\(부산\)$/, '송정')
  .replace(/^고성\(경남\)$/, '고성');
const ingameIndexCache = new WeakMap();
function ingamePairIndex(ingameLines) {
  if (ingameIndexCache.has(ingameLines)) return ingameIndexCache.get(ingameLines);
  const index = new Map();
  for (const line of ingameLines) {
    const names = (line.stations || []).map(stop => canonicalIngameStation(stationId(stop)));
    for (let i = 0; i + 1 < names.length; i++) {
      const key = edgeId(names[i], names[i + 1]);
      if (!index.has(key)) index.set(key, []);
      index.get(key).push({ lineId: line.id, name: line.name });
    }
  }
  ingameIndexCache.set(ingameLines, index);
  return index;
}
function ingameGradeToken(train) {
  const grade = String(train.grade || '').replace(/[-\s]/g, '').replace(/호$/, '');
  return grade.startsWith('KTX') ? 'KTX' : grade.startsWith('SRT') ? 'SRT' : grade;
}
function ingameDirectLeg(from, to, train, ingameLines) {
  if (!ingameLines.length) return null;
  const token = ingameGradeToken(train);
  const matches = (ingamePairIndex(ingameLines).get(edgeId(
    canonicalIngameStation(stationId(from)), canonicalIngameStation(stationId(to)))) || [])
    .filter(row => String(row.name).replace(/[-\s]/g, '').includes(token));
  if (!matches.length) return null;
  return { state: 'resolved', source: 'ingame_line_entity_adjacent_stations',
    path: [stationId(from), stationId(to)], edges: [edgeId(stationId(from), stationId(to))],
    line: matches[0].name, lineIds: [...new Set(matches.map(row => row.lineId))] };
}
function ingameRouteEvidence(train, blockedEdges, ingameLines = []) {
  if (!ingameLines.length || !train.stops?.length) return null;
  const token = ingameGradeToken(train);
  if (!token) return null;
  const normalize = canonicalIngameStation;
  const stations = train.stops.map(stop => normalize(stationId(stop)));
  const matches = [];
  for (const line of ingameLines) {
    if (!String(line.name).replace(/[-\s]/g, '').includes(token)) continue;
    const forward = (line.stations || []).map(stop => normalize(stationId(stop)));
    for (const route of [forward, [...forward].reverse()]) {
      const first = route.indexOf(stations[0]);
      const last = route.lastIndexOf(stations.at(-1));
      const circular = stations[0] === stations.at(-1) && first === 0 && last === 0;
      if (first < 0 || (!circular && last <= first)) continue;
      // Game line records omit the repeated closing station of circular runs.
      // Compare the ordered body; other timed timetable legs still get checked
      // individually by the corridor classifier above.
      const section = circular ? route : route.slice(first, last + 1);
      if (section.length < 5 || section.length < stations.length * 0.45) continue;
      let index = 0;
      for (const station of stations) if (station === section[index]) index++;
      if (index !== section.length) continue;
      matches.push({ lineId: line.id, name: line.name,
        crossesBlocked: section.slice(1).some((station, offset) =>
          blockedEdges.has(edgeId(section[offset], station))) });
    }
  }
  if (!matches.length) return null;
  return { source: 'ingame_line_entity_station_order', lineIds: [...new Set(matches.map(row => row.lineId))],
    safe: matches.every(row => !row.crossesBlocked), crossesBlocked: matches.some(row => row.crossesBlocked) };
}

export function classifyTrain(train, blockedEdges, byLine, relevantLines = blockedLineNames(blockedEdges, byLine), ingameLines = []) {
  // A train's public line label can omit the shared infrastructure it uses.
  // 서울–보은 trains, for example, are labelled 경부선 but traverse 보은선
  // 회인–수한. Include every mapped line containing a blocked edge when
  // resolving each consecutive timetable leg.
  const declaredLines = String(train.line || '').split(/[·,]/).map(s => s.trim()).filter(Boolean);
  const lineNames = [...new Set([...declaredLines, ...relevantLines])];
  const legs = [];
  let firstBlocked = -1, uncertain = false;
  const blockedLegs = [];
  for (let i = 0; i + 1 < (train.stops || []).length; i++) {
    let leg = resolveLeg(train.stops[i], train.stops[i + 1], lineNames, byLine);
    // Public train line labels are incomplete on shared corridors. A uniquely
    // mapped line can still prove a leg even if the timetable omits its name.
    if (leg.state === 'unknown') {
      const mapped = resolveLeg(train.stops[i], train.stops[i + 1], [...byLine.keys()], byLine);
      if (mapped.state !== 'unknown') leg = mapped;
      else leg = ingameDirectLeg(train.stops[i], train.stops[i + 1], train, ingameLines) || leg;
    }
    legs.push(leg);
    if (leg.state === 'unknown' || (leg.state === 'ambiguous' && leg.alternatives.some(path =>
      path.edges.some(edge => blockedEdges.has(edge))))) {
      uncertain = true;
    } else if (leg.state === 'resolved' && leg.edges.some(edge => blockedEdges.has(edge))) {
      firstBlocked = firstBlocked < 0 ? i : firstBlocked;
      blockedLegs.push(i);
    }
  }
  // Unresolved timetable legs on a wholly different mapped line cannot reach
  // this closure. Shared-track labels are included in relevantLines above.
  if (!declaredLines.some(name => relevantLines.has(name)) && firstBlocked < 0) uncertain = false;
  const gameEvidence = firstBlocked < 0 && uncertain ? ingameRouteEvidence(train, blockedEdges, ingameLines) : null;
  if (gameEvidence?.safe) uncertain = false;
  return {
    no: String(train.no), grade: train.grade, from: train.stops?.[0]?.s,
    to: train.stops?.at(-1)?.s, firstBlockedLeg: firstBlocked, blockedLegs,
    status: firstBlocked >= 0 ? 'affected' : uncertain ? 'review_required' : 'unaffected',
    gameEvidence,
    unresolvedLegs: legs.flatMap((leg, i) => leg.state === 'resolved' ? [] : [{ index: i,
      from: stationId(train.stops[i]), to: stationId(train.stops[i + 1]),
      reason: leg.reason || leg.state,
      possibleBlocked: leg.state === 'unknown' || leg.alternatives.some(path =>
        path.edges.some(edge => blockedEdges.has(edge))) }]),
  };
}

export function validateConsists(trains, sets, overrides = new Map()) {
  const byNo = new Map(trains.map(train => [String(train.no), train]));
  const seen = new Set(), defects = [];
  for (const set of sets) {
    const seq = set.seq.map(String);
    if (!seq.length) continue;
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
      const end = serviceMinutes(prev.stops.at(-1).arr), start = serviceMinutes(next.stops[0].dep);
      if (end === null || start === null) defects.push({ consist: set.id, no: String(next.no), code: 'missing_turn_time' });
      else if (start - end < INCIDENT_LIMITS.minimumTurnMinutes)
        defects.push({ consist: set.id, no: String(next.no), code: 'short_turn' });
    }
  }
  return { valid: defects.length === 0, defects, coveredTrains: seen.size };
}

// Determine whether the planned traversal of the first closed edge intersects
// the closure window. This is a timetable check, not a live-position estimate.
export function classifyIncidentWindow(train, decision, incident) {
  if (decision.status !== 'affected') return decision.status;
  const closedAt = Date.parse(incident.occurredAt), reopenAt = Date.parse(incident.reopenAt);
  if (!Number.isFinite(closedAt) || !Number.isFinite(reopenAt)) return 'review_required';
  let before = 0, after = 0;
  for (const index of decision.blockedLegs?.length ? decision.blockedLegs : [decision.firstBlockedLeg]) {
    const start = stopMoment(train.stops[index], 'dep', incident);
    const end = stopMoment(train.stops[index + 1], 'arr', incident);
    if (start === null || end === null || end < start) {
      const earlier=[...train.stops.slice(0,index+1)].reverse()
        .map(stop=>stopMoment(stop,'dep',incident)).find(Number.isFinite);
      const later=train.stops.slice(index+1)
        .map(stop=>stopMoment(stop,'arr',incident)).find(Number.isFinite);
      if (Number.isFinite(later) && later <= closedAt) { before++; continue; }
      if (Number.isFinite(earlier) && earlier >= reopenAt) { after++; continue; }
      return 'review_required';
    }
    if (end <= closedAt) before++;
    else if (start >= reopenAt) after++;
    else return 'restricted';
  }
  return before && after ? 'mixed_clear' : before ? 'already_clear' : 'after_reopen';
}

// Scheduled position at closure is advisory evidence, never a live vehicle
// location or permission to turn back. Delays and missing pass times can make
// it unknown, so the planner must continue to fail closed for running trains.
export function assessIncidentEntry(train, decision, incident) {
  if (decision.status !== 'affected' || decision.firstBlockedLeg < 0) return { state: 'not_on_blocked_corridor', scheduleOnly: true };
  const at = Date.parse(incident.occurredAt), stops = train.stops || [], i = decision.firstBlockedLeg;
  const origin = stopMoment(stops[0], 'dep', incident);
  const last = stopMoment(stops.at(-1), 'arr', incident);
  const enter = stopMoment(stops[i], 'dep', incident);
  const leave = stopMoment(stops[i + 1], 'arr', incident);
  if (![at,origin,last,enter,leave].every(Number.isFinite)) return { state: 'unknown_time', scheduleOnly: true };
  if (last <= at) return { state: 'completed', scheduleOnly: true };
  if (origin >= at) return { state: 'before_departure', scheduleOnly: true };
  if (enter <= at && at < leave) return { state: 'on_blocked_leg', scheduleOnly: true,
    from:stationId(stops[i]),to:stationId(stops[i + 1]) };
  if (at < enter) return { state: 'approaching_blocked_leg', scheduleOnly: true,
    from:stationId(stops[i]),to:stationId(stops[i + 1]) };
  return { state: 'past_first_blocked_leg', scheduleOnly: true,
    from:stationId(stops[i]),to:stationId(stops[i + 1]) };
}

// A passenger-service truncation candidate must end at an already scheduled
// call before the blocked edge. This is NOT a verified vehicle turnback plan.
export function proposeShortenedPrefix(train, decision, incident) {
  if (classifyIncidentWindow(train,decision,incident) !== 'restricted') return null;
  const at=Date.parse(incident.occurredAt), origin=stopInstant(train.stops?.[0]?.dep,incident);
  if (!Number.isFinite(origin)) return null;
  for (let i=decision.firstBlockedLeg;i>=1;i--) {
    const stop=train.stops[i],arrival=stopInstant(stop?.arr,incident);
    if (minutes(stop?.dep)===null || arrival===null) continue;
    if (origin<at && arrival<=at) continue;
    return {no:String(train.no),from:stationId(train.stops[0]),to:stationId(stop),
      originalTo:stationId(train.stops.at(-1)),arrival:stop.arr,
      retainedStops:train.stops.slice(0,i+1),
      reason:'scheduled_call_before_block',requiresTurnbackVerification:true};
  }
  return null;
}

// A suffix may start on the far side only when a validated consist is already
// there. Never publish this candidate by itself or create a vehicle at origin.
export function proposeShortenedSuffix(train, decision, incident) {
  if (classifyIncidentWindow(train,decision,incident) !== 'restricted') return null;
  const at=Date.parse(incident.occurredAt),stops=train.stops||[];
  for (let i=decision.firstBlockedLeg+1;i<stops.length-1;i++) {
    const start=stopInstant(stops[i]?.dep,incident);
    if (start===null || start<at) continue;
    return {no:String(train.no),from:stationId(stops[i]),to:stationId(stops.at(-1)),
      originalFrom:stationId(stops[0]),departure:stops[i].dep,
      retainedStops:stops.slice(i),reason:'scheduled_call_after_block',
      requiresVehicleOnFarSide:true};
  }
  return null;
}

export function validateIncident(incident) {
  const issues = [];
  const from = Date.parse(incident.occurredAt), to = Date.parse(incident.reopenAt);
  if (!Number.isFinite(from) || !Number.isFinite(to)) issues.push('invalid_time');
  else if (to - from < INCIDENT_LIMITS.minimumRecoveryMinutes * 60000 || to - from > INCIDENT_LIMITS.maximumRecoveryMinutes * 60000) issues.push('recovery_out_of_range');
  if (!Array.isArray(incident.blockedEdges) || !incident.blockedEdges.length) issues.push('missing_blocked_edges');
  if (!incident.id || !incident.type) issues.push('missing_identity');
  if ((incident.confirmedDisplayEdges || []).some(edge => !incident.blockedEdges?.includes(edge)) ||
    (incident.confirmedDisplayEdges?.length && (incident.displayConfirmation?.by !== 'user' || !incident.displayConfirmation?.at)))
    issues.push('invalid_display_confirmation');
  return issues;
}


// Every train receives exactly one disposition. This is deliberately a strict
// publication gate: an incomplete plan remains a draft, never a live overlay.
export function validateEmergencyPlan({ trains, incident, byLine, rotationSets, entries, mainlineMap }) {
  const defects = validateIncident(incident).map(code => ({ code }));
  if (mainlineMap) for (const edge of physicalEdgeEvidence(incident, mainlineMap)) {
    if (!edge.verified) defects.push({ code: 'unverified_physical_edge', edge: edge.blockedEdge,
      evidence: edge.matches.map(match => match.evidenceLevel) });
  }
  const byNo = new Map(trains.map(train => [String(train.no), train]));
  if (byNo.size !== trains.length) defects.push({ code: 'duplicate_source_train' });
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
  if (!relevantLines.size || (incident.line && !relevantLines.has(incident.line))) defects.push({ code: 'unmapped_blocked_edge' });
  const effective = new Map();
  for (const train of trains) {
    const no = String(train.no), entry = entriesByNo.get(no);
    if (!entry) { defects.push({ no, code: 'missing_disposition' }); continue; }
    const original = classifyTrain(train, blocked, byLine, relevantLines);
    const window = classifyIncidentWindow(train, original, incident);
    const departure = stopInstant(train.stops?.[0]?.dep, incident);
    const arrival = stopMoment(train.stops?.at(-1), 'arr', incident);
    const closure = Date.parse(incident.occurredAt);
    // A known blocked edge is sufficient to prohibit an original trip even
    // when a different, non-blocked leg lacks map detail. Unknown timing on
    // the blocked edge still fails closed.
    if (window === 'review_required') defects.push({ no, code: 'unresolved_original_route' });
    if (window === 'already_clear' && entry.disposition !== 'completed') defects.push({ no, code: 'completed_history_changed' });
    if (arrival !== null && arrival <= closure && !['completed', 'normal'].includes(entry.disposition)) defects.push({ no, code: 'past_trip_changed' });
    if (window === 'restricted' && ['normal','completed'].includes(entry.disposition)) defects.push({ no, code: 'blocked_normal_service' });
    if (entry.disposition === 'cancelled' && departure !== null && departure < closure && window === 'restricted')
      defects.push({ no, code: 'already_running_cannot_cancel' });
    // A held train occupies its consist at an unknown mid-route position. It
    // cannot be dropped from the active chain until a verified release move is
    // supplied; this planner does not yet support such moves.
    if (entry.disposition === 'held') defects.push({ no, code: 'held_vehicle_location_unresolved' });
    if (['shortened', 'retimed'].includes(entry.disposition)) {
      if (!Array.isArray(entry.stops) || entry.stops.length < 2) { defects.push({ no, code: 'invalid_adjusted_stops' }); continue; }
      const originalIds = train.stops.map(stationId), adjustedIds = entry.stops.map(stationId);
      const contiguous = originalIds.some((id, index) => id === adjustedIds[0] && adjustedIds.every((item, offset) => originalIds[index + offset] === item));
      if (!contiguous || (entry.disposition === 'retimed' && adjustedIds.length !== originalIds.length)) defects.push({ no, code: 'invented_or_reordered_route' });
      if (departure !== null && departure < closure) defects.push({ no, code: 'in_progress_adjustment_requires_position' });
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

// Cancel only trips that cannot be kept in a physically continuous confirmed
// consist. Unknown track/vehicle information remains an explicit review defect.
export function generateConservativePlan({ trains, incident, byLine, rotationSets, mainlineMap }) {
  const byNo = new Map(trains.map(train => [String(train.no), train]));
  const blocked = new Set(incident.blockedEdges || []);
  const relevant = blockedLineNames(blocked, byLine);
  const closure = Date.parse(incident.occurredAt);
  const required = new Set(), completed = new Set(), unaffected = new Set(), review = [];
  for (const train of trains) {
    const no = String(train.no), decision = classifyTrain(train, blocked, byLine, relevant);
    const window = classifyIncidentWindow(train, decision, incident);
    if (decision.status === 'unaffected') unaffected.add(no);
    if (window === 'review_required') review.push({ no, code: 'unresolved_original_route' });
    if (window === 'already_clear') completed.add(no);
    if (window === 'restricted') {
      const departure = stopInstant(train.stops?.[0]?.dep, incident);
      if (departure === null || departure < closure) review.push({ no, code: 'in_progress_vehicle_location_unknown' });
      required.add(no);
    }
  }
  const covered = new Set(rotationSets.flatMap(set => set.seq.map(String)));
  for (const no of required) if (!covered.has(no)) review.push({ no, code: 'missing_confirmed_consist' });
  const cancelled = new Set(required);
  const assigned = [];
  for (const set of rotationSets) {
    const seq = set.seq.map(String);
    if (!seq.some(no => required.has(no))) continue;
    const memo = new Map();
    function solve(index, chosen) {
      const key = `${index}|${chosen.join(',')}`;
      if (memo.has(key)) return memo.get(key);
      if (index === seq.length) {
        if (!chosen.length) return { kept: [], score: 0 };
        const check = validateConsists(trains, [{ id: set.id, seq: chosen }]);
        return check.valid ? { kept: chosen, score: chosen.length * 1000 + chosen.filter(no => unaffected.has(no)).length } : null;
      }
      const no = seq[index], train = byNo.get(no);
      if (!train) { review.push({ no, code: 'missing_train' }); return null; }
      const departure = stopInstant(train.stops?.[0]?.dep, incident);
      const mustKeep = completed.has(no) || departure === null || departure < closure;
      let best = null;
      if (!required.has(no)) best = solve(index + 1, [...chosen, no]);
      if (!mustKeep) {
        const skipped = solve(index + 1, chosen);
        if (skipped && (!best || skipped.score > best.score)) best = skipped;
      }
      memo.set(key, best);
      return best;
    }
    const result = solve(0, []);
    if (!result) review.push({ consist: set.id, code: 'no_continuous_rotation' });
    else {
      for (const no of seq) if (!result.kept.includes(no)) cancelled.add(no);
      assigned.push({ id: set.id, normal: seq, emergency: result.kept });
    }
  }
  const entries = trains.map(train => {
    const no = String(train.no);
    return { no, disposition: completed.has(no) ? 'completed' : cancelled.has(no) ? 'cancelled' : 'normal',
      reason: required.has(no) ? 'blocked_track' : cancelled.has(no) ? 'vehicle_link' : null };
  });
  const validation = validateEmergencyPlan({ trains, incident, byLine, rotationSets, entries, mainlineMap });
  return { valid: review.length === 0 && validation.valid, review, validation, entries, affectedConsists: assigned };
}
