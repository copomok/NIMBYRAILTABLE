import fs from 'node:fs';
import vm from 'node:vm';
import {
  activeScheduledIncident,auditAutomaticIncident,scheduledMajorIncidents,
} from '../js/shared/nimbi_incident_auto.mjs';

// Reproducible read-only audit for the network-wide major-incident clock.
// No generated draft is silently promoted into a passenger-facing timetable.
const at=process.argv.find(arg=>arg.startsWith('--at='))?.slice(5)||new Date().toISOString();
if(!Number.isFinite(Date.parse(at)))throw new Error('Use --at=<ISO timestamp>');
const active=activeScheduledIncident(at);
const next=scheduledMajorIncidents(Date.parse(at)+3*365*86400000)
  .find(row=>Date.parse(row.occurredAt)>Date.parse(at));
if(!active){console.log(JSON.stringify({at,active:null,next},null,2));process.exit(0);}
const dataFiles=[
  'nimbi_rail_data','nimbi_north_ingame_routes','nimbi_station_data',
  'nimbi_north_station_revision','nimbi_north_rail_revision','nimbi_gonam_itx_revision',
  'nimbi_pass_stations_revision','nimbi_20261027_revision','nimbi_realplat','nimbi_homonyms',
  'nimbi_regional_platforms','nimbi_gyeongui_20261027_revision',
  'nimbi_nyongwon_20261027_stations','nimbi_global_schedule_revision','nimbi_20261030_revision',
];
const context={};vm.createContext(context);
for(const name of dataFiles)vm.runInContext(fs.readFileSync(new URL(`../data/${name}.js`,import.meta.url),'utf8'),context);
vm.runInContext('globalThis.trains=ALL_TRAINS;globalThis.platforms=REAL_PLAT',context);
const app=fs.readFileSync(new URL('../js/nimbi_rail.js',import.meta.url),'utf8');
const start=app.indexOf('const MAP_LINES = {'),end=app.indexOf('\nconst NORTH_MAP_LINE_KEYS=',start);
if(start<0||end<0)throw new Error('Map route source not found');
const map={};vm.createContext(map);
vm.runInContext(`${app.slice(start,end)};globalThis.lines=MAP_LINES`,map);
const physical={window:{}};vm.createContext(physical);
vm.runInContext(fs.readFileSync(new URL('../data/nimbi_mainline_map.js',import.meta.url),'utf8'),physical);
const ingame=JSON.parse(fs.readFileSync(new URL('../data/nimbi_ingame_line_routes.json',import.meta.url),'utf8'));
if(ingame.source.sha256!==physical.window.NIMBI_MAINLINE_MAP.source.sourceVersion)
  throw new Error('In-game route and track sources differ');
const audit=auditAutomaticIncident({event:active,trains:context.trains,
  mapLines:map.lines,mainlineMap:physical.window.NIMBI_MAINLINE_MAP,
  ingameLines:ingame.lines,platforms:context.platforms});
console.log(JSON.stringify({at,next,...audit},null,2));
