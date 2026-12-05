#!/usr/bin/env python3
"""Extract ordered in-game line/station IDs for incident route review."""
from __future__ import annotations
import argparse
import hashlib
import json
import struct
import subprocess
from pathlib import Path

from analyze_nimbyrails5_route_pilot import find_section, shortest
from extract_nimbyrails5_map import encode_varuint, lon_lat, parse_stations, parse_track_points, varuint


def extract(save: Path) -> dict:
    source = save.read_bytes()
    track_count, _, station_count, _, line_count = struct.unpack_from('<IIIII', source, 0x24)
    zstd_offset = source.find(b'\x28\xb5\x2f\xfd')
    payload = subprocess.check_output(['node', '-e',
        'process.stdout.write(require("node:zlib").zstdDecompressSync(require("node:fs").readFileSync(0)))'],
        input=source[zstd_offset:])
    points, track_end = parse_track_points(payload, track_count)
    stations = parse_stations(payload, track_end, station_count)
    station_by_id = {int(item['id']): item for item in stations}
    station_ids = set(station_by_id)
    track_ids = set(points)
    line_ids, line_list_end, _ = find_section(payload, line_count, 4)
    count, cursor = varuint(payload, line_list_end)
    if count != line_count:
        raise ValueError('line record count mismatch')
    starts = []
    for entity_id in line_ids:
        position = payload.find(encode_varuint(entity_id), cursor)
        if position < 0:
            raise ValueError(f'line record missing: {entity_id}')
        starts.append(position)
        cursor = position + len(encode_varuint(entity_id))
    starts.append(min(len(payload), starts[-1] + 65536))
    lines = []
    for index, entity_id in enumerate(line_ids):
        start, end = starts[index:index + 2]
        try:
            position = start
            _, position = varuint(payload, position)
            _, position = varuint(payload, position)
            _, position = varuint(payload, position)
            child_count, position = varuint(payload, position)
            for _ in range(child_count):
                _, position = varuint(payload, position)
            _, position = varuint(payload, position)
            _, position = varuint(payload, position)
            length, position = varuint(payload, position)
            name = payload[position:position + length].decode('utf-8')
            position += length
            length, position = varuint(payload, position)
            code = payload[position:position + length].decode('utf-8')
        except (ValueError, IndexError, UnicodeDecodeError):
            continue
        route = []
        seen = set()
        anchors = []
        for offset in range(start, end):
            try:
                value, next_offset = varuint(payload, offset)
            except (ValueError, IndexError):
                continue
            if next_offset > end:
                continue
            if value in track_ids:
                if value not in anchors:
                    anchors.append(value)
                continue
            if value not in station_ids:
                continue
            if value in seen:
                break
            seen.add(value)
            station = station_by_id[value]
            route.append({'id': str(value), 'name': station['name'],
                          'approachTrackIds': [str(item) for item in anchors[-2:]]})
            anchors = []
        if len(route) >= 2:
            lines.append({'id': str(entity_id), 'name': name, 'code': code, 'stations': route})
    adjacency = {entity_id: set() for entity_id in points}
    for entity_id, point in points.items():
        for other in point['refs']:
            if other in points and other != entity_id:
                adjacency[entity_id].add(other)
                adjacency[other].add(entity_id)
    ongcheon = next(item for item in stations if item['name'] == '옹천')
    pass_evidence = []
    for line in lines:
        if not line['name'].startswith('경북순환 ITX마음'):
            continue
        for before, after in zip(line['stations'], line['stations'][1:]):
            if {before['name'], after['name']} != {'안동', '장수'}:
                continue
            starts = [int(item) for item in before['approachTrackIds'] if int(item) in points]
            ends = [int(item) for item in after['approachTrackIds'] if int(item) in points]
            result = shortest(points, adjacency, starts, ends) if starts and ends else None
            if not result:
                pass_evidence.append({'lineId': line['id'], 'status': 'unresolved'})
                continue
            _, path = result
            coords = [lon_lat(points[item]['x'], points[item]['y']) for item in path]
            near_km = min(((lon - ongcheon['lon']) * 89.0) ** 2 +
                          ((lat - ongcheon['lat']) * 111.0) ** 2 for lon, lat in coords) ** 0.5
            pass_evidence.append({'lineId': line['id'], 'status': 'verified',
                                  'trackPointCount': len(path),
                                  'nearestOngcheonMeters': round(near_km * 1000)})
    return {'source': {'saveName': save.name, 'sha256': hashlib.sha256(source).hexdigest()},
            'lineCount': len(lines), 'ongcheonPassEvidence': pass_evidence, 'lines': lines}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('save', type=Path)
    parser.add_argument('--output', type=Path)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    result = json.dumps(extract(args.save), ensure_ascii=False, separators=(',', ':')) + '\n'
    if args.output:
        if args.check:
            if args.output.read_text() != result:
                raise SystemExit('Stale line-route extraction')
        else:
            args.output.write_text(result)
    else:
        print(result, end='')
