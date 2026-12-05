import fs from 'node:fs';
import vm from 'node:vm';
import { assessIncidentEntry, buildCorridorIndex, blockedLineNames, classifyIncidentWindow, classifyTrain, edgeId, findTurnbackCandidates, generateConservativePlan, physicalEdgeEvidence, proposeShortenedPrefix, proposeShortenedSuffix, stationId, validateConsists, validateIncident } from '../js/shared/nimbi_incident_engine.mjs';

// Shadow-only scenario: never mutates the normal timetable, live booking data,
// notices, or vehicle allocations. Use --line= --between=A,B --start= --reopen=
// to investigate another location without publishing an unvalidated plan.
const argument=name=>process.argv.find(value=>value.startsWith(`--${name}=`))?.slice(name.length+3);
const custom=!!(argument('line')||argument('between')||argument('start')||argument('reopen')||argument('type'));
const dataFiles = [
  'nimbi_rail_data.js', 'nimbi_north_ingame_routes.js', 'nimbi_station_data.js',
  'nimbi_north_station_revision.js', 'nimbi_north_rail_revision.js',
  'nimbi_gonam_itx_revision.js', 'nimbi_pass_stations_revision.js',
  'nimbi_20261027_revision.js', 'nimbi_realplat.js', 'nimbi_homonyms.js',
  'nimbi_regional_platforms.js', 'nimbi_gyeongui_20261027_revision.js',
  'nimbi_nyongwon_20261027_stations.js', 'nimbi_global_schedule_revision.js',
  'nimbi_20261030_revision.js',
];
const context = {};
vm.createContext(context);
for (const file of dataFiles)
  vm.runInContext(fs.readFileSync(new URL(`../data/${file}`, import.meta.url), 'utf8'), context, { filename: file });
vm.runInContext('globalThis.incidentTrains=ALL_TRAINS', context);
const trains = context.incidentTrains;

const app = fs.readFileSync(new URL('../js/nimbi_rail.js', import.meta.url), 'utf8');
const mapStart = app.indexOf('const MAP_LINES = {');
const mapEnd = app.indexOf('\nconst NORTH_MAP_LINE_KEYS=', mapStart);
if (mapStart < 0 || mapEnd < 0) throw new Error('Map route source not found');
const mapContext = {};
vm.createContext(mapContext);
vm.runInContext(`${app.slice(mapStart, mapEnd)};globalThis.routes=MAP_LINES`, mapContext);
const corridors = buildCorridorIndex(mapContext.routes);
const ingameRoutes=JSON.parse(fs.readFileSync(new URL('../data/nimbi_ingame_line_routes.json',import.meta.url),'utf8'));
const physicalContext = { window: {} };
vm.createContext(physicalContext);
vm.runInContext(fs.readFileSync(new URL('../data/nimbi_mainline_map.js', import.meta.url), 'utf8'), physicalContext);
if(ingameRoutes.source.sha256!==physicalContext.window.NIMBI_MAINLINE_MAP.source.sourceVersion)
  throw new Error('In-game line routes and map geometry come from different save files');

const rotationStart = app.indexOf('const CONFIRMED_ROTATION =');
const rotationEnd = app.indexOf('\n// 042: 편성 운용', rotationStart);
if (rotationStart < 0 || rotationEnd < 0) throw new Error('Confirmed rotation source not found');
const rotations = { ALL_TRAINS: trains };
vm.createContext(rotations);
vm.runInContext(`${app.slice(rotationStart, rotationEnd).replace('  const m={};\n  sets.forEach', '  globalThis.rotationSets=sets;\n  const m={};\n  sets.forEach')};globalThis.rotation=CONFIRMED_ROTATION`, rotations);

const between=argument('between')?.split(',')||['회인','수한'];
if(between.length!==2||between.some(value=>!value))throw new Error('Use --between=역A,역B');
const incident = {
  id: custom ? 'shadow-custom' : 'shadow-2026-12-05-boeun-line',
  type: argument('type')||'선로 시설 장애',
  occurredAt: argument('start')||'2026-12-05T10:30:00+09:00',
  reopenAt: argument('reopen')||'2026-12-05T18:30:00+09:00',
  line: argument('line')||'보은선', between,
  blockedEdges: [edgeId(...between)],
  mode: 'shadow',
};
if (argument('confirm-display-edge') === 'user') {
  incident.confirmedDisplayEdges=[edgeId(...between)];
  incident.displayConfirmation={by:'user',at:'2026-12-05',scope:`${incident.line}:${between.join('–')}`};
}
const incidentIssues = validateIncident(incident);
if (incidentIssues.length) throw new Error(`Invalid incident: ${incidentIssues.join(', ')}`);
const physicalEvidence = physicalEdgeEvidence(incident, physicalContext.window.NIMBI_MAINLINE_MAP);
const blocked = new Set(incident.blockedEdges);
const relevantLines = blockedLineNames(blocked, corridors);
if(!relevantLines.has(incident.line))throw new Error('Selected edge does not exist on the requested mapped line');
const decisions = trains.map(train => classifyTrain(train, blocked, corridors, relevantLines, ingameRoutes.lines));
const affected = decisions.filter(row => row.status === 'affected');
const affectedNumbers=new Set(affected.map(row=>row.no));
const directStopPairMatches=trains.filter(train=>train.stops?.slice(1).some((stop,index)=>
  blocked.has(edgeId(stationId(train.stops[index]),stationId(stop))))).map(train=>String(train.no));
const missedDirectStopPairs=directStopPairMatches.filter(no=>!affectedNumbers.has(no));
const byNo = new Map(trains.map(train => [String(train.no), train]));
const affectedWithWindow = affected.map(row => ({ ...row, incidentWindow: classifyIncidentWindow(byNo.get(row.no), row, incident),
  closureEntry: assessIncidentEntry(byNo.get(row.no),row,incident) }));
const partialCandidates=affectedWithWindow.flatMap(row=>{
  const candidate=proposeShortenedPrefix(byNo.get(row.no),row,incident);
  if(!candidate)return [];
  const train=byNo.get(row.no),cut={...train,stops:train.stops.slice(0,candidate.retainedStops.length)};
  return [{...candidate,retainedStops:candidate.retainedStops.map(stop=>stop.s),
    safePath:classifyTrain(cut,blocked,corridors,relevantLines,ingameRoutes.lines).status==='unaffected'}];
});
const farSideCandidates=affectedWithWindow.flatMap(row=>{
  const candidate=proposeShortenedSuffix(byNo.get(row.no),row,incident);
  if(!candidate)return [];
  const train=byNo.get(row.no),cut={...train,stops:train.stops.slice(-candidate.retainedStops.length)};
  return [{...candidate,retainedStops:candidate.retainedStops.map(stop=>stop.s),
    safePath:classifyTrain(cut,blocked,corridors,relevantLines,ingameRoutes.lines).status==='unaffected'}];
});
const uncertain = decisions.filter(row => row.status === 'review_required');
const unaffected = decisions.filter(row => row.status === 'unaffected');
const rotation = validateConsists(trains, rotations.rotationSets || []);
const confirmedAffected = affected.filter(row => rotations.rotation[row.no]);
const uncoveredAffected = affected.filter(row => !rotations.rotation[row.no]);
const affectedConsists = (rotations.rotationSets || []).filter(set => set.seq.some(no => affectedNumbers.has(String(no))))
  .map(set => ({ id: set.id, normalSequence: set.seq.map(String) }));
const prefixByNo=new Map(partialCandidates.map(row=>[row.no,row]));
const suffixByNo=new Map(farSideCandidates.map(row=>[row.no,row]));
const windowByNo=new Map(affectedWithWindow.map(row=>[row.no,row.incidentWindow]));
const rotationCompatiblePartialPairs=[];
for(const set of affectedConsists)for(let i=0;i+1<set.normalSequence.length;i++){
  const firstNo=set.normalSequence[i],secondNo=set.normalSequence[i+1];
  const first=prefixByNo.get(firstNo),second=suffixByNo.get(secondNo);
  if(!first||!second||first.to!==second.from)continue;
  const firstTrain=byNo.get(firstNo),secondTrain=byNo.get(secondNo);
  const cutFirst=firstTrain.stops.slice(0,first.retainedStops.length),cutSecond=secondTrain.stops.slice(secondTrain.stops.length-second.retainedStops.length);
  const adjustedFirst={...firstTrain,stops:cutFirst},adjustedSecond={...secondTrain,stops:cutSecond};
  const keepers=set.normalSequence.filter(no=>windowByNo.get(no)==='restricted');
  const otherRestricted=keepers.filter(no=>no!==firstNo&&no!==secondNo);
  const overrides=new Map([[firstNo,adjustedFirst],[secondNo,adjustedSecond]]);
  const consistCheck=validateConsists(trains,[{id:set.id,seq:set.normalSequence}],overrides);
  const pathChecks=[adjustedFirst,adjustedSecond].map(train=>
    classifyTrain(train,blocked,corridors,relevantLines,ingameRoutes.lines));
  const safePath=pathChecks.every(result=>result.status==='unaffected');
  if(!otherRestricted.length&&consistCheck.valid&&safePath)rotationCompatiblePartialPairs.push({consist:set.id,
    originalSequence:set.normalSequence,first:{no:firstNo,from:first.from,to:first.to,arrival:first.arrival},
    second:{no:secondNo,from:second.from,to:second.to,departure:second.departure},
    verified:{continuousConsist:true,noBlockedEdge:true,noOtherRestrictedTrip:true},
    requiresTurnbackVerification:true});
}
const conservativeDraft = generateConservativePlan({ trains, incident, byLine: corridors,
  rotationSets: rotations.rotationSets || [], mainlineMap: physicalContext.window.NIMBI_MAINLINE_MAP });
const turnbackCandidates = findTurnbackCandidates({ trains, incident, byLine: corridors });
const publicationChecks = {
  physicalEdgesVerified: physicalEvidence.length === incident.blockedEdges.length && physicalEvidence.every(edge => edge.verified),
  directStopPairsCovered: missedDirectStopPairs.length === 0,
  routesClassified: uncertain.length === 0 && decisions.length === trains.length,
  affectedConsistsKnown: uncoveredAffected.length === 0,
  normalConsistsValid: rotation.valid,
  emergencyPlanValid: conservativeDraft.valid,
  allTrainsProcessed: conservativeDraft.entries.length === trains.length,
  noUnverifiedTurnback: conservativeDraft.entries.every(entry => !['shortened', 'retimed', 'held'].includes(entry.disposition)),
};
const publishable = Object.values(publicationChecks).every(Boolean);
const report = {
  incident, source: { timetableLayers: dataFiles, map: 'MAP_LINES', physicalTrack: 'NIMBI_MAINLINE_MAP',
    ingameLineRoutes:ingameRoutes.source,rotations: 'CONFIRMED_ROTATION', relevantLines: [...relevantLines] },
  physicalEvidence,directStopPairAudit:{matches:directStopPairMatches,missed:missedDirectStopPairs},
  totals: { trains: trains.length, affected: affected.length, uncertain: uncertain.length, unaffected: unaffected.length,
    restrictedDuringClosure: affectedWithWindow.filter(row => row.incidentWindow === 'restricted').length,
    confirmedRotationAffected: confirmedAffected.length, noConfirmedRotationAffected: uncoveredAffected.length },
  trainDecisions: decisions.map(row => ({ no: row.no, status: row.status,gameEvidence:row.gameEvidence,
    incidentWindow: row.status === 'affected' ? classifyIncidentWindow(byNo.get(row.no), row, incident) : null })),
  affected: affectedWithWindow, partialCandidates, farSideCandidates, rotationCompatiblePartialPairs,
  affectedConsists, turnbackCandidates,
  uncertain:uncertain.map(row=>({...row,line:byNo.get(row.no)?.line||'',
    stations:(byNo.get(row.no)?.stops||[]).map(stop=>stop.s)})),rotation,
  conservativeDraft: { valid: conservativeDraft.valid,
    defects: [...conservativeDraft.review, ...conservativeDraft.validation.defects],
    changedTrains: conservativeDraft.entries.filter(entry => entry.disposition === 'cancelled' || entry.disposition === 'held').map(entry => {
      const train=byNo.get(entry.no), first=train?.stops?.[0], last=train?.stops?.at(-1);
      return { ...entry, date:incident.occurredAt.slice(0,10), grade:train?.grade||'',
        original:{from:first?.s||'',departure:first?.dep||first?.arr||'',to:last?.s||'',arrival:last?.arr||last?.dep||''},
        adjusted:{from:'',departure:'',to:'',arrival:''},
        blockedSection:incident.between.join('–') };
    }),
    affectedConsists: conservativeDraft.affectedConsists,
    note: 'Rotation-preserving cancellation plan generated from confirmed consists. This plan uses no turnback, depot move, or new vehicle allocation.' },
  publication: { allowed: publishable, checks: publicationChecks,
    reason: publishable
      ? 'Deterministic cancellation-only overlay passed route, physical-edge, consist, and full-timetable checks; no turnback or new vehicle move is required.'
      : 'At least one route, physical-edge, consist, plan, or turnback-free publication check failed.' },
};
console.log(JSON.stringify(report, null, 2));
