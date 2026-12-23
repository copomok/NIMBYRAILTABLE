import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const context={console};context.window=context;context.globalThis=context;vm.createContext(context);
for(const file of ['data/nimbi_station_data.js','data/nimbi_latest_map.js','data/nimbi_mainline_display_baseline.js','data/nimbi_mainline_route_overrides.js','data/nimbi_homonyms.js','data/nimbi_nyongwon_20261027_stations.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
vm.runInContext('globalThis.__stationDB=STATION_DB',context);

const source=fs.readFileSync(path.join(root,'js/nimbi_rail.js'),'utf8'),start=source.indexOf('const MAP_LINES ='),end=source.indexOf('\nconst NORTH_MAP_LINE_KEYS',start);
if(start<0||end<0)throw new Error('js/nimbi_rail.js에서 MAP_LINES 원본을 찾지 못했습니다.');
const lines=vm.runInContext(`(${source.slice(start+'const MAP_LINES ='.length,end).trim().replace(/;$/,'')})`,context,{filename:'MAP_LINES'}),stationDB=context.__stationDB,latest=context.NIMBI_LATEST_MAP,displayBaseline=context.NIMBI_MAINLINE_DISPLAY_BASELINE,displayById=new Map(displayBaseline.routes.map(route=>[route.id,route.segments])),overrides=context.NIMBI_MAINLINE_ROUTE_OVERRIDES;
if(!overrides||overrides.source?.sha256!==latest?.source?.sha256)throw new Error('운행 선형 보정 데이터와 원본 지도의 버전이 다릅니다.');
const overrideByPair=new Map(overrides.segments.map(segment=>[`${segment.routeId}\0${segment.from}\0${segment.to}`,segment])),omittedByRoute=new Map(Object.entries(overrides.omitStations||{}).map(([id,names])=>[id,new Set(names)]));
const routeAnalysis=JSON.parse(fs.readFileSync(path.join(root,'data/nimbi_route_pilot_analysis.json'),'utf8'));
const variantKey=(from,to)=>[from,to].sort((a,b)=>a.localeCompare(b,'ko')).join('\0'),blockedRepresentativePairs=new Set();
const primaryAliases={'신동(태백)':'신동','고성(강원)':'고성'};
const coordinate=name=>{const alias=primaryAliases[name]||name,row=stationDB[`${alias}역`]||stationDB[alias]||stationDB[`${name}역`]||stationDB[name];if(row&&Number.isFinite(+row.lon)&&Number.isFinite(+row.lat))return {lon:+row.lon,lat:+row.lat};const raw=(latest?.stations||[]).find(item=>item.name===name||item.name===alias);return raw?{lon:+raw.lon,lat:+raw.lat}:null;};
const distance=(a,b)=>{const scale=Math.cos((a.lat+b.lat)*Math.PI/360),dx=(b.lon-a.lon)*scale,dy=b.lat-a.lat;return Math.hypot(dx,dy)*111.195;};
const segmentDistance=(point,a,b)=>{const scale=Math.cos((a.lat+b.lat+point.lat)*Math.PI/540),ax=a.lon*scale,bx=b.lon*scale,px=point.lon*scale,dx=bx-ax,dy=b.lat-a.lat,den=dx*dx+dy*dy,t=den?Math.max(0,Math.min(1,((px-ax)*dx+(point.lat-a.lat)*dy)/den)):0;return Math.hypot(px-(ax+t*dx),point.lat-(a.lat+t*dy))*111.195;};

// The save extractor already reconstructed traversable edges from track-point refs.
// Only identical source vertices are joined here. Nearby endpoints, crossings and
// parallel tracks are deliberately never snapped or merged (a ~5 m gap is not proof).
function buildExactGraph(tracks,topologyLinks=[]){
 const nodes=[],ids=new Map(),grid=new Map(),cell=.0125;
 const add=(raw,protectedNode=false)=>{const [lon,lat]=raw,key=`${(+lon).toFixed(6)},${(+lat).toFixed(6)}`;if(ids.has(key)){const id=ids.get(key);nodes[id].protected||=protectedNode;return id;}const id=nodes.length,node={lon:+lon,lat:+lat,links:[],protected:protectedNode};nodes.push(node);ids.set(key,id);const bucket=`${Math.floor(node.lon/cell)},${Math.floor(node.lat/cell)}`;(grid.get(bucket)||grid.set(bucket,[]).get(bucket)).push(id);return id;};
 for(const [sourcePath,path] of (tracks||[]).entries())for(let i=1;i<path.length;i++){const a=add(path[i-1]),b=add(path[i]);if(a===b)continue;const length=distance(nodes[a],nodes[b]);nodes[a].links.push({to:b,length,sourcePath});nodes[b].links.push({to:a,length,sourcePath});}
 for(const link of topologyLinks)for(let i=1;i<(link.geometry||[]).length;i++){const a=add(link.geometry[i-1],true),b=add(link.geometry[i],true);nodes[a].topologyLinkIds??=new Set();nodes[b].topologyLinkIds??=new Set();nodes[a].topologyLinkIds.add(link.id);nodes[b].topologyLinkIds.add(link.id);if(a===b)continue;const length=distance(nodes[a],nodes[b]),edge={length,sourcePath:-1,topologyLinkId:link.id};nodes[a].links.push({...edge,to:b});nodes[b].links.push({...edge,to:a});}
 const parent=Int32Array.from(nodes,(_,index)=>index),find=value=>{while(parent[value]!==value){parent[value]=parent[parent[value]];value=parent[value];}return value;},join=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent[b]=a;};for(let id=0;id<nodes.length;id++)for(const link of nodes[id].links)join(id,link.to);for(let id=0;id<nodes.length;id++)nodes[id].component=find(id);
 const anchors=coord=>{const cx=Math.floor(coord.lon/cell),cy=Math.floor(coord.lat/cell),byComponent=new Map();for(let radius=0;radius<=3;radius++)for(let x=cx-radius;x<=cx+radius;x++)for(let y=cy-radius;y<=cy+radius;y++){if(radius&&x>cx-radius&&x<cx+radius&&y>cy-radius&&y<cy+radius)continue;for(const id of grid.get(`${x},${y}`)||[]){const current=distance(coord,nodes[id]);if(current>2)continue;const component=nodes[id].component,known=byComponent.get(component);if(!known||current<known.distance)byComponent.set(component,{id,distance:current,component,topologyLinkIds:[...(nodes[id].topologyLinkIds||[])]});}}return [...byComponent.values()].sort((a,b)=>a.distance-b.distance);};
 return {nodes,anchors};
}

const topologyLinks=overrides.topologyLinks||[],graph=buildExactGraph(latest?.tracks,topologyLinks),routeCache=new Map(),diagnostics={noAnchor:0,noCommonComponent:0,ambiguousComponent:0,sameAnchor:0,noPath:0,detour:0,verified:0};
function verifiedTrackRoute(from,to){
 const forwardKey=`${from.lon},${from.lat}|${to.lon},${to.lat}`,reverseKey=`${to.lon},${to.lat}|${from.lon},${from.lat}`;if(routeCache.has(forwardKey))return routeCache.get(forwardKey);if(routeCache.has(reverseKey)){const cached=routeCache.get(reverseKey);return cached?{...cached,geometry:[...cached.geometry].reverse()}:null;}
 const starts=graph.anchors(from),ends=graph.anchors(to);if(!starts.length||!ends.length){diagnostics.noAnchor++;routeCache.set(forwardKey,null);return null;}const endByComponent=new Map(ends.map(anchor=>[anchor.component,anchor]));let pairs=starts.filter(anchor=>endByComponent.has(anchor.component)).map(start=>({start,end:endByComponent.get(start.component)}));if(!pairs.length){diagnostics.noCommonComponent++;routeCache.set(forwardKey,null);return null;}if(pairs.length!==1){const recovered=pairs.filter(pair=>pair.start.topologyLinkIds.some(id=>pair.end.topologyLinkIds.includes(id)));if(recovered.length===1)pairs=recovered;else{diagnostics.ambiguousComponent++;routeCache.set(forwardKey,null);return null;}}const {start,end}=pairs[0];if(start.id===end.id){diagnostics.sameAnchor++;routeCache.set(forwardKey,null);return null;}
 const recoveredPair=start.topologyLinkIds.some(id=>end.topologyLinkIds.includes(id)),direct=Math.max(.1,distance(from,to)),corridor=Math.max(recoveredPair?4:1.2,Math.min(10,direct*.35)),dist=new Float64Array(graph.nodes.length),previous=new Int32Array(graph.nodes.length),previousSource=new Int32Array(graph.nodes.length),previousTopology=Array(graph.nodes.length).fill(null),heap=[];dist.fill(Infinity);previous.fill(-1);previousSource.fill(-1);
 const push=item=>{heap.push(item);let i=heap.length-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=item[0])break;heap[i]=heap[p];i=p;}heap[i]=item;},pop=()=>{const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(true){let child=i*2+1;if(child>=heap.length)break;if(child+1<heap.length&&heap[child+1][0]<heap[child][0])child++;if(heap[child][0]>=last[0])break;heap[i]=heap[child];i=child;}heap[i]=last;}return first;};
 dist[start.id]=0;push([distance(graph.nodes[start.id],graph.nodes[end.id]),0,start.id]);let visited=0;while(heap.length){const [,cost,id]=pop();if(cost!==dist[id])continue;if(visited++>=graph.nodes.length)break;if(id===end.id)break;for(const link of graph.nodes[id].links){if(link.to!==end.id&&segmentDistance(graph.nodes[link.to],from,to)>corridor)continue;const value=cost+link.length;if(value>=dist[link.to])continue;dist[link.to]=value;previous[link.to]=id;previousSource[link.to]=link.sourcePath;previousTopology[link.to]=link.topologyLinkId||null;push([value+distance(graph.nodes[link.to],graph.nodes[end.id]),value,link.to]);}}
 if(!Number.isFinite(dist[end.id])){diagnostics.noPath++;routeCache.set(forwardKey,null);return null;}if(dist[end.id]>Math.min(direct*2.5,direct+18)){diagnostics.detour++;routeCache.set(forwardKey,null);return null;}
 const ids=[],sources=new Set(),topologyLinkIds=new Set();for(let id=end.id;id>=0;id=previous[id]){ids.push(id);if(previousSource[id]>=0)sources.add(previousSource[id]);if(previousTopology[id])topologyLinkIds.add(previousTopology[id]);if(id===start.id)break;}if(ids.at(-1)!==start.id){diagnostics.noPath++;routeCache.set(forwardKey,null);return null;}ids.reverse();const geometry=ids.map(id=>graph.nodes[id]),length=ids.slice(1).reduce((sum,id,index)=>sum+distance(graph.nodes[ids[index]],graph.nodes[id]),0),result={geometry,sourcePaths:[...sources].sort((a,b)=>a-b),topologyLinkIds:[...topologyLinkIds].sort(),length,anchorDistance:[start.distance,end.distance]};diagnostics.verified++;routeCache.set(forwardKey,result);return result;
}

// Keep the continuous Gyeongbu running track, including the exact source joins
// at Sintanjin and north of Daejeon. Station cuts split only an identified edge.
const gyeongbuTrack=latest.tracks[146],sintanjinApproach=latest.tracks[138],daejeonApproach=latest.tracks[139];
const sameVertex=(a,b)=>a[0]===b[0]&&a[1]===b[1];
if(!sameVertex(sintanjinApproach[14],gyeongbuTrack[0])||!sameVertex(sintanjinApproach[0],daejeonApproach[0]))throw Error('경부선 원본 조각의 접점이 다릅니다.');
function cutAtStation(name,a,b){
 const {lon,lat}=coordinate(name);
 return cutAtStationOnSegment([lon,lat],a,b);
}
function cutAtStationOnSegment([lon,lat],[a,b],[c,d]){
 const mercator=lat=>Math.asinh(Math.tan(lat*Math.PI/180))*180/Math.PI;
 const startY=mercator(b),dx=c-a,dy=mercator(d)-startY;
 const fraction=((lon-a)*dx+(mercator(lat)-startY)*dy)/(dx**2+dy**2);
 if(fraction<=0||fraction>=1)throw Error(`투영 위치가 확인된 원본 선로 조각을 벗어났습니다.`);
 return [a+fraction*dx,Math.atan(Math.sinh((startY+fraction*dy)*Math.PI/180))*180/Math.PI];
}
const munuiAnchor=cutAtStation('문의',gyeongbuTrack[9],gyeongbuTrack[10]);
const hoedeokAnchor=cutAtStation('회덕',daejeonApproach[1],daejeonApproach[2]);
const sourceTrackOverrides=[
 {from:'상당',to:'문의',sourcePath:146,geometry:[...gyeongbuTrack.slice(10,17).reverse(),munuiAnchor]},
 {from:'문의',to:'신탄진',sourcePath:146,geometry:[munuiAnchor,...gyeongbuTrack.slice(0,10).reverse()]},
 {from:'신탄진',to:'회덕',sourcePath:138,geometry:[...sintanjinApproach.slice(0,15).reverse(),hoedeokAnchor]},
 {from:'회덕',to:'대전',sourcePath:139,geometry:[hoedeokAnchor,...daejeonApproach.slice(2,24)]}
];
const documentedSourceSlices=new Map(sourceTrackOverrides.map(override=>[`gyeongbu:0\0${override.from}\0${override.to}`,{
 ...override,verificationMethod:'game-save-contiguous-track-slice',source:'동일 저장 파일 원본 tracks 146·138·139의 경부선 본선',preserveEndpoints:true
}]));

// Sadeung's mainline reaches Gohyeon via the shared original vertex.
const sadeungTrack=latest.tracks[11694],gohyeonTrack=latest.tracks[11698];
const gohyeonJoin=sadeungTrack.findIndex(point=>sameVertex(point,gohyeonTrack[0]));
if(gohyeonJoin<18||!sameVertex(sadeungTrack[17],[128.483887,34.887101]))throw Error('사등–고현 원본 조각의 접점이 다릅니다.');
const gohyeonAnchor=cutAtStation('고현',gohyeonTrack[2],gohyeonTrack[3]);
documentedSourceSlices.set('nambunaelyuk:0\0사등\0고현',{
 geometry:[...sadeungTrack.slice(17,gohyeonJoin+1),gohyeonTrack[1],gohyeonAnchor],
 sourcePaths:[11694,11698],verificationMethod:'game-save-contiguous-track-slice',
 source:'동일 저장 파일 원본 tracks 11694·11698의 사등–고현 본선',preserveEndpoints:true
});

// Restore omitted vertices only between two points already present in the
// representative path and in exactly one distinct continuous source slice.
const occurrences=new Map(),vertexKey=point=>point.join(',');
for(const [pathId,track] of latest.tracks.entries())for(const [index,point] of track.entries()){
 const key=vertexKey(point);
 if(!occurrences.has(key))occurrences.set(key,[]);
 occurrences.get(key).push({pathId,index});
}
let restoredRepresentativeSegments=0;
function restoreRepresentativeVertices(points){
 const result=[points[0]];
 let restored=false;
 for(let index=1;index<points.length;index++){
  const first=points[index-1],last=points[index],candidates=new Map();
  for(const start of occurrences.get(vertexKey(first))||[])for(const end of occurrences.get(vertexKey(last))||[]){
   if(start.pathId!==end.pathId||start.index===end.index)continue;
   const slice=latest.tracks[start.pathId].slice(Math.min(start.index,end.index),Math.max(start.index,end.index)+1);
   if(start.index>end.index)slice.reverse();
   const distinct=slice.filter((point,i)=>i===0||!sameVertex(slice[i-1],point));
   if(new Set(distinct.map(vertexKey)).size!==distinct.length)continue;
   candidates.set(JSON.stringify(distinct),distinct);
  }
  const unique=candidates.size===1?candidates.values().next().value:null;
  if(unique?.length>2){
   const length=unique.slice(1).reduce((sum,[lon,lat],index)=>sum+distance({lon,lat},{lon:unique[index][0],lat:unique[index][1]}),0);
   const direct=distance({lon:first[0],lat:first[1]},{lon:last[0],lat:last[1]});
   if(length<=direct*1.5){result.push(...unique.slice(1));restored=true;continue;}
  }
  result.push(last);
 }
 if(restored)restoredRepresentativeSegments++;
 return result;
}

const mergeDisplay=(parts)=>{const merged=[];for(const part of parts){if(!part?.length)continue;merged.push(...(merged.length&&merged.at(-1)[0]===part[0][0]&&merged.at(-1)[1]===part[0][1]?part.slice(1):part));}return merged;};
const routes=[];let verifiedSegments=0,unverifiedSegments=0;
for(const [key,line] of Object.entries(lines))for(const [routeIndex,route] of (line.routes||[]).entries()){
 const id=`${key}:${routeIndex}`,omitted=omittedByRoute.get(id)||new Set(),originalStations=(route.stations||[]).map((station,originalIndex)=>{const coord=coordinate(station.n);if(!coord)throw new Error(`${line.name}: ${station.n}의 실제 좌표를 찾지 못했습니다.`);return {name:station.n,...coord,originalIndex};}),stations=originalStations.filter(station=>!omitted.has(station.name));
 if(stations.length<2)continue;const baseline=displayById.get(id);if(!baseline||baseline.length!==originalStations.length-1)throw new Error(`${id}: 정상 표시 기준 선형이 없습니다.`);const segments=[],segmentSources=[],segmentTopologyLinks=[],displaySegments=[],routeSegments=[],segmentVerification=[];
 for(let i=1;i<stations.length;i++){
  const slice=documentedSourceSlices.get(`${id}\0${stations[i-1].name}\0${stations[i].name}`);
  if(slice){
   segments.push(slice.geometry);segmentSources.push(slice.sourcePaths||[slice.sourcePath]);segmentTopologyLinks.push([]);verifiedSegments++;continue;
  }
  const blocked=blockedRepresentativePairs.has(variantKey(stations[i-1].name,stations[i].name)),match=blocked?null:verifiedTrackRoute(stations[i-1],stations[i]);if(!match){segments.push(null);segmentSources.push([]);segmentTopologyLinks.push([]);unverifiedSegments++;continue;}segments.push(match.geometry.map(point=>[+point.lon.toFixed(6),+point.lat.toFixed(6)]));segmentSources.push(match.sourcePaths);segmentTopologyLinks.push(match.topologyLinkIds);verifiedSegments++;}
 for(let index=0;index<stations.length-1;index++){const from=stations[index],to=stations[index+1],key=`${id}\0${from.name}\0${to.name}`,override=overrideByPair.get(key),slice=documentedSourceSlices.get(key),verification=override||slice,fallback=mergeDisplay(baseline.slice(from.originalIndex,to.originalIndex));displaySegments.push(verification?.geometry||(!segments[index]&&fallback.length>1?restoreRepresentativeVertices(fallback):fallback));routeSegments.push(override?.geometry||null);segmentVerification.push(verification?{verificationMethod:verification.verificationMethod,source:verification.source,sourceVersion:overrides.source.sha256,parserGapMaxMeters:verification.parserGapMaxMeters||0,...(verification.preserveEndpoints?{preserveEndpoints:true}:{})}:null);}
 const representativeKinds=segments.map((segment,index)=>{if(routeSegments[index])return 'route-confirmed';const from=stations[index].name,to=stations[index+1].name,depot=/차량기지|차량사업소|기지/.test(`${from} ${to}`);return segment?'exact':!depot&&!blockedRepresentativePairs.has(variantKey(from,to))?'representative':'unavailable';});
 routes.push({id,line:line.name,name:route.name||line.name,color:route.color||line.color||'#64748b',north:key==='north',stations:stations.map(({originalIndex,...station})=>station),displaySegments,routeSegments,segments,representativeKinds,segmentVerification,segmentSources,segmentTopologyLinks,unverifiedSegments:segments.map((segment,index)=>segment?null:index).filter(index=>index!==null)});
}
const stationCount=new Set(routes.flatMap(route=>route.stations.map(station=>station.name))).size,edgeCount=new Set(routes.flatMap(route=>route.stations.slice(1).map((station,index)=>[route.stations[index].name,station.name].sort().join('\0')))).size,sourceVersion=latest?.source?.sha256||'unknown';
const usedPaths=[...new Set(routes.flatMap(route=>route.segmentSources.flat()))].sort((a,b)=>a-b),pathIds=usedPaths.map(lineIndex=>({sourceVersion,featureIndex:0,lineIndex,coordinateHash:crypto.createHash('sha256').update(JSON.stringify(latest.tracks[lineIndex])).digest('hex').slice(0,16)}));
const representativeSegments=routes.reduce((sum,route)=>sum+route.representativeKinds.filter(kind=>kind==='representative').length,0),routeConfirmedSegments=routes.reduce((sum,route)=>sum+route.representativeKinds.filter(kind=>kind==='route-confirmed').length,0),unavailableRepresentativeSegments=routes.reduce((sum,route)=>sum+route.representativeKinds.filter(kind=>kind==='unavailable').length,0);
const routeVariants=(overrides.routeVariants||[]).map(item=>({...item,sourceVersion:item.sourceVersion||overrides.source.sha256}));
const bypassSegments=(overrides.bypassSegments||[]).map(item=>({...item,sourceVersion:item.sourceVersion||overrides.source.sha256})),passThroughVariants=(overrides.passThroughVariants||[]).map(item=>({...item,sourceVersion:item.sourceVersion||overrides.source.sha256}));
// The old representative route turns west toward Chunyang at the Gyeongjeon
// join, then doubles back. Use the Boseong approach and eastbound mainline
// from the same save, keeping the unevidenced change of track separate.
const boseongTrack=latest.tracks[1566],joseongTrack=latest.tracks[738];
const boseongStart=cutAtStation('보성',boseongTrack[1],boseongTrack[2]);
const joinIndex=joseongTrack.findIndex(point=>sameVertex(point,[127.180558,34.810176]));
if(joinIndex<0||!sameVertex(joseongTrack[joinIndex+2],[127.254252,34.810111]))throw Error('조성 경전선 원본 조각이 변경됐습니다.');
const boseongEnd=boseongTrack.at(-1);
const join=cutAtStationOnSegment(boseongEnd,joseongTrack[joinIndex],joseongTrack[joinIndex+1]);
const boseongJoseong={id:'boseong-joseong-eastbound-mainline',line:'경전선',from:'보성',to:'조성',
 geometryParts:[[boseongStart,...boseongTrack.slice(2,-1)],[join,...joseongTrack.slice(joinIndex+1,joinIndex+3)]],
 sourceVersion,allowPositionOnEitherSide:true,originalTrackIds:['current:1566','current:738'],
 source:'동일 저장 파일 원본 1566 보성 동쪽 선로와 738 조성 방향 본선. 접속점 위상 미확인'};
const recoveredDisplayTracks=overrides.recoveredDisplayTracks||[],incompleteApproaches=overrides.incompleteApproaches||[],partialRouteVariants=[...(overrides.partialRouteVariants||[]),boseongJoseong];
for(const record of [...recoveredDisplayTracks,...incompleteApproaches,...partialRouteVariants]){
 if(record.sourceVersion!==sourceVersion)throw Error('지도 복구 자료가 현재 저장 파일과 일치하지 않습니다.');
}
const payload={partialRouteVariants,recoveredDisplayTracks,incompleteApproaches,routeVariants,bypassSegments,passThroughVariants,unconfirmedRouteSegments:overrides.unconfirmedRouteSegments||[],sharedRailMetroLines:overrides.sharedRailMetroLines||[],topologyLinks,source:{kind:'nimby-map-lines-exact-topology',mainlineOnly:true,detail:'exact-topology-with-explicit-same-save-recovery-links',sourceVersion,lineCount:Object.keys(lines).length,routeCount:routes.length,stationCount,edgeCount,displaySegments:routes.reduce((sum,route)=>sum+route.displaySegments.length,0),verifiedSegments,unverifiedSegments,routeConfirmedSegments,representativeSegments,unavailableRepresentativeSegments,verifiedTopologyLinkCount:topologyLinks.length,verifiedBypassCount:bypassSegments.length,passThroughVariantCount:passThroughVariants.length,simplifyToleranceMeters:0,restoredRepresentativeSegments,syntheticEdgeCount:0},sourceGeometry:{featureIndex:0,pathIds},routeAnalysisSource:routeAnalysis.source.sha256,routeOverrideSource:overrides.source,routes};
fs.writeFileSync(path.join(root,'data/nimbi_mainline_map.js'),`/* Generated from MAP_LINES, save-file track refs and route-confirmed raw track shapes. No proximity or synthetic edges. METRO_LINES is excluded from route selection. */\nwindow.NIMBI_MAINLINE_MAP=Object.freeze(${JSON.stringify(payload)});\n`);
console.log(`일반철도 노선도 생성: ${verifiedSegments}개 검증 구간, ${unverifiedSegments}개 미확인 구간, 합성 연결 0개`);console.log(diagnostics);
